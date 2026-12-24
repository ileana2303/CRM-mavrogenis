import { el } from "@/lib/i18n/el";
import { SOON } from "@/lib/features";
import {
  customerTimeline,
  doctorFullName,
  getConsent,
  getDoctor,
  listEquipment,
} from "./customer-service";
import { listOffersForDoctor, offersFromEnvelope } from "./offer-service";
import { listProjectSummaries, projectSummariesFromEnvelope } from "./project-service";
import { pendingForDoctor, taskView } from "./task-service";
import { emporikoForAssistant } from "./customer-assistant-emporiko";
import { offerFindoc } from "@/lib/offer-findoc";

const MAX_TIMELINE = 15;
const MAX_COMMENT = 200;

function trimComment(s: string) {
  const t = s.trim();
  if (t.length <= MAX_COMMENT) return t;
  return `${t.slice(0, MAX_COMMENT)}…`;
}

/** CRM snapshot for the customer assistant (no signatures / base64). */
export async function buildCustomerAssistantContext(
  doctorId: string,
  opts?: { extraFindocs?: string[] },
) {
  const doctor = await getDoctor(doctorId);
  if (!doctor) return null;

  const [consent, equipment, pending, projects, offers, timeline] = await Promise.all([
    getConsent(doctorId),
    listEquipment(doctorId),
    pendingForDoctor(doctorId),
    SOON.projectList ? Promise.resolve(null) : listProjectSummaries(doctorId).then(projectSummariesFromEnvelope),
    listOffersForDoctor(doctorId).then(offersFromEnvelope),
    customerTimeline(doctorId).catch(() => [] as Awaited<ReturnType<typeof customerTimeline>>),
  ]);

  const activityLabel = doctor.activityType ? el.enums.activityType[doctor.activityType] : undefined;
  const rankLabel = doctor.rank ? el.enums.rank[doctor.rank] : undefined;

  const openTasks = pending.tasks
    .filter((t) => t.status === "OPEN")
    .map((t) => {
      const view = taskView(t);
      const kind = t.kind ?? "TASK";
      return {
        id: t.id,
        title: t.title,
        dueDate: t.dueDate,
        time: t.time,
        status: view,
        kind: el.timeline.kinds[kind] ?? kind,
        project: t.projectName ?? t.projectCode,
        owner: t.ownerName,
      };
    });

  const recentTimeline = timeline.slice(0, MAX_TIMELINE).map((e) => ({
    at: e.at,
    kind: el.timeline.kinds[e.kind] ?? e.kind,
    code: e.code,
    label: e.label,
    findoc: e.kind === "OFFER" ? offerFindoc(e.findoc, e.id) : undefined,
    comments: trimComment(e.comments),
    amount: e.amount,
    amountBasis: e.amountBasis ? el.timeline.amountBasis[e.amountBasis] : undefined,
  }));

  const emporikoDocuments = await emporikoForAssistant(timeline, opts?.extraFindocs ?? []);

  return {
    generatedAt: new Date().toISOString(),
    doctor: {
      id: doctor.id,
      name: doctorFullName(doctor),
      mobile: doctor.mobile,
      email: doctor.email,
      activityType: activityLabel,
      rank: rankLabel,
      hospitals: (doctor.hospitals ?? []).map((h) => h.name),
      clinicAddress: doctor.clinicAddress,
      city: doctor.city,
      postalCode: doctor.postalCode,
      afm: doctor.afm,
    },
    consent: consent
      ? {
          signed: true,
          signerName: consent.signerName,
          signedAt: consent.signedAt,
          channels: consent.channels,
        }
      : { signed: false },
    equipment: equipment.map((e) => ({
      category: e.category,
      manufacturer: e.manufacturer,
      model: e.model,
      purchaseYear: e.purchaseYear,
      serviceContract: e.serviceContract,
      serialNumber: e.serialNumber,
      price: e.price ?? null,
    })),
    pending: {
      counts: pending.counts,
      openTasks,
      linkedProjects: pending.projects.map((p) => ({
        code: p.code,
        title: p.title,
        state: p.state.name,
        category: p.category.name,
      })),
    },
    projects: (projects ?? []).map((p) => ({
      code: p.code,
      title: p.title,
      active: p.active,
      state: p.state.name,
      category: p.category.name,
      updatedAt: p.updatedAt,
    })),
    offers: offers.slice(0, 20).map((o) => ({
      number: o.number,
      date: o.date,
      title: o.title,
      status: el.enums.offerStatus[o.status],
      total: o.total,
      closed: o.closed ? el.enums.offerClosed[o.closed] : undefined,
    })),
    recentTimeline,
    /** Sales docs with line items (api/timeline/search emporiko detail — as in Χρονολόγιο). */
    emporikoDocuments,
  };
}

export type CustomerAssistantContext = NonNullable<Awaited<ReturnType<typeof buildCustomerAssistantContext>>>;