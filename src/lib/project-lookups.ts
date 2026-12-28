import type { MachineRef, ProjectDetail, ProjectLookups } from "@/server/domain/types";
import { prjcToDetail } from "@/server/data/softone/mappers";

type MasterRow = Record<string, unknown>;

function rowToRef(r: MasterRow): MachineRef {
  const id = String(r.id);
  const mark = r.markId ?? r.mark;
  return {
    id,
    code: String(r.code ?? id),
    name: String(r.name ?? ""),
    ...(mark !== undefined && mark !== null && mark !== "" ? { markId: String(mark) } : {}),
  };
}

/** Every bootstrap row as a ref (including inactive) — for naming ids already on a project. */
export function allCompanyRefs(rows: MasterRow[] | undefined): MachineRef[] {
  return (rows ?? []).map(rowToRef);
}

function selectableRefs(rows: MasterRow[] | undefined, keepOrder = false): MachineRef[] {
  const list = (rows ?? []).filter((r) => String(r.isActive ?? "1") !== "0").map(rowToRef);
  if (!keepOrder) list.sort((a, b) => a.name.localeCompare(b.name, "el"));
  return list;
}

/** Map `GET /api/projects/lookups` (`{ success, prjc }`) into form-ready lookups. */
export function projectLookupsFromPrjc(raw: {
  prjc?: { prjState?: MasterRow[]; prjCategory?: MasterRow[]; companies?: MasterRow[] };
}): ProjectLookups {
  return {
    states: selectableRefs(raw.prjc?.prjState, true),
    categories: selectableRefs(raw.prjc?.prjCategory, true),
    companies: selectableRefs(raw.prjc?.companies),
  };
}

export function projectDetailFromEnvelopes(
  projectEnv: { data?: Record<string, Array<Record<string, string>>> },
  lookupEnv: { prjc?: { companies?: MasterRow[] } },
): ProjectDetail | null {
  return prjcToDetail(projectEnv.data ?? {}, allCompanyRefs(lookupEnv.prjc?.companies));
}