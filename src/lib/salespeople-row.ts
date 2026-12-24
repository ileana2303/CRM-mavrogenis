import { pickCol } from "@/lib/s1-pick";
import type { Salesperson } from "@/server/domain/types";

export function salespeopleFromBootstrap(raw: { prsns?: Record<string, unknown>[] }) {
  return (raw.prsns ?? [])
    .filter((r) => pickCol(r, "prsn"))
    .map((r) => {
      const id = String(pickCol(r, "prsn"));
      return {
        id,
        code: pickCol(r, "code") ?? "",
        name: [pickCol(r, "name"), pickCol(r, "name2")].filter(Boolean).join(" ") || `#${id}`,
      } satisfies Salesperson;
    })
    .sort((a, b) => a.name.localeCompare(b.name, "el"));
}