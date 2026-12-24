import { pickCol } from "@/lib/s1-pick";

export function projectRowId(r: Record<string, unknown>) {
  return pickCol(r, "prjc") ?? "";
}

export function projectRowCode(r: Record<string, unknown>) {
  return pickCol(r, "code") ?? "";
}

export function projectRowTitle(r: Record<string, unknown>) {
  return pickCol(r, "name") ?? "";
}

export function projectRowActive(r: Record<string, unknown>) {
  const v = pickCol(r, "isActive");
  return v === undefined ? true : v !== "0";
}

export function projectRowCreatedAt(r: Record<string, unknown>) {
  return pickCol(r, "insDate") ?? "";
}

export function projectRowUpdatedAt(r: Record<string, unknown>) {
  return pickCol(r, "updDate", "insDate") ?? "";
}

/** Bootstrap id → name resolved client-side only when name fields exist on the row. */
export function projectRowStateName(r: Record<string, unknown>) {
  return pickCol(r, "prjStateName", "prjstatename");
}

export function projectRowCategoryName(r: Record<string, unknown>) {
  return pickCol(r, "prjCategoryName", "prjcategoryname", "prjCategory", "prjcategory");
}

export function projectRowStateId(r: Record<string, unknown>) {
  return pickCol(r, "prjState", "prjstate");
}