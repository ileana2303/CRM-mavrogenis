import type { DoctorBody } from "@/lib/api/schemas/customers";

export function hospitalsFromFormData(fd: FormData) {
  return fd
    .getAll("hospitalId")
    .map(String)
    .filter(Boolean)
    .map((id) => {
      const name = String(fd.get(`hospitalName_${id}`) ?? "").trim();
      return { id, name };
    });
}

export function doctorBodyFromFormData(fd: FormData, submitter: HTMLButtonElement | null): DoctorBody & { id?: string; intent?: string } {
  const intent = submitter?.name === "intent" ? submitter.value : String(fd.get("intent") ?? "");
  return {
    id: String(fd.get("id") ?? "") || undefined,
    intent: intent || undefined,
    firstName: String(fd.get("firstName") ?? ""),
    lastName: String(fd.get("lastName") ?? ""),
    mobile: String(fd.get("mobile") ?? ""),
    email: String(fd.get("email") ?? ""),
    activityType: (() => {
      const v = String(fd.get("activityType") ?? "");
      return v === "PRIVATE" || v === "PUBLIC" ? v : undefined;
    })(),
    clinicAddress: String(fd.get("clinicAddress") ?? ""),
    city: String(fd.get("city") ?? ""),
    postalCode: String(fd.get("postalCode") ?? ""),
    hospitals: hospitalsFromFormData(fd),
    afm: String(fd.get("afm") ?? ""),
    rank: (() => {
      const v = String(fd.get("rank") ?? "");
      return (["RESIDENT", "CURATOR", "DIRECTOR", "PROFESSOR"] as const).includes(v as "RESIDENT") ? (v as DoctorBody["rank"]) : undefined;
    })(),
    salesmanId: String(fd.get("salesmanId") ?? ""),
  };
}

export function recordFromFormData(fd: FormData) {
  const o: Record<string, unknown> = {};
  fd.forEach((v, k) => {
    if (o[k] !== undefined) {
      o[k] = Array.isArray(o[k]) ? [...(o[k] as unknown[]), v] : [o[k], v];
    } else o[k] = v;
  });
  return o;
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export function consentBodyFromFormData(fd: FormData) {
  return {
    doctorId: str(fd, "doctorId"),
    signerName: str(fd, "signerName"),
    signature: str(fd, "signature"),
    channels: {
      email: fd.get("ch_email") === "on",
      sms: fd.get("ch_sms") === "on",
      phone: fd.get("ch_phone") === "on",
      viber: fd.get("ch_viber") === "on",
    },
  };
}

export function equipmentBodyFromFormData(fd: FormData) {
  const doctorId = str(fd, "doctorId");
  const rows = JSON.parse(str(fd, "rows") || "[]") as unknown[];
  return { doctorId, rows };
}

export function projectS1BodyFromFormData(fd: FormData, submitter: HTMLButtonElement | null) {
  const markIds = [...new Set(fd.getAll("markId").map(String).filter((v) => /^\d+$/.test(v)))];
  const body: Record<string, unknown> = {
    doctorId: str(fd, "doctorId"),
    title: str(fd, "title"),
    categoryId: str(fd, "categoryId"),
    stateId: str(fd, "stateId"),
    notes: str(fd, "notes"),
    markIds,
  };
  if (str(fd, "then") === "offer") body.then = "offer";
  const projectId = str(fd, "projectId");
  if (projectId) body.projectId = projectId;
  if (!projectId) body.mode = "s1";
  return body;
}

export function offerClosedBodyFromFormData(fd: FormData) {
  return {
    doctorId: str(fd, "doctorId"),
    offerId: str(fd, "offerId"),
    closed: str(fd, "closed"),
  };
}

export function projectStateBodyFromFormData(fd: FormData) {
  return {
    doctorId: str(fd, "doctorId"),
    projectId: str(fd, "projectId"),
    stateId: str(fd, "stateId"),
    currentStateId: str(fd, "currentStateId"),
  };
}

export function addTaskBodyFromFormData(fd: FormData) {
  const ownerId = str(fd, "ownerId");
  const trnDate = str(fd, "trnDate");
  return {
    doctorId: str(fd, "doctorId"),
    title: str(fd, "title"),
    dueDate: str(fd, "dueDate"),
    projectId: str(fd, "projectId") || undefined,
    ownerId: /^\d+$/.test(ownerId) ? ownerId : undefined,
    trnDate: /^\d{4}-\d{2}-\d{2}$/.test(trnDate) ? trnDate : undefined,
  };
}

export function offerBodyFromFormData(fd: FormData) {
  return {
    doctorId: str(fd, "doctorId"),
    projectId: str(fd, "projectId"),
    comments: str(fd, "comments"),
    lines: JSON.parse(str(fd, "lines") || "[]"),
    fromTask: str(fd, "fromTask") || undefined,
    fromKind: str(fd, "fromKind") || undefined,
  };
}

export function visitBodyFromFormData(fd: FormData, submitter: HTMLButtonElement | null) {
  return {
    doctorId: str(fd, "doctorId"),
    contactMethod: str(fd, "contactMethod") || "VISIT",
    topic: str(fd, "topic") || "GENERAL",
    outcome: str(fd, "outcome") || "NONE",
    nextActionDate: str(fd, "nextActionDate") || undefined,
    comment: str(fd, "comment"),
    projectId: str(fd, "projectId") || undefined,
    intent: submitter?.name === "intent" && submitter.value === "newProject" ? "newProject" : undefined,
  };
}