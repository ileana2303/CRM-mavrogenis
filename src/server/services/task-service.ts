import { athensToday } from "@/lib/athens";
import { db } from "../data";
import type { Session } from "../auth/jwt";
import type { ActionKind, NewNextAction, Task, TaskEdit, TaskStatusView, TimelineEntry } from "../domain/types";

const today = () => athensToday();

export function taskView(t: Task): TaskStatusView {
  if (t.status === "DONE") return "DONE";
  return t.dueDate < today() ? "OVERDUE" : "OPEN";
}

/** date then time – untimed tasks go before the timed items of the same day */
const byWhen = (a: Task, b: Task) => (a.dueDate + (a.time ?? "")).localeCompare(b.dueDate + (b.time ?? ""));

/** The calendar: the chosen salespeople's items dated from..to (planned actions only – getPendings has no arrivals). */
export async function calendarItems(prsns: string[], from: string, to: string): Promise<Task[]> {
  return (await db().tasks.listForCalendar([...new Set(prsns)], from, to)).sort(byWhen);
}

export function pendingsEnvelope(doctorId: string) {
  return db().tasks.pendingsEnvelope(doctorId);
}

export function myDayEnvelope(user: Session) {
  const t = athensToday();
  return db().tasks.listByUserEnvelope(user.userId, t);
}

export function calendarItemsEnvelope(prsns: string[], from: string, to: string) {
  return db().tasks.listForCalendarEnvelope([...new Set(prsns)], from, to);
}

export function taskTimelineEnvelope(soaction: string) {
  return db().tasks.timelineEnvelope(soaction);
}

/** A customer's Εκκρεμότητες, calls, emails and meetings – every salesperson's (api.crm.actions/getPendings {trdr}). */
export async function pendingForDoctor(doctorId: string) {
  const { tasks, projects } = await db().tasks.pendingsByDoctor(doctorId);
  const views = tasks.map((t) => ({ ...t, view: taskView(t) }));
  return {
    tasks: views,
    projects,
    counts: {
      open: views.filter((t) => t.status === "OPEN").length,
      overdue: views.filter((t) => t.view === "OVERDUE").length,
      done: views.filter((t) => t.view === "DONE").length,
    },
  };
}

/** «Η μέρα μου»: the salesperson's open items due today or earlier, across customers – overdue (oldest first), then today. */
export async function myDay(user: Session) {
  const t = today();
  const items = (await db().tasks.listByUser(user.userId, t)).filter((x) => x.status === "OPEN");
  return {
    today: t,
    overdue: items.filter((x) => x.dueDate < t).sort(byWhen),
    dueToday: items.filter((x) => x.dueDate === t).sort(byWhen),
  };
}

export function addTask(doctorId: string, title: string, dueDate: string, user: Session, projectId?: string, ownerId?: string, trnDate?: string) {
  return db().tasks.create({ doctorId, projectId, userId: user.userId, ownerId, trnDate, title, dueDate, status: "OPEN", source: "MANUAL" });
}

/** who an action can be assigned to (ACTPRSN), from api.crm/bootstrap; [] when bootstrap fails – the forms then assign to the logged-in salesperson */
export async function listSalespeople() {
  try {
    return await db().stats.salespeople();
  } catch (e) {
    console.error("[tasks] salespeople (bootstrap prsns) failed", e);
    return [];
  }
}

/** ACTSTATUS 3 on the item's own object (SOTASK / SOCALL / SOEMAIL / SOMEETING). */
export function completeTask(id: string, kind: ActionKind = "TASK") {
  return db().tasks.update(id, { status: "DONE", doneAt: new Date().toISOString() }, kind);
}

export class NextActionPartialError extends Error {}

/**
 * «Επόμενη ενέργεια»: creates the follow-up SOCALL/SOEMAIL/SOMEETING, then closes the source item (ACTSTATUS 3 on its own
 * object). Create first: if SoftOne refuses it the source stays open. If only the close fails, the follow-up exists –
 * NextActionPartialError says so, so the user doesn't press again and create a duplicate.
 */
export async function closeWithNextAction(taskId: string, taskKind: ActionKind, a: NewNextAction) {
  const created = await db().tasks.createNextAction(a);
  try {
    await completeTask(taskId, taskKind);
  } catch (e) {
    throw new NextActionPartialError(`Η επόμενη ενέργεια δημιουργήθηκε (SOACTION ${created.id}), αλλά η προηγούμενη δεν έκλεισε: ${e instanceof Error ? e.message : String(e)}`);
  }
  return created;
}

/**
 * «Καταγραφή κλήσης»: the call that just happened (done SOCALL) and, optionally, its follow-up linked to it
 * (SOACTIONS = the call). If only the follow-up fails, the call is saved – NextActionPartialError says so.
 */
