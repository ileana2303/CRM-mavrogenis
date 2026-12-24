import { athensToday } from "@/lib/athens";
import { projectRowActive, projectRowCode, projectRowId, projectRowTitle } from "@/lib/project-list-row";
import { rowToTask, type S1PendingRow } from "@/server/data/softone/mappers";
import type { Task, TaskStatusView } from "@/server/domain/types";

const PENDING_SERIES = () => ({ arrival: Number(process.env.S1_ARRIVAL_SERIES ?? 2001), email: Number(process.env.S1_EMAIL_SERIES ?? 1003) });

function taskView(t: Task): TaskStatusView {
  if (t.status === "DONE") return "DONE";
  return t.dueDate < athensToday() ? "OVERDUE" : "OPEN";
}

export type PendingUi = {
  tasks: (Task & { view: TaskStatusView })[];
  counts: { open: number; overdue: number; done: number };
  projects: { id: string; title: string; code: string; active: boolean }[];
};

export type MyDayUi = { today: string; overdue: Task[]; dueToday: Task[] };

const byWhen = (a: Task, b: Task) => (a.dueDate + (a.time ?? "")).localeCompare(b.dueDate + (b.time ?? ""));

/** Turn a raw `getPendings` JS answer into what the pending UI expects. */
export function pendingUiFromJs(raw: Record<string, unknown>, doctorId: string, userId: string): PendingUi {
  const rows = (Array.isArray(raw.data) ? raw.data : []) as S1PendingRow[];
  const series = PENDING_SERIES();
  const tasks = rows.map((r) => rowToTask(r, doctorId, userId, series)).filter((t): t is Task => !!t);
  const views = tasks.map((t) => ({ ...t, view: taskView(t) }));
  const projectsRaw = (Array.isArray(raw.projects) ? raw.projects : []) as Record<string, unknown>[];
  const projects = projectsRaw.map((r) => ({
    id: projectRowId(r),
    title: projectRowTitle(r),
    code: projectRowCode(r),
    active: projectRowActive(r),
  }));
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

/** Ημερολόγιο: items dated in range from raw `getPendings` { prsn, fromDate, finalDate } (open and done). */
export function calendarItemsFromJs(raw: Record<string, unknown>, fallbackUserId: string): Task[] {
  const rows = (Array.isArray(raw.data) ? raw.data : []) as S1PendingRow[];
  return rows
    .map((r) => rowToTask(r, "", fallbackUserId, PENDING_SERIES()))
    .filter((task): task is Task => !!task)
    .sort(byWhen);
}

/** «Η μέρα μου»: open items due today or earlier from a raw `getPendings` { prsn, toDate } answer. */
export function myDayFromJs(raw: Record<string, unknown>, userId: string): MyDayUi {
  const t = athensToday();
  const rows = (Array.isArray(raw.data) ? raw.data : []) as S1PendingRow[];
  const items = rows
    .map((r) => rowToTask(r, "", userId, PENDING_SERIES()))
    .filter((task): task is Task => !!task)
    .filter((x) => x.status === "OPEN");
  return {
    today: t,
    overdue: items.filter((x) => x.dueDate < t).sort(byWhen),
    dueToday: items.filter((x) => x.dueDate === t).sort(byWhen),
  };
}