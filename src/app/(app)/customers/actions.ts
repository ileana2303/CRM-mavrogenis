"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { revalidatePath } from "next/cache";
import { revalidateCustomerRoutes } from "@/lib/revalidate-customer";
import { z } from "zod";
import { requireUser } from "@/server/auth/current-user";
import type { ActivityType, DoctorRank } from "@/server/domain/types";
import { createDoctor, createMachineRef, customerTimeline, saveConsent, saveEquipment, updateDoctor, type DoctorInput } from "@/server/services/customer-service";
import { recordVisit } from "@/server/services/visit-service";
import { arrive, depart, departWithReport } from "@/server/services/checkin-service";
import { addTask, closeWithNextAction, completeTask, deleteTask, editTask, logCall, reopenTask, taskTimeline, withOwnTasks } from "@/server/services/task-service";
import { listProjectSummaries } from "@/server/services/project-service";
import { NEXT_ACTION_KINDS, type ActionKind, type MachineListKind, type MachineRef, type NextActionKind, type TimelineEntry } from "@/server/domain/types";
import { setOfferClosed } from "@/server/services/offer-service";
import type { ActionResult } from "@/components/action-form";
import { el } from "@/lib/i18n/el";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
/** TRNDATE chosen in «Ημ/νία καταχώρησης»; empty/invalid → undefined = today */
const trn = (fd: FormData, k = "trnDate") => (/^\d{4}-\d{2}-\d{2}$/.test(str(fd, k)) ? str(fd, k) : undefined);
/** ACTPRSN chosen in «Υπεύθυνος»; empty/invalid → undefined = the logged-in salesperson */
const owner = (fd: FormData, k = "ownerId") => (/^\d+$/.test(str(fd, k)) ? str(fd, k) : undefined);

