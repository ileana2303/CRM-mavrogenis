import type { ListSort } from "@/server/domain/types";

/** ?sort=<field>&dir=asc|desc → a sort for SoftOne; an unknown field → none (SoftOne's / the list's default order). */
export function parseSort<F extends string>(fields: readonly F[], field?: string, dir?: string): ListSort<F> | undefined {
  if (!field || !(fields as readonly string[]).includes(field)) return undefined;
  return { field: field as F, dir: dir === "desc" ? "desc" : "asc" };
}

/** The value SoftOne receives in `sort` */
export const sortParam = (s: ListSort) => `${s.field} ${s.dir}`;
