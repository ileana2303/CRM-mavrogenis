import { offerFindoc } from "@/lib/offer-findoc";
import type { TimelineEntry, TimelineSearchHit } from "../domain/types";
import { timelineSearchDocument } from "./timeline-search-service";

const MAX_AUTO_DOCS = 5;
const MAX_ITEMS_PER_DOC = 30;

export type AssistantEmporikoDoc = {
  findoc: string;
  code: string;
  at: string;
  docTotal?: number;
  project?: string;
  salesman?: string;
  remarks?: string;
  comments?: string;
  items: Array<{ code: string; name: string; qty: number; price: number; lineval: number }>;
};

function serialize(hit: TimelineSearchHit): AssistantEmporikoDoc {
  return {
    findoc: hit.findoc ?? hit.id,
    code: hit.code,
    at: hit.at,
    docTotal: hit.docTotal,
    project: hit.prjcName ?? hit.prjcCode,
    salesman: hit.salesmanName ?? hit.salesman,
    remarks: hit.remarks,
    comments: hit.comments,
    items: (hit.items ?? []).slice(0, MAX_ITEMS_PER_DOC).map((i) => ({
      code: i.itemCode,
      name: i.itemName,
      qty: i.qty,
      price: i.price,
      lineval: i.lineval,
    })),
  };
}

export function findocsFromTimeline(entries: TimelineEntry[]): string[] {
  const out: string[] = [];
  for (const e of entries) {
    if (e.kind !== "OFFER") continue;
    const f = offerFindoc(e.findoc, e.id);
    if (f) out.push(f);
  }
  return out;
}

/** FINDOC ids the user typed (e.g. «findoc 36294»). */
export function findocsFromUserText(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\bfindoc\b[:\s#=]*(\d{4,})\b/gi)) out.push(m[1]);
  return out;
}

export function findocsFromUserMessages(messages: { role: string; content: string }[]): string[] {
  return [
    ...new Set(messages.filter((m) => m.role === "user").flatMap((m) => findocsFromUserText(m.content))),
  ];
}

/** Same data as GET /api/timeline/search?unit=emporiko&findoc=… (Χρονολόγιο «Ανάλυση ειδών»). */
export async function loadEmporikoDocuments(findocs: string[]): Promise<AssistantEmporikoDoc[]> {
  const ids = [...new Set(findocs.filter((f) => /^\d+$/.test(f)))].slice(0, MAX_AUTO_DOCS);
  if (!ids.length) return [];

  const rows = await Promise.all(
    ids.map(async (findoc) => {
      try {
        return await timelineSearchDocument(findoc);
      } catch (e) {
        console.warn("[assistant] emporiko findoc failed", findoc, e);
        return null;
      }
    }),
  );

  return rows.filter((r): r is TimelineSearchHit => Boolean(r)).map(serialize);
}

export async function emporikoForAssistant(
  timeline: TimelineEntry[],
  extraFindocs: string[] = [],
): Promise<AssistantEmporikoDoc[]> {
  const fromTimeline = findocsFromTimeline(timeline).slice(0, MAX_AUTO_DOCS);
  const merged = [...new Set([...extraFindocs, ...fromTimeline])].slice(0, MAX_AUTO_DOCS);
  return loadEmporikoDocuments(merged);
}