import { categoryLabel } from "@/lib/equipment-summary";
import type { MachineCatalog, MachineRef } from "@/server/domain/types";

/** Values not found in SoftOne lists use "~name" in pickers. */
export const MACHINE_LEGACY_PREFIX = "~";

export const normCatalogName = (s: string) => s.trim().toLocaleLowerCase("el");

export function byCatalogName(list: MachineRef[], name: string) {
  return name ? list.find((x) => normCatalogName(x.name) === normCatalogName(name)) : undefined;
}

/** Fuzzy match: exact, then contains either way. */
export function fuzzyCatalogName(list: MachineRef[], name: string): MachineRef | undefined {
  const exact = byCatalogName(list, name);
  if (exact) return exact;
  const n = normCatalogName(name);
  if (!n) return undefined;
  const contains = list.filter((x) => {
    const xn = normCatalogName(x.name);
    return xn.includes(n) || n.includes(xn);
  });
  if (contains.length === 1) return contains[0];
  return contains.find((x) => normCatalogName(x.name).startsWith(n) || n.startsWith(normCatalogName(x.name)));
}

export type EquipmentLike = {
  category: string;
  manufacturer: string;
  model: string;
  categoryId?: string;
  markId?: string;
  modelId?: string;
};

/** Attach SoftOne ids to rows that only carry names. */
export function resolveEquipmentIds<T extends EquipmentLike>(r: T, c: MachineCatalog): T {
  const categoryName = r.category ? categoryLabel(r.category) : r.category;
  const catRef = byCatalogName(c.categories, categoryName) ?? fuzzyCatalogName(c.categories, categoryName);
  const markRef = byCatalogName(c.marks, r.manufacturer) ?? fuzzyCatalogName(c.marks, r.manufacturer);
  const modelRef = byCatalogName(c.models, r.model) ?? fuzzyCatalogName(c.models, r.model);
  return {
    ...r,
    category: catRef?.name ?? r.category,
    manufacturer: markRef?.name ?? r.manufacturer,
    model: modelRef?.name ?? r.model,
    categoryId: r.categoryId ?? catRef?.id,
    markId: r.markId ?? markRef?.id,
    modelId: r.modelId ?? modelRef?.id,
  };
}