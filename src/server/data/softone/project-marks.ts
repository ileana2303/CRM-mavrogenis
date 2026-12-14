import type { MachineRef, ProjectMark } from "../../domain/types";
/**
 * PRJC.CCCMTRMARKS → the companies offered in the project. SoftOne sends MTRCOMPANY ids comma-separated ("3,7,12");
 * names come from bootstrap prjc.companies (his switch from CCCMTRMARK, 2026-12-14 – equipment keeps machine.marks).
 * An id the list lacks shows as "#id" rather than disappearing.
 */
export function marksFromIds(
  value: unknown,
  catalog: MachineRef[],
): ProjectMark[] {
  const ids = [
    ...new Set(
      String(value ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  return ids.map((id) => ({
    id,
    name: catalog.find((m) => m.id === id)?.name ?? `#${id}`,
  }));
}
