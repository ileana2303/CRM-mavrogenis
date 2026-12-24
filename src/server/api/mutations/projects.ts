import { z } from "zod";
import { jsonOk, jsonErr } from "@/server/api/handler";
import { apiAttempt } from "@/server/api/attempt";
import { el } from "@/lib/i18n/el";
import type { Session } from "@/server/auth/jwt";
import type { ActionKind, FollowUpContactMethod, FollowUpResult, NextAction, ProjectType } from "@/server/domain/types";
import {
  createProjectCompany,
  updateProject,
  addFollowUp,
  closeProject,
  createProject,
  createProjectForDoctor,
  calculateOfferForProject,
  createOfferForProject,
  getProject,
  setProjectState,
  deleteProject,
  requestOffer,
  reviseOffer,
} from "@/server/services/project-service";
import { getOffer, markOfferSent, priceOffer } from "@/server/services/offer-service";
import { completeTask } from "@/server/services/task-service";
import type { PriceLineInput } from "@/server/services/offer-service";

const num = (v: unknown) => {
  const n = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

const linesSchema = z.array(
  z.object({
    productCode: z.string(),
    qty: z.union([z.number(), z.string()]),
    floorPrice: z.union([z.number(), z.string()]),
    discountPct: z.union([z.number(), z.string()]),
    specialDiscountPct: z.union([z.number(), z.string()]),
  }),
);

const offerLinesSchema = z.array(
  z.object({
    mtrl: z.string().min(1),
    qty: z.number().positive(),
    price: z.number().nonnegative().nullable(),
    discountPct: z.number().min(0).max(100).nullable(),
    discountValue: z.number().nonnegative().nullable(),
    lineValue: z.number().nonnegative().nullable(),
  }),
);

const reviseSchema = z.array(z.object({ lineNo: z.number(), discountPct: z.union([z.number(), z.string()]), specialDiscountPct: z.union([z.number(), z.string()]) }));

const STATE_OFFER_SENT = "1030";

export async function createLegacyProject(session: Session, body: Record<string, unknown>) {
  const doctorId = String(body.doctorId ?? "");
  const parsed = linesSchema.safeParse(body.lines ?? []);
  const lines = parsed.success
    ? parsed.data.map((l) => ({
        productCode: l.productCode,
        qty: num(l.qty) || 1,
        floorPrice: num(l.floorPrice),
        discountPct: num(l.discountPct),
        specialDiscountPct: num(l.specialDiscountPct),
      }))
    : [];
  const type = String(body.type ?? "");
  const project = await createProject(
    doctorId,
    {
      type: (["NEW_CLINIC", "REPLACEMENT", "PUBLIC_TENDER"].includes(type) ? type : "REPLACEMENT") as ProjectType,
      title: String(body.title ?? ""),
      notes: String(body.notes ?? ""),
      lines,
      requestOffer: body.intent === "requestOffer",
    },
    session,
  );
  return jsonOk({ project }, { redirect: `/customers/${doctorId}/projects/${project.id}${body.intent === "requestOffer" ? "?sent=1" : ""}` });
}

export async function requestOfferForProject(session: Session, projectId: string) {
  const project = await getProject(projectId);
  if (!project) return jsonErr("not found", 404);
  await requestOffer(project, session);
  return jsonOk(undefined, { redirect: `/customers/${project.doctorId}/projects/${project.id}?sent=1` });
}

export async function followUp(session: Session, body: Record<string, unknown>) {
  const project = await getProject(String(body.projectId ?? ""));
  if (!project) return jsonErr("not found", 404);
  await addFollowUp(
    project,
    {
      contactMethod: (String(body.contactMethod || "PHONE") as FollowUpContactMethod),
      result: (String(body.result || "WAITING") as FollowUpResult),
      comment: String(body.comment ?? ""),
      nextAction: (String(body.nextAction || "NONE") as NextAction),
      nextActionDate: String(body.nextActionDate || "") || undefined,
    },
    session,
  );
  return jsonOk(undefined, { redirect: `/customers/${project.doctorId}/projects/${project.id}?saved=followup` });
}

export async function revise(session: Session, body: Record<string, unknown>) {
  const project = await getProject(String(body.projectId ?? ""));
  if (!project) return jsonErr("not found", 404);
  const reason = String(body.reason ?? "");
  if (!reason) return jsonOk(undefined, { redirect: `/customers/${project.doctorId}/projects/${project.id}/revise?error=reason` });
  const parsed = reviseSchema.safeParse(body.lines ?? []);
  await reviseOffer(
    project,
    {
      lines: parsed.success ? parsed.data.map((l) => ({ lineNo: l.lineNo, discountPct: num(l.discountPct), specialDiscountPct: num(l.specialDiscountPct) })) : [],
      notes: String(body.notes ?? ""),
      reason,
    },
    session,
  );
  return jsonOk(undefined, { redirect: `/customers/${project.doctorId}/projects/${project.id}?sent=1` });
}

export async function closeProjectAction(session: Session, body: Record<string, unknown>) {
  const project = await getProject(String(body.projectId ?? ""));
  if (!project) return jsonErr("not found", 404);
  const lines = project.lines.map((l) => ({
    lineNo: l.lineNo,
    won: body[`won_${l.lineNo}`] === "YES",
    competitor: String(body[`competitor_${l.lineNo}`] ?? ""),
    competitorModel: String(body[`competitorModel_${l.lineNo}`] ?? ""),
    competitorPrice: body[`competitorPrice_${l.lineNo}`] != null && String(body[`competitorPrice_${l.lineNo}`]) ? num(body[`competitorPrice_${l.lineNo}`]) : null,
    closeComments: String(body[`comments_${l.lineNo}`] ?? ""),
  }));
  await closeProject(project, lines, session);
  return jsonOk(undefined, { redirect: `/customers/${project.doctorId}/projects/${project.id}?saved=closed` });
}

export async function markOfferSentAction(session: Session, offerId: string) {
  const offer = await getOffer(offerId);
  if (!offer) return jsonErr("not found", 404);
  await markOfferSent(offer, session);
  return jsonOk(undefined, { redirect: `/customers/${offer.doctorId}/projects/${offer.projectId}?saved=sent` });
}

export async function createProjectCompanyAction(name: string) {
  const clean = name.trim();
  if (!clean) return jsonErr(el.equipment.newNameMissing);
  try {
    const { ref } = await createProjectCompany(clean);
    return jsonOk({ ref: { id: ref.id, name: ref.name } });
  } catch (e) {
    return jsonErr(e instanceof Error ? e.message : String(e));
  }
}

export async function createS1Project(session: Session, body: Record<string, unknown>) {
  const doctorId = String(body.doctorId ?? "");
  const title = String(body.title ?? "").trim();
  const categoryId = String(body.categoryId ?? "").trim();
  const stateId = String(body.stateId ?? "").trim();
  if (!title || !categoryId || !stateId) return jsonErr(el.projects.requiredError);
  try {
    const markIds = [...new Set((body.markIds as string[] | undefined)?.filter((v) => /^\d+$/.test(v)) ?? [])];
    const { id: projectId } = await createProjectForDoctor({ doctorId, title, categoryId, stateId, notes: String(body.notes ?? ""), markIds }, session);
    if (body.then === "offer") return jsonOk({ projectId }, { redirect: `/customers/${doctorId}/projects/${projectId}/offers/new` });
    return jsonOk({ projectId }, { redirect: `/customers/${doctorId}/projects?saved=1` });
  } catch (e) {
    return jsonErr(e instanceof Error ? e.message : String(e));
  }
}

export async function updateS1Project(session: Session, body: Record<string, unknown>) {
  const doctorId = String(body.doctorId ?? "");
  const projectId = String(body.projectId ?? "");
  const title = String(body.title ?? "").trim();
  const categoryId = String(body.categoryId ?? "").trim();
  const stateId = String(body.stateId ?? "").trim();
  if (!/^\d+$/.test(projectId)) return jsonErr(`Μη έγκυρο project: ${projectId}`);
  if (!title || !categoryId || !stateId) return jsonErr(el.projects.requiredError);
  try {
    const markIds = [...new Set((body.markIds as string[] | undefined)?.filter((v) => /^\d+$/.test(v)) ?? [])];
    await updateProject(projectId, { title, categoryId, stateId, notes: String(body.notes ?? ""), markIds });
  } catch (e) {
    return jsonErr(e instanceof Error ? e.message : String(e));
  }
  return jsonOk(undefined, { redirect: `/customers/${doctorId}/projects/${projectId}?saved=edit` });
}

export async function deleteProjectAction(body: Record<string, unknown>) {
  const doctorId = String(body.doctorId ?? "");
  const projectId = String(body.projectId ?? "");
  if (!/^\d+$/.test(projectId)) return jsonErr(`Μη έγκυρο project: ${projectId}`);
  const failed = await apiAttempt("delete project", () => deleteProject(projectId, doctorId));
  if (failed) return failed;
  return jsonOk(undefined, { redirect: `/customers/${doctorId}/projects?deleted=1` });
}

export async function setProjectStateAction(body: Record<string, unknown>) {
  const doctorId = String(body.doctorId ?? "");
  const projectId = String(body.projectId ?? "");
  const stateId = String(body.stateId ?? "");
  if (!stateId) return jsonErr(el.projects.requiredError);
  if (stateId !== String(body.currentStateId ?? "")) {
    const failed = await apiAttempt("set state", () => setProjectState(projectId, stateId));
    if (failed) return failed;
  }
  return jsonOk(undefined, { redirect: `/customers/${doctorId}/projects/${projectId}?saved=state` });
}

export async function calculateOffer(session: Session, body: Record<string, unknown>) {
  const parsed = offerLinesSchema.safeParse(body.lines);
  if (!parsed.success) return jsonErr("Ελέγξτε τις γραμμές: ποσότητα > 0, τιμή ≥ 0, έκπτωση 0–100%, αξία ≥ 0.");
  if (parsed.data.length === 0) return jsonOk({ lines: [], net: 0, vat: 0, total: 0 });
  try {
    return jsonOk(
      await calculateOfferForProject(
        { doctorId: String(body.doctorId), projectId: String(body.projectId), comments: "", lines: parsed.data },
        session,
      ),
    );
  } catch (e) {
    return jsonErr(e instanceof Error ? e.message : String(e));
  }
}

export async function createProjectOffer(session: Session, body: Record<string, unknown>) {
  const doctorId = String(body.doctorId ?? "");
  const projectId = String(body.projectId ?? "");
  const parsed = offerLinesSchema.safeParse(body.lines);
  if (!parsed.success) return jsonErr("Ελέγξτε τις γραμμές: είδος, ποσότητα > 0, τιμή ≥ 0, έκπτωση 0–100%, αξία ≥ 0.");
  if (parsed.data.length === 0) return jsonErr("Προσθέστε τουλάχιστον ένα είδος.");
  const failed = await apiAttempt("create offer", () =>
    createOfferForProject({ doctorId, projectId, comments: String(body.comments ?? ""), lines: parsed.data }, session),
  );
  if (failed) return failed;
  const fromTask = String(body.fromTask ?? "");
  const fromKind = String(body.fromKind || "TASK");
  let taskQs = "";
  if (/^\d+$/.test(fromTask) && ["TASK", "CALL", "EMAIL", "MEETING"].includes(fromKind)) {
    try {
      await completeTask(fromTask, fromKind as ActionKind);
    } catch {
      taskQs = "&task=failed";
    }
  }
  if (!projectId) return jsonOk(undefined, { redirect: `/customers/${doctorId}/offers?saved=offer${taskQs}` });
  let stageQs = "";
  try {
    await setProjectState(projectId, STATE_OFFER_SENT);
  } catch {
    stageQs = "&stage=failed";
  }
  return jsonOk(undefined, { redirect: `/customers/${doctorId}/projects/${projectId}?saved=offer${stageQs}${taskQs}` });
}

export async function priceSupportOffer(session: Session, body: Record<string, unknown>) {
  const offerId = String(body.offerId ?? "");
  const offer = await getOffer(offerId);
  if (!offer) return jsonErr("not found", 404);
  const lines = body.lines as PriceLineInput[];
  const supportNotes = String(body.supportNotes ?? "");
  await priceOffer(offer, lines, supportNotes, session);
  return jsonOk(undefined, { redirect: `/support/requests/${offerId}?saved=1` });
}