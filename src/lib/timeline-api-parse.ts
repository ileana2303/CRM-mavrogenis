import { fromS1 } from "@/server/services/from-s1";
import type { S1TimelineRow } from "@/server/data/softone/mappers";
import type { TimelineEntry } from "@/server/domain/types";

/** How GET timeline APIs map raw `data[]` rows (see customer / project / action getTimeline). */
export type TimelineApiKind = "customer" | "project" | "action";

export function timelineEntriesFromApiPayload(payload: unknown, kind: TimelineApiKind): TimelineEntry[] {
  if (payload && typeof payload === "object" && "entries" in payload && Array.isArray((payload as { entries: unknown }).entries)) {
    return (payload as { entries: TimelineEntry[] }).entries;
  }
  const data =
    payload && typeof payload === "object" && "data" in payload && Array.isArray((payload as { data: unknown }).data)
      ? ((payload as { data: unknown[] }).data as Record<string, unknown>[])
      : [];
  if (kind === "action") {
    return data.map((r) => fromS1.timelineEntry(r as unknown as S1TimelineRow));
  }
  const amount = kind === "project" ? "NET" : "TOTAL";
  return data.map((r) => fromS1.timelineDoc(r as unknown as S1TimelineRow, amount));
}