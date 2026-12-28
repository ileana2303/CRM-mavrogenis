import { pickCol, numCol } from "@/lib/s1-pick";

/** Display helpers for a raw `api.crm.offers/list` row (all fields still on the object). */
export function offerRowId(r: Record<string, unknown>) {
  return pickCol(r, "findoc") ?? "";
}

export function offerRowDate(r: Record<string, unknown>) {
  const d = pickCol(r, "trnDate", "insDate") ?? "";
  return d.slice(0, 10);
}

export function offerRowTitle(r: Record<string, unknown>) {
  return pickCol(r, "fincode") ?? offerRowId(r);
}

export function offerRowNumber(r: Record<string, unknown>) {
  return pickCol(r, "fincode") ?? offerRowId(r);
}

export function offerRowVersion(r: Record<string, unknown>) {
  return numCol(r, "cccversion") ?? 1;
}

export function offerRowTotal(r: Record<string, unknown>) {
  return numCol(r, "netAmnt", "sumAmnt") ?? 0;
}

export function offerRowStatusName(r: Record<string, unknown>) {
  return pickCol(r, "ccccrmstatusname", "CCCCRMSTATUSNAME");
}

/** Offers in the CRM pricing workflow cannot be edited or deleted in-app. */
export function offerRowHasCrmStatus(r: Record<string, unknown>) {
  return (
    pickCol(r, "ccccrmstatus", "CCCCRMSTATUS") !== undefined ||
    pickCol(r, "ccccrmstatusname", "CCCCRMSTATUSNAME") !== undefined
  );
}

export function offerRowEditable(r: Record<string, unknown>) {
  return !offerRowHasCrmStatus(r);
}

export function offerRowProjectId(r: Record<string, unknown>) {
  return pickCol(r, "prjc", "cccproject") ?? "";
}

export function offerRowProjectName(r: Record<string, unknown>) {
  return pickCol(r, "prjc_name", "prjc_prjc_name", "PRJC_NAME");
}

export function offerRowVatAmnt(r: Record<string, unknown>) {
  const v = numCol(r, "vatAmnt", "VATAMNT");
  return v === undefined ? undefined : v;
}

export function offerRowClosed(r: Record<string, unknown>) {
  return pickCol(r, "cccclosed");
}