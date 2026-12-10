import type { MachineRef, ProjectMark } from "../../domain/types";
/**
 * PRJC.CCCMTRMARKS → the brands offered in the project. SoftOne sends CCCMTRMARK ids comma-separated ("3,7,12");
 * names come from the bootstrap catalog (machine.marks, the equipment «Εταιρεία» list). An id the catalog lacks
 * shows as "#id" rather than disappearing.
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
