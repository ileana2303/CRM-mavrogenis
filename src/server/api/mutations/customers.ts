import { jsonOk, jsonErr } from "@/server/api/handler";
import { apiAttempt } from "@/server/api/attempt";
import { consentBodySchema, doctorBodySchema, doctorInputFromBody, equipmentBodySchema } from "@/lib/api/schemas/customers";
import { el } from "@/lib/i18n/el";
import type { Session } from "@/server/auth/jwt";
import type { ActionKind, MachineListKind, NextActionKind } from "@/server/domain/types";
import { NEXT_ACTION_KINDS } from "@/server/domain/types";
import {
  createDoctor,
  createMachineRef as createMachineRefSvc,
  saveConsent as saveConsentSvc,
  saveEquipment as saveEquipmentSvc,
  updateDoctor,
} from "@/server/services/customer-service";
import { recordVisit } from "@/server/services/visit-service";
import { arrive, depart, departWithReport as departWithReportSvc } from "@/server/services/checkin-service";
import {
  addTask as addTaskSvc,
  closeWithNextAction,
  completeTask,
  deleteTask as deleteTaskSvc,
  editTask as editTaskSvc,
  logCall as logCallSvc,
  reopenTask,
} from "@/server/services/task-service";
import { setOfferClosed as setOfferClosedSvc } from "@/server/services/offer-service";

const ACTION_KINDS: readonly ActionKind[] = ["TASK", ...NEXT_ACTION_KINDS];

export async function saveDoctor(session: Session, body: unknown) {
  const parsed = doctorBodySchema.safeParse(body);
  if (!parsed.success) return jsonErr(parsed.error.message, 400);
  const { id, intent, ...rest } = parsed.data;
  const goConsent = intent === "consent";
  let doctor: { id: string } | undefined;
  const failed = await apiAttempt("save doctor", async () => {
    doctor = id ? await updateDoctor(id, doctorInputFromBody({ ...rest, id })) : await createDoctor(doctorInputFromBody(rest), session);
  });
  if (failed) return failed;
  if (!doctor) return jsonErr("Δεν επιστράφηκε πελάτης από το SoftOne.");
  return jsonOk({ id: doctor.id }, { redirect: goConsent ? `/customers/${doctor.id}/consent` : `/customers/${doctor.id}` });
}

export async function saveConsent(session: Session, body: unknown) {
  const parsed = consentBodySchema.safeParse(body);
  if (!parsed.success) return jsonErr(parsed.error.message, 400);
  const { doctorId, signerName, signature, channels } = parsed.data;
  if (!signature.startsWith("data:image/png")) return jsonErr(el.consent.noSignature);
  const failed = await apiAttempt("save consent", () => saveConsentSvc(doctorId, signerName, signature, channels, session));
  if (failed) return failed;
  return jsonOk(undefined, { redirect: `/customers/${doctorId}?saved=consent` });
}

export async function saveEquipment(_session: Session, body: unknown) {
  const parsed = equipmentBodySchema.safeParse(body);
  if (!parsed.success) return jsonErr("Μη έγκυρες γραμμές εξοπλισμού.");
  const { doctorId, rows } = parsed.data;
  const failed = await apiAttempt("save equipment", () =>
    saveEquipmentSvc(
      doctorId,
      rows.filter((r) => r.manufacturer || r.model || r.category),
    ),
  );
  if (failed) return failed;
  return jsonOk(undefined, { redirect: `/customers/${doctorId}?saved=equipment` });
}

export async function saveVisit(session: Session, body: Record<string, unknown>) {
  const doctorId = String(body.doctorId ?? "");
  const intent = String(body.intent ?? "");
  await recordVisit(
    doctorId,
    {
      contactMethod: (String(body.contactMethod || "VISIT") as "VISIT" | "PHONE" | "EMAIL"),
      topic: (String(body.topic || "GENERAL") as "GENERAL" | "EQUIPMENT" | "PROJECT" | "OFFER"),
      outcome: (String(body.outcome || "NONE") as "NONE" | "CONTACT" | "SEND_MATERIAL" | "DEMO" | "OFFER"),
      nextActionDate: String(body.nextActionDate || "") || undefined,
      comment: String(body.comment ?? ""),
      projectId: String(body.projectId || "") || undefined,
    },
    session,
  );
  if (intent === "newProject") return jsonOk(undefined, { redirect: `/customers/${doctorId}/projects/new` });
  return jsonOk(undefined, { redirect: `/customers/${doctorId}?saved=visit` });
}

