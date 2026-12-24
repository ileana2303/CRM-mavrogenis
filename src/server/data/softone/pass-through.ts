import type { S1Envelope } from "./client";
import type { S1RawList, S1RawPayload } from "../provider";

function copyRow(row: unknown): unknown {
  return row !== null && typeof row === "object" ? { ...(row as Record<string, unknown>) } : row;
}

/** Full JS answer with extra top-level keys (e.g. getPendings `projects`) — shallow-copy arrays of objects. */
export function passJsResponse<T extends Record<string, unknown>>(res: T): T {
  const out = { ...res };
  for (const [key, value] of Object.entries(res)) {
    if (Array.isArray(value)) {
      (out as Record<string, unknown>)[key] = value.map(copyRow);
    } else if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      (out as Record<string, unknown>)[key] = { ...(value as Record<string, unknown>) };
    }
  }
  return out;
}

/** Return the SoftOne JS envelope unchanged; shallow-copy rows so no fields are dropped. */
export function passEnvelope<T>(res: S1Envelope<T>): S1RawList {
  if (!res.data) return { ...res, data: [] };
  if (Array.isArray(res.data)) {
    return {
      ...res,
      data: res.data.map(copyRow) as S1RawList["data"],
    };
  }
  return { ...res, data: [copyRow(res.data)] as S1RawList["data"] };
}

/** getData-style payloads (object keyed by entity name) without mapping. */
export function passPayload<T>(res: S1Envelope<T>): S1RawPayload {
  if (res.data === undefined) return { ...res };
  if (Array.isArray(res.data)) return passEnvelope(res);
  return { ...res, data: typeof res.data === "object" && res.data ? { ...(res.data as Record<string, unknown>) } : res.data };
}