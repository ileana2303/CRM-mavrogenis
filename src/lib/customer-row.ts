import { pickCol, numCol } from "@/lib/s1-pick";
import type { ActivityType, Doctor, HospitalRef } from "@/server/domain/types";

function splitName(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return { firstName: "", lastName: name.trim() };
  return { lastName: parts[0] ?? "", firstName: parts.slice(1).join(" ") };
}

/** Map a raw `api.crm.customers/getData` / list row to the CRM `Doctor` shape (keeps all fields on the row). */
export function doctorFromRow(r: Record<string, unknown>): Doctor {
  const name = pickCol(r, "name") ?? "";
  const split = splitName(name);
  const act = String(pickCol(r, "actType") ?? "");
  const hospitalsRaw = (r.hospitals as Array<Record<string, unknown>> | undefined) ?? [];
  const hospitals: HospitalRef[] = hospitalsRaw.map((h) => ({
    id: String(pickCol(h, "trdRel") ?? ""),
    code: pickCol(h, "trdRel_customer_code"),
    name: pickCol(h, "trdRel_customer_name") ?? "",
    lineNo: h.linenum !== undefined && h.linenum !== null ? Number(h.linenum) : undefined,
  }));
  const trdr = pickCol(r, "trdr") ?? "";
  return {
    id: String(trdr),
    firstName: pickCol(r, "firstName", "CCCFNAME") ?? split.firstName,
    lastName: pickCol(r, "lastName", "CCCLNAME") ?? split.lastName,
    mobile: pickCol(r, "mobilePhone", "phone02") ?? "",
    email: pickCol(r, "email") ?? "",
    activityType: (act === "1" ? "PRIVATE" : act === "2" ? "PUBLIC" : undefined) as ActivityType | undefined,
    clinicAddress: pickCol(r, "address") ?? "",
    city: pickCol(r, "city") ?? "",
    postalCode: pickCol(r, "zip") ?? "",
    hospitals,
    afm: pickCol(r, "afm") ?? "",
    rank: undefined,
    salesmanId: pickCol(r, "salesman") ?? "",
    salesmanName:
      [pickCol(r, "salesman_prsn_name"), pickCol(r, "salesman_prsn_name2")].filter(Boolean).join(" ") || undefined,
    softoneTrdr: numCol(r, "trdr") ?? Number(trdr),
    createdAt: pickCol(r, "insDate") ?? new Date(0).toISOString(),
    updatedAt: pickCol(r, "updDate", "insDate") ?? new Date(0).toISOString(),
  };
}

export function doctorFromEnvelope(env: { data?: Record<string, unknown>[] }) {
  const row = env.data?.[0];
  return row ? doctorFromRow(row) : null;
}