export async function checkIn(session: Session, doctorId: string, body: { kind: "arrive" | "depart"; geo: { lat?: number; lng?: number } }) {
  const rec = body.kind === "arrive" ? await arrive(doctorId, session, body.geo) : await depart(doctorId, session, body.geo);
  return jsonOk(rec ? { arrivedAt: rec.arrivedAt, departedAt: rec.departedAt ?? null } : null);
}

function ownerId(body: Record<string, unknown>, key = "ownerId") {
  const v = String(body[key] ?? "").trim();
  return /^\d+$/.test(v) ? v : undefined;
}

function trnDate(body: Record<string, unknown>, key = "trnDate") {
  const v = String(body[key] ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined;
}

function actionKind(body: Record<string, unknown>, key = "itemKind"): ActionKind | null {
  const k = String(body[key] ?? "TASK");
  return (ACTION_KINDS as readonly string[]).includes(k) ? (k as ActionKind) : null;
}

function backTo(body: Record<string, unknown>, doctorId: string) {
  const back = String(body.back ?? "").trim();
  return back.startsWith("/") && !back.startsWith("//") ? back : `/customers/${doctorId}/pending?filter=${String(body.filter ?? "open")}`;
}

export async function addTask(session: Session, body: Record<string, unknown>) {
  const doctorId = String(body.doctorId ?? "");
  const title = String(body.title ?? "").trim();
  const dueDate = String(body.dueDate ?? "").trim();
  if (!title || !dueDate) return jsonErr("Συμπληρώστε τίτλο και ημερομηνία.");
  const failed = await apiAttempt("add task", () =>
    addTaskSvc(doctorId, title, dueDate, session, String(body.projectId || "") || undefined, ownerId(body), trnDate(body)),
  );
  if (failed) return failed;
  return jsonOk(undefined, { redirect: `/customers/${doctorId}/pending` });
}

export async function toggleTask(body: Record<string, unknown>) {
  const id = String(body.id ?? "");
  const doctorId = String(body.doctorId ?? "");
  const kind = actionKind(body);
  if (!kind) return jsonErr(`Άγνωστος τύπος ενέργειας: ${String(body.itemKind ?? "")}`);
  const failed = await apiAttempt("toggle task", () => (String(body.op) === "reopen" ? reopenTask(id, kind) : completeTask(id, kind)));
  if (failed) return failed;
  return jsonOk(undefined, { redirect: backTo(body, doctorId) });
}

export async function editTask(session: Session, body: Record<string, unknown>) {
  const id = String(body.id ?? "");
  const doctorId = String(body.doctorId ?? "");
  const kind = actionKind(body);
  const date = String(body.date ?? "");
  const time = String(body.time ?? "");
  if (!kind) return jsonErr(`Άγνωστος τύπος ενέργειας: ${String(body.itemKind ?? "")}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return jsonErr(el.pending.editDateMissing);
  if (kind !== "TASK" && !/^\d{2}:\d{2}$/.test(time)) return jsonErr(el.pending.nextWhenMissing);
  const title = String(body.title ?? "");
  if (kind === "TASK" && !title) return jsonErr(el.pending.editTitleMissing);
  const projectId = body.projectId !== undefined ? String(body.projectId ?? "") : undefined;
  if (projectId && !/^\d+$/.test(projectId)) return jsonErr(`Μη έγκυρο project: ${projectId}`);
  const failed = await apiAttempt("edit task", () =>
    editTaskSvc(id, doctorId, { title, date, time: kind === "TASK" ? undefined : time, ownerId: ownerId(body), projectId }, session),
  );
  if (failed) return failed;
  return jsonOk();
}

export async function deleteTask(session: Session, body: Record<string, unknown>) {
  const failed = await apiAttempt("delete task", () => deleteTaskSvc(String(body.id), String(body.doctorId), session));
  if (failed) return failed;
  return jsonOk();
}

export async function nextAction(session: Session, body: Record<string, unknown>) {
  const taskId = String(body.taskId ?? "");
  const doctorId = String(body.doctorId ?? "");
  const kind = String(body.kind ?? "") as NextActionKind;
  const taskKind = actionKind(body);
  const date = String(body.date ?? "");
  const time = String(body.time ?? "");
  if (!taskKind) return jsonErr(`Άγνωστος τύπος ενέργειας: ${String(body.itemKind ?? "")}`);
  if (!NEXT_ACTION_KINDS.includes(kind)) return jsonErr(el.pending.nextKindMissing);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return jsonErr(el.pending.nextWhenMissing);
  const failed = await apiAttempt("next action", () =>
    closeWithNextAction(taskId, taskKind, {
      kind,
      doctorId,
      fromTaskId: taskId,
      projectId: String(body.projectId || "") || undefined,
      ownerId: ownerId(body),
      trnDate: trnDate(body),
      at: `${date} ${time}`,
      comments: String(body.comments ?? ""),
    }),
  );
  if (failed) return failed;
  return jsonOk(undefined, { redirect: backTo(body, doctorId) });
}

function readNextAction(body: Record<string, unknown>, fallbackComments: string) {
  const kind = String(body.nextKind ?? "");
  if (!kind) return undefined;
  if (!NEXT_ACTION_KINDS.includes(kind as NextActionKind)) return { error: el.pending.nextKindMissing };
  const date = String(body.nextDate ?? "");
  const time = String(body.nextTime ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { error: el.pending.nextWhenMissing };
  return {
    kind: kind as NextActionKind,
    at: `${date} ${time}`,
    comments: String(body.nextComments ?? "") || fallbackComments,
    ownerId: ownerId(body, "nextOwnerId"),
    trnDate: trnDate(body, "nextTrnDate"),
  };
}

export async function departWithReport(session: Session, body: Record<string, unknown>) {
  const doctorId = String(body.doctorId ?? "");
  const notes = String(body.notes ?? "");
  const next = readNextAction(body, notes);
  if (next && "error" in next) return jsonErr(String(next.error));
  const num = (k: string) => (body[k] != null && String(body[k]) ? Number(body[k]) : undefined);
  const failed = await apiAttempt("depart", () => departWithReportSvc(doctorId, session, { lat: num("lat"), lng: num("lng") }, notes, next as Parameters<typeof departWithReportSvc>[4]));
  if (failed) return failed;
  return jsonOk(undefined, { redirect: `/customers/${doctorId}?saved=visit` });
}

export async function logCall(session: Session, body: Record<string, unknown>) {
  const doctorId = String(body.doctorId ?? "");
  const at = String(body.at ?? "");
  const comments = String(body.comments ?? "");
  if (!/^\d+$/.test(doctorId)) return jsonErr("Λείπει ο πελάτης.");
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(at)) return jsonErr(el.pending.nextWhenMissing);
  if (!comments) return jsonErr(el.callLog.commentsMissing);
  const next = readNextAction(body, comments);
  if (next && "error" in next) return jsonErr(String(next.error));
  const failed = await apiAttempt("log call", () => logCallSvc(doctorId, at, comments, next as Parameters<typeof logCallSvc>[3], trnDate(body)));
  if (failed) return failed;
  return jsonOk(undefined, { redirect: `/customers/${doctorId}?saved=call` });
}

export async function setOfferClosed(body: Record<string, unknown>) {
  const doctorId = String(body.doctorId ?? "");
  const closed = String(body.closed ?? "");
  if (["YES", "NO", "PARTIAL"].includes(closed)) {
    const failed = await apiAttempt("set offer closed", () => setOfferClosedSvc(String(body.offerId), closed as "YES" | "NO" | "PARTIAL"));
    if (failed) return failed;
  }
  return jsonOk(undefined, { redirect: `/customers/${doctorId}/offers` });
}

export async function createMachineRef(_session: Session, body: { kind: MachineListKind; name: string; markId?: string }) {
  const clean = body.name.trim();
  if (!["category", "mark", "model"].includes(body.kind)) return jsonErr(`Άγνωστη λίστα: ${body.kind}`);
  if (!clean) return jsonErr(el.equipment.newNameMissing);
  try {
    const ref = await createMachineRefSvc(body.kind, clean, body.markId || undefined);
    return jsonOk(ref);
  } catch (e) {
    return jsonErr(e instanceof Error ? e.message : String(e));
  }
}