/** Runs a SoftOne write; a refusal comes back as `{ error }` for ActionForm (the form keeps what was typed). */
async function attempt(what: string, fn: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await fn();
  } catch (e) {
    console.error(`[customers] ${what} failed`, e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

function doctorInput(fd: FormData): DoctorInput {
  const act = str(fd, "activityType");
  const rank = str(fd, "rank");
  return {
    firstName: str(fd, "firstName"),
    lastName: str(fd, "lastName"),
    mobile: str(fd, "mobile"),
    email: str(fd, "email"),
    activityType: (["PRIVATE", "PUBLIC"].includes(act) ? act : undefined) as ActivityType | undefined,
    clinicAddress: str(fd, "clinicAddress"),
    city: str(fd, "city"),
    postalCode: str(fd, "postalCode"),
    hospitals: fd
      .getAll("hospitalId")
      .map(String)
      .filter(Boolean)
      .map((id) => {
        const name = str(fd, `hospitalName_${id}`);
        return { id, name };
      }),
    afm: str(fd, "afm"),
    rank: (["RESIDENT", "CURATOR", "DIRECTOR", "PROFESSOR"].includes(rank) ? rank : undefined) as DoctorRank | undefined,
    // TRDR.SALESMAN (PRSN); "" = none
    salesmanId: /^\d+$/.test(str(fd, "salesmanId")) ? str(fd, "salesmanId") : "",
  };
}

/** Save is allowed even when required fields are empty (slide 6 note). */
export async function saveDoctorAction(fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = str(fd, "id");
  const goConsent = str(fd, "intent") === "consent";
  const input = doctorInput(fd);
  let doctor: { id: string } | undefined;
  const failed = await attempt("save doctor", async () => {
    doctor = id ? await updateDoctor(id, input) : await createDoctor(input, user);
  });
  if (failed || !doctor) return failed ?? { error: "Δεν επιστράφηκε πελάτης από το SoftOne." };
  revalidateCustomerRoutes(doctor.id);
  redirect(goConsent ? `/customers/${doctor.id}/consent` : `/customers/${doctor.id}`);
}

export async function saveConsentAction(fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const doctorId = str(fd, "doctorId");
  const signature = str(fd, "signature");
  if (!signature.startsWith("data:image/png")) return { error: el.consent.noSignature };
  const failed = await attempt("save consent", () => saveConsent(
    doctorId,
    str(fd, "signerName"),
    signature,
    { email: fd.get("ch_email") === "on", sms: fd.get("ch_sms") === "on", phone: fd.get("ch_phone") === "on", viber: fd.get("ch_viber") === "on" },
    user,
  ));
  if (failed) return failed;
  revalidatePath(`/customers/${doctorId}`);
  redirect(`/customers/${doctorId}?saved=consent`);
}

const equipmentSchema = z.array(
  z.object({
    category: z.string(),
    manufacturer: z.string(),
    model: z.string(),
    purchaseYear: z.union([z.number(), z.null()]),
    serviceContract: z.boolean(),
    serialNumber: z.string().optional(),
    price: z.union([z.number().nonnegative(), z.null()]).optional(),
    categoryId: z.string().optional(),
    markId: z.string().optional(),
    modelId: z.string().optional(),
    lineNum: z.number().optional(),
  }),
);

export async function saveEquipmentAction(fd: FormData): Promise<ActionResult> {
  await requireUser();
  const doctorId = str(fd, "doctorId");
  const parsed = equipmentSchema.safeParse(JSON.parse(str(fd, "rows") || "[]"));
  if (!parsed.success) return { error: "Μη έγκυρες γραμμές εξοπλισμού." };
  const failed = await attempt("save equipment", () =>
    saveEquipment(
      doctorId,
      parsed.data.filter((r) => r.manufacturer || r.model || r.category),
    ),
  );
  if (failed) return failed;
  revalidatePath(`/customers/${doctorId}/equipment`);
  redirect(`/customers/${doctorId}?saved=equipment`);
}


/** «+ Νέο Project» on the visit form. */
export async function saveVisitThenProjectAction(fd: FormData) {
  fd.set("intent", "newProject");
  return saveVisitAction(fd);
}


export async function saveVisitAction(fd: FormData) {
  const user = await requireUser();
  const doctorId = str(fd, "doctorId");
  await recordVisit(
    doctorId,
    {
      contactMethod: (str(fd, "contactMethod") || "VISIT") as "VISIT" | "PHONE" | "EMAIL",
      topic: (str(fd, "topic") || "GENERAL") as "GENERAL" | "EQUIPMENT" | "PROJECT" | "OFFER",
      outcome: (str(fd, "outcome") || "NONE") as "NONE" | "CONTACT" | "SEND_MATERIAL" | "DEMO" | "OFFER",
      nextActionDate: str(fd, "nextActionDate") || undefined,
      comment: str(fd, "comment"),
      projectId: str(fd, "projectId") || undefined,
    },
    user,
  );
  revalidatePath(`/customers/${doctorId}`);
  if (str(fd, "intent") === "newProject") redirect(`/customers/${doctorId}/projects/new`);
  redirect(`/customers/${doctorId}?saved=visit`);
}

export async function checkInAction(doctorId: string, kind: "arrive" | "depart", geo: { lat?: number; lng?: number }) {
  const user = await requireUser();
  const rec = kind === "arrive" ? await arrive(doctorId, user, geo) : await depart(doctorId, user, geo);
  revalidatePath(`/customers/${doctorId}`);
  return rec ? { arrivedAt: rec.arrivedAt, departedAt: rec.departedAt ?? null } : null;
}

export async function addTaskAction(fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const doctorId = str(fd, "doctorId");
  const title = str(fd, "title");
  const dueDate = str(fd, "dueDate");
  if (!title || !dueDate) return { error: "Συμπληρώστε τίτλο και ημερομηνία." };
  const failed = await attempt("add task", () => addTask(doctorId, title, dueDate, user, str(fd, "projectId") || undefined, owner(fd), trn(fd)));
  if (failed) return failed;
  revalidatePath(`/customers/${doctorId}/pending`);
  redirect(`/customers/${doctorId}/pending`);
}

const ACTION_KINDS: readonly ActionKind[] = ["TASK", ...NEXT_ACTION_KINDS];
/** the item's object from the form – absent means an Εκκρεμότητα (SOTASK) */
function actionKind(fd: FormData, key: string): ActionKind | null {
  const k = str(fd, key) || "TASK";
  return (ACTION_KINDS as readonly string[]).includes(k) ? (k as ActionKind) : null;
}
/** where to go after a row action: the page it came from (pending list or «Η μέρα μου»); only app-relative paths */
function backTo(fd: FormData, doctorId: string) {
  const back = str(fd, "back");
  return back.startsWith("/") && !back.startsWith("//") ? back : `/customers/${doctorId}/pending?filter=${str(fd, "filter") || "open"}`;
}

export async function toggleTaskAction(fd: FormData): Promise<ActionResult> {
  await requireUser();
  const id = str(fd, "id");
  const doctorId = str(fd, "doctorId");
  const kind = actionKind(fd, "itemKind");
  if (!kind) return { error: `Άγνωστος τύπος ενέργειας: ${str(fd, "itemKind")}` };
  const failed = await attempt("toggle task", () => (str(fd, "op") === "reopen" ? reopenTask(id, kind) : completeTask(id, kind)));
  if (failed) return failed;
  revalidatePath(`/customers/${doctorId}/pending`);
  revalidatePath("/my-day");
  redirect(backTo(fd, doctorId));
}

function afterTaskChange(doctorId: string) {
  if (doctorId) revalidatePath(`/customers/${doctorId}/pending`);
  revalidatePath("/my-day");
  revalidatePath("/dashboard");
}

/** «Επεξεργασία» on a row: text, date (+ time), owner, project – only the item's owner (checked again on the server). */
export async function editTaskAction(fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = str(fd, "id");
  const doctorId = str(fd, "doctorId");
  const kind = actionKind(fd, "itemKind");
  const date = str(fd, "date");
  const time = str(fd, "time");
  if (!kind) return { error: `Άγνωστος τύπος ενέργειας: ${str(fd, "itemKind")}` };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: el.pending.editDateMissing };
  if (kind !== "TASK" && !/^\d{2}:\d{2}$/.test(time)) return { error: el.pending.nextWhenMissing };
  const title = str(fd, "title");
  if (kind === "TASK" && !title) return { error: el.pending.editTitleMissing };
  // a field the form didn't show (no salespeople / projects list) is kept as it is
  const projectId = fd.has("projectId") ? str(fd, "projectId") : undefined;
  if (projectId && !/^\d+$/.test(projectId)) return { error: `Μη έγκυρο project: ${projectId}` };
  const failed = await attempt("edit task", () =>
    editTask(id, doctorId, { title, date, time: kind === "TASK" ? undefined : time, ownerId: owner(fd), projectId }, user),
  );
  if (failed) return failed;
  // no redirect: the form sits in a modal (row or history) that closes itself and refreshes the page
  afterTaskChange(doctorId);
}

/** «Διαγραφή» on a row: delData – permanent; only the item's owner (checked again on the server). */
export async function deleteTaskAction(fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = str(fd, "id");
  const doctorId = str(fd, "doctorId");
  const failed = await attempt("delete task", () => deleteTask(id, doctorId, user));
  if (failed) return failed;
  afterTaskChange(doctorId);
}

/** The customer's projects for the edit form where the page has none loaded («Η μέρα μου» spans customers). */
export async function customerProjectsAction(doctorId: string): Promise<{ projects: Array<{ id: string; title: string; code: string; active: boolean }> } | { error: string }> {
  await requireUser();
  if (!/^\d+$/.test(doctorId)) return { error: "Λείπει ο πελάτης." };
  try {
    const rows = await listProjectSummaries(doctorId);
    return { projects: rows.map((p) => ({ id: p.id, title: p.title, code: p.code, active: p.active })) };
  } catch (e) {
    unstable_rethrow(e);
    console.error("[customers] projects for task edit failed", e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

/** «→ Επόμενη ενέργεια» on a row: new SOCALL/SOEMAIL/SOMEETING, then the source item is closed on its own object. */
export async function nextActionAction(fd: FormData): Promise<ActionResult> {
  await requireUser();
  const taskId = str(fd, "taskId");
  const doctorId = str(fd, "doctorId");
  const kind = str(fd, "kind") as NextActionKind;
  const taskKind = actionKind(fd, "itemKind");
  const date = str(fd, "date");
  const time = str(fd, "time");
  if (!taskKind) return { error: `Άγνωστος τύπος ενέργειας: ${str(fd, "itemKind")}` };
  if (!NEXT_ACTION_KINDS.includes(kind)) return { error: el.pending.nextKindMissing };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { error: el.pending.nextWhenMissing };
  const failed = await attempt("next action", () =>
    closeWithNextAction(taskId, taskKind, { kind, doctorId, fromTaskId: taskId, projectId: str(fd, "projectId") || undefined, ownerId: owner(fd), trnDate: trn(fd), at: `${date} ${time}`, comments: str(fd, "comments") }),
  );
  if (failed) return failed;
  revalidatePath(`/customers/${doctorId}/pending`);
  revalidatePath("/my-day");
  revalidatePath("/");
  redirect(backTo(fd, doctorId));
}

/** The optional «Επόμενη ενέργεια» of NextActionFields; comments default to the parent's notes. */
function readNextAction(fd: FormData, fallbackComments: string): { kind: NextActionKind; at: string; comments: string; ownerId?: string; trnDate?: string } | { error: string } | undefined {
  const kind = str(fd, "nextKind");
  if (!kind) return undefined;
  if (!NEXT_ACTION_KINDS.includes(kind as NextActionKind)) return { error: el.pending.nextKindMissing };
  const date = str(fd, "nextDate");
  const time = str(fd, "nextTime");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { error: el.pending.nextWhenMissing };
  return { kind: kind as NextActionKind, at: `${date} ${time}`, comments: str(fd, "nextComments") || fallbackComments, ownerId: owner(fd, "nextOwnerId"), trnDate: trn(fd, "nextTrnDate") };
}

/** Αναχώρηση with the visit report: notes on the arrival's SOMEETING 2001 + optional linked next action. */
export async function departWithReportAction(fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const doctorId = str(fd, "doctorId");
  const notes = str(fd, "notes");
  const next = readNextAction(fd, notes);
  if (next && "error" in next) return next;
  const num = (k: string) => (str(fd, k) ? Number(str(fd, k)) : undefined);
  const failed = await attempt("depart", () => departWithReport(doctorId, user, { lat: num("lat"), lng: num("lng") }, notes, next));
  if (failed) return failed;
  revalidatePath(`/customers/${doctorId}`);
  revalidatePath(`/customers/${doctorId}/pending`);
  revalidatePath("/dashboard");
  redirect(`/customers/${doctorId}?saved=visit`);
}

/** «Καταγραφή κλήσης» on the customer hub: the call just made (done SOCALL) + optional linked follow-up. */
export async function logCallAction(fd: FormData): Promise<ActionResult> {
  await requireUser();
  const doctorId = str(fd, "doctorId");
  const at = str(fd, "at");
  const comments = str(fd, "comments");
  if (!/^\d+$/.test(doctorId)) return { error: "Λείπει ο πελάτης." };
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(at)) return { error: el.pending.nextWhenMissing };
  if (!comments) return { error: el.callLog.commentsMissing };
  const next = readNextAction(fd, comments);
  if (next && "error" in next) return next;
  const failed = await attempt("log call", () => logCall(doctorId, at, comments, next, trn(fd)));
  if (failed) return failed;
  revalidatePath(`/customers/${doctorId}`);
  revalidatePath(`/customers/${doctorId}/pending`);
  revalidatePath("/dashboard");
  redirect(`/customers/${doctorId}?saved=call`);
}

/** «Ιστορικό» on a pending row: the chain from api.crm.actions/getTimeline, loaded when the modal opens. */
/** «Ιστορικό ενεργειών» of a pending row – bound to the row's customer, whose items carry the edit/delete data. */
export async function taskTimelineAction(doctorId: string, taskId: string): Promise<{ entries: TimelineEntry[] } | { error: string }> {
  const user = await requireUser();
  try {
    return { entries: await taskTimeline(taskId, doctorId, user) };
  } catch (e) {
    unstable_rethrow(e); // expired session → /login
    console.error("[customers] task timeline failed", e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

/** «Χρονολόγιο» on the customer hub: api.crm.customers/getTimeline, loaded when the modal opens. */
export async function customerTimelineAction(doctorId: string): Promise<{ entries: TimelineEntry[] } | { error: string }> {
  const user = await requireUser();
  try {
    return { entries: await withOwnTasks(await customerTimeline(doctorId), doctorId, user) };
  } catch (e) {
    unstable_rethrow(e); // expired session → /login
    console.error("[customers] customer timeline failed", e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

export async function setOfferClosedAction(fd: FormData): Promise<ActionResult> {
  await requireUser();
  const doctorId = str(fd, "doctorId");
  const closed = str(fd, "closed");
  if (["YES", "NO", "PARTIAL"].includes(closed)) {
    const failed = await attempt("set offer closed", () => setOfferClosed(str(fd, "offerId"), closed as "YES" | "NO" | "PARTIAL"));
    if (failed) return failed;
  }
  revalidatePath(`/customers/${doctorId}/offers`);
  redirect(`/customers/${doctorId}/offers`);
}

/** «+ Νέα …» in the equipment pickers: the new (or same-named existing) SoftOne entry, or SoftOne's refusal. */
export async function createMachineRefAction(
  kind: MachineListKind,
  name: string,
  markId?: string,
): Promise<{ ref: MachineRef; existing: boolean } | { error: string }> {
  await requireUser();
  const clean = name.trim();
  if (!["category", "mark", "model"].includes(kind)) return { error: `Άγνωστη λίστα: ${kind}` };
  if (!clean) return { error: el.equipment.newNameMissing };
  try {
    return await createMachineRef(kind, clean, markId || undefined);
  } catch (e) {
    unstable_rethrow(e); // expired session → /login
    console.error("[customers] create machine ref failed", e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