export async function logCall(doctorId: string, at: string, comments: string, next?: Omit<NewNextAction, "doctorId" | "fromTaskId">, trnDate?: string) {
  // the logged call itself is the logged-in salesperson's (they made it); only its follow-up can be assigned
  const call = await db().tasks.logCall({ doctorId, at, comments, trnDate });
  if (!next) return { call };
  try {
    const followUp = await db().tasks.createNextAction({ ...next, doctorId, fromTaskId: call.id });
    return { call, followUp };
  } catch (e) {
    throw new NextActionPartialError(`Η κλήση καταγράφηκε (SOACTION ${call.id}), αλλά η επόμενη ενέργεια δεν αποθηκεύτηκε: ${e instanceof Error ? e.message : String(e)}`);
  }
}

/**
 * Timeline rows (action chain, customer and project «Χρονολόγιο») have no owner or due date, so each action entry is
 * matched with the customer's items (getPendings, the same read the edit/delete check makes): the logged-in
 * salesperson's own ones carry `task` → «Επεξεργασία» / «Διαγραφή» in the timeline. Ids are "123" in the action chain
 * and "act:123" in the document timelines; offers ("doc:…") never match.
 */
export async function withOwnTasks(entries: TimelineEntry[], doctorId: string, user: Session): Promise<TimelineEntry[]> {
  const items = doctorId ? (await db().tasks.pendingsByDoctor(doctorId)).tasks : await db().tasks.listByUser(user.userId);
  const mine = new Map(items.filter((t) => canManageTask(t, user)).map((t) => [t.id, t]));
  return entries.map((e) => {
    const task = e.kind !== "OFFER" ? mine.get(e.id.replace(/^act:/, "")) : undefined;
    return task ? { ...e, task } : e;
  });
}

/** The chain of actions linked to an item (api.crm.actions/getTimeline), newest first, with the user's own items. */
export async function taskTimeline(id: string, doctorId: string, user: Session) {
  return withOwnTasks(await db().tasks.timeline(id), doctorId, user);
}

/** whose item it is (ACTPRSN) decides who may edit / delete it – only its owner (his decision 2026-12-14) */
export function canManageTask(t: Pick<Task, "userId">, user: Session) {
  const me = user.s1Prsn ?? user.userId;
  return !!t.userId && t.userId === me;
}

/**
 * The item as SoftOne has it now (api.crm.actions/getPendings), checked to be the logged-in salesperson's. Read again on
 * every edit / delete: the form's copy may be stale and its owner field can't be trusted.
 */
async function ownItem(id: string, doctorId: string, user: Session): Promise<Task> {
  const items = doctorId ? (await db().tasks.pendingsByDoctor(doctorId)).tasks : await db().tasks.listByUser(user.userId);
  const t = items.find((x) => x.id === id);
  if (!t) throw new Error(`Η ενέργεια ${id} δεν βρέθηκε στο SoftOne (ίσως διαγράφηκε ήδη).`);
  if (!canManageTask(t, user)) throw new Error("Μόνο ο υπεύθυνος της ενέργειας μπορεί να την αλλάξει ή να τη διαγράψει.");
  return t;
}

export interface TaskEditInput {
  title: string;
  date: string;
  /** calls / emails / meetings only */
  time?: string;
  /** ACTPRSN; undefined = keep */
  ownerId?: string;
  /** PRJC; "" = no project, undefined = keep */
  projectId?: string;
}

/** «Επεξεργασία»: sends only what differs from SoftOne's current values; nothing changed → no call. */
export async function editTask(id: string, doctorId: string, input: TaskEditInput, user: Session) {
  const t = await ownItem(id, doctorId, user);
  const kind = t.kind ?? "TASK";
  const edit: TaskEdit = {};
  if (input.title !== t.title) edit.title = input.title;
  if (input.date !== t.dueDate || (kind !== "TASK" && input.time !== t.time)) {
    edit.date = input.date;
    if (kind !== "TASK") edit.time = input.time;
  }
  if (input.ownerId !== undefined && input.ownerId !== t.userId) edit.ownerId = input.ownerId;
  if (input.projectId !== undefined && input.projectId !== (t.projectId ?? "")) edit.projectId = input.projectId || null;
  if (Object.keys(edit).length === 0) return;
  await db().tasks.edit(id, edit, kind);
}

/** «Διαγραφή»: delData on the item's own object – permanent (his choice over ACTSTATUS 4, 2026-12-14). */
export async function deleteTask(id: string, doctorId: string, user: Session) {
  const t = await ownItem(id, doctorId, user);
  await db().tasks.remove(id, t.kind ?? "TASK");
}

export function reopenTask(id: string, kind: ActionKind = "TASK") {
  return db().tasks.update(id, { status: "OPEN", doneAt: undefined }, kind);
}
