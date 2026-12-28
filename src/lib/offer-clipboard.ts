import type { TimelineSearchHit } from "@/server/domain/types";
import { apiGet } from "@/lib/api/http";
import { numCol, pickCol } from "@/lib/s1-pick";

/** @deprecated migrated to {@link OFFER_DRAFTS_STORAGE_KEY} */
export const OFFER_CLIPBOARD_STORAGE_KEY = "de-crm.offer-clipboard";
export const OFFER_DRAFTS_STORAGE_KEY = "de-crm.offer-drafts";
export const OFFER_DRAFTS_CHANGED_EVENT = "de-crm.offer-drafts-changed";

const MAX_DRAFTS_TOTAL = 30;
const DRAFT_LINE_PREVIEW = 3;

export type OfferClipboardDrive = "discount" | "discountValue" | "value";

export type OfferClipboardLine = {
  mtrl: string;
  code: string;
  name: string;
  qty: number;
  /** set = salesperson unit price on the source offer; null = SoftOne-priced line */
  price: number | null;
  discountPct: number | null;
  discountValue: number | null;
  lineValue: number | null;
  by: OfferClipboardDrive;
  /** Net line value from source SALDOC (for calculate on new offers without findoc). */
  sourceLineval?: number;
};

export type OfferClipboard = {
  v: 1;
  doctorId: string;
  sourceFindoc?: string;
  sourceLabel?: string;
  /** CRM «Ιατρός» label at copy time (`doctorFullName` of the open customer), not SoftOne TRDR name. */
  sourceDoctorName?: string;
  sourceProjectName?: string;
  /** Document total (incl. VAT when SoftOne sends sumAmnt). */
  sourceTotal?: number;
  copiedAt: string;
  comments: string;
  lines: OfferClipboardLine[];
};

export type SavedOfferDraft = OfferClipboard & { id: string };

type OfferDraftStore = { v: 1; items: SavedOfferDraft[] };

type S1OfferLineRow = {
  mtrl?: number | string;
  mtrl_item_code?: string;
  mtrl_item_name?: string;
  qty1?: number | string;
  price?: number | string;
  disc1prc?: number | string;
  lineval?: number | string;
};

type S1OfferRow = Record<string, unknown> & {
  findoc?: number | string;
  fincode?: string;
  trdr?: number | string;
  comments?: string;
  itelines?: S1OfferLineRow[];
};

function documentTotalFromRow(r: Record<string, unknown>): number | undefined {
  const sum = numCol(r, "sumAmnt", "SUMAMNT");
  if (sum !== undefined && sum > 0) return sum;
  const net = numCol(r, "netAmnt", "NETAMNT") ?? 0;
  const vat = numCol(r, "vatAmnt", "VATAMNT") ?? 0;
  if (net > 0 && vat > 0) return net + vat;
  if (net > 0) return net;
  return undefined;
}

const num = (v: unknown, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};

function newDraftId() {
  return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `d-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function parseDraft(o: unknown): SavedOfferDraft | null {
  if (!o || typeof o !== "object") return null;
  const x = o as SavedOfferDraft;
  if (x.v !== 1 || typeof x.id !== "string" || typeof x.doctorId !== "string" || !Array.isArray(x.lines) || x.lines.length === 0) {
    return null;
  }
  return {
    ...x,
    doctorId: String(x.doctorId),
    sourceFindoc:
      x.sourceFindoc != null && String(x.sourceFindoc).trim() !== "" ? String(x.sourceFindoc).trim() : undefined,
  };
}

/** One paste-list entry per SALDOC (findoc) and customer. */
function draftDedupeKey(d: Pick<SavedOfferDraft, "doctorId" | "sourceFindoc">): string | null {
  const findoc = d.sourceFindoc?.trim();
  if (!findoc) return null;
  return `${d.doctorId}:${findoc}`;
}

/** Keep the newest copy when legacy data has duplicates for the same offer. */
function dedupeDraftItems(items: SavedOfferDraft[]): SavedOfferDraft[] {
  const byKey = new Map<string, SavedOfferDraft>();
  const rest: SavedOfferDraft[] = [];
  const sorted = [...items].sort((a, b) => b.copiedAt.localeCompare(a.copiedAt));
  for (const d of sorted) {
    const key = draftDedupeKey(d);
    if (!key) {
      rest.push(d);
      continue;
    }
    if (!byKey.has(key)) byKey.set(key, d);
  }
  return [...byKey.values(), ...rest].sort((a, b) => b.copiedAt.localeCompare(a.copiedAt));
}

function loadItemsFromParsed(parsed: OfferDraftStore): SavedOfferDraft[] {
  const mapped = parsed.items.map(parseDraft).filter((x): x is SavedOfferDraft => x !== null);
  return dedupeDraftItems(mapped);
}

function readStore(): OfferDraftStore {
  try {
    const raw = localStorage.getItem(OFFER_DRAFTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as OfferDraftStore;
      if (parsed?.v === 1 && Array.isArray(parsed.items)) {
        const mapped = parsed.items.map(parseDraft).filter((x): x is SavedOfferDraft => x !== null);
        const items = dedupeDraftItems(mapped);
        if (items.length !== mapped.length) writeStore({ v: 1, items });
        return { v: 1, items };
      }
    }
  } catch {
    /* ignore */
  }
  migrateLegacySingleClipboard();
  try {
    const raw = localStorage.getItem(OFFER_DRAFTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as OfferDraftStore;
      if (parsed?.v === 1 && Array.isArray(parsed.items)) {
        return { v: 1, items: loadItemsFromParsed(parsed) };
      }
    }
  } catch {
    /* ignore */
  }
  return { v: 1, items: [] };
}

function writeStore(store: OfferDraftStore) {
  try {
    localStorage.setItem(OFFER_DRAFTS_STORAGE_KEY, JSON.stringify(store));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(OFFER_DRAFTS_CHANGED_EVENT));
    }
  } catch {
    /* private mode etc. */
  }
}

/** One-time: old sessionStorage single clipboard → local multi-draft store. */
function migrateLegacySingleClipboard() {
  try {
    const raw = sessionStorage.getItem(OFFER_CLIPBOARD_STORAGE_KEY);
    if (!raw) return;
    sessionStorage.removeItem(OFFER_CLIPBOARD_STORAGE_KEY);
    const o = JSON.parse(raw) as OfferClipboard;
    if (o?.v !== 1 || typeof o.doctorId !== "string" || !Array.isArray(o.lines) || o.lines.length === 0) return;
    const saved: SavedOfferDraft = { ...o, id: newDraftId() };
    writeStore({ v: 1, items: [saved] });
  } catch {
    /* ignore */
  }
}

/** All copied-offer drafts on this device (newest first), every customer. */
export function listAllOfferDrafts(): SavedOfferDraft[] {
  return readStore().items.sort((a, b) => b.copiedAt.localeCompare(a.copiedAt));
}

/** @deprecated use {@link listAllOfferDrafts} */
export function listOfferDraftsForDoctor(_doctorId: string): SavedOfferDraft[] {
  return listAllOfferDrafts();
}

/** First lines for the paste dropdown preview. */
export function offerDraftLinePreview(
  draft: Pick<SavedOfferDraft, "lines">,
  max = DRAFT_LINE_PREVIEW,
): OfferClipboardLine[] {
  return draft.lines.slice(0, max);
}

export function getOfferDraftById(id: string): SavedOfferDraft | null {
  return readStore().items.find((d) => d.id === id) ?? null;
}

/** Backfill «Ιατρός» label on older drafts (persisted for the paste list). */
export function patchOfferDraftDoctorName(draftId: string, sourceDoctorName: string): void {
  const name = sourceDoctorName.trim();
  if (!name) return;
  const store = readStore();
  const idx = store.items.findIndex((d) => d.id === draftId);
  if (idx < 0) return;
  const cur = store.items[idx]!;
  if (cur.sourceDoctorName?.trim() === name) return;
  const items = store.items.slice();
  items[idx] = { ...cur, sourceDoctorName: name };
  writeStore({ v: 1, items });
}

function trimDraftStore(items: SavedOfferDraft[]): SavedOfferDraft[] {
  const sorted = dedupeDraftItems(items);
  return sorted.length <= MAX_DRAFTS_TOTAL ? sorted : sorted.slice(0, MAX_DRAFTS_TOTAL);
}

/** Save (or refresh) a copied offer draft for this customer; persists in localStorage until logout. */
export function saveOfferDraft(data: OfferClipboard): SavedOfferDraft {
  const normalized: OfferClipboard = {
    ...data,
    doctorId: String(data.doctorId),
    sourceDoctorName: data.sourceDoctorName?.trim() || undefined,
    sourceFindoc:
      data.sourceFindoc != null && String(data.sourceFindoc).trim() !== ""
        ? String(data.sourceFindoc).trim()
        : undefined,
    copiedAt: new Date().toISOString(),
  };
  const store = readStore();
  const key = draftDedupeKey(normalized);
  const existing = key ? store.items.find((d) => draftDedupeKey(d) === key) : undefined;
  let items = key ? store.items.filter((d) => draftDedupeKey(d) !== key) : [...store.items];
  const saved: SavedOfferDraft = {
    ...normalized,
    id: existing?.id ?? newDraftId(),
    sourceDoctorName:
      normalized.sourceDoctorName?.trim() ||
      existing?.sourceDoctorName?.trim() ||
      undefined,
  };
  items.unshift(saved);
  items = trimDraftStore(items);
  writeStore({ v: 1, items });
  return saved;
}

export function clearAllOfferDrafts() {
  try {
    localStorage.removeItem(OFFER_DRAFTS_STORAGE_KEY);
    sessionStorage.removeItem(OFFER_CLIPBOARD_STORAGE_KEY);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(OFFER_DRAFTS_CHANGED_EVENT));
    }
  } catch {
    /* ignore */
  }
}

/** @deprecated clears the whole global list — use {@link clearAllOfferDrafts} */
export function clearOfferDraftsForDoctor(_doctorId: string): void {
  clearAllOfferDrafts();
}

function lineFromS1Row(l: S1OfferLineRow): OfferClipboardLine | null {
  const mtrl = l.mtrl !== undefined && l.mtrl !== null && String(l.mtrl) !== "" ? String(l.mtrl) : "";
  if (!mtrl) return null;
  const qty = num(l.qty1, 1);
  const priceRaw = l.price !== undefined && l.price !== null && String(l.price) !== "" ? num(l.price) : null;
  const discPct = num(l.disc1prc);
  const lineval = num(l.lineval);
  let by: OfferClipboardDrive = "discount";
  let discountPct: number | null = discPct > 0 ? discPct : null;
  let lineValue: number | null = null;
  if (discPct > 0) {
    by = "discount";
  } else if (lineval > 0 && priceRaw !== null && Math.abs(lineval - qty * priceRaw) > 0.009) {
    by = "value";
    lineValue = lineval;
    discountPct = null;
  }
  return {
    mtrl,
    code: l.mtrl_item_code ?? mtrl,
    name: l.mtrl_item_name ?? l.mtrl_item_code ?? mtrl,
    qty,
    price: priceRaw,
    discountPct,
    discountValue: null,
    lineValue,
    by,
    ...(lineval > 0 ? { sourceLineval: lineval } : {}),
  };
}

export function offerClipboardFromS1Row(row: S1OfferRow, doctorId: string): OfferClipboard | null {
  const lines = (row.itelines ?? []).map(lineFromS1Row).filter((x): x is OfferClipboardLine => x !== null);
  if (lines.length === 0) return null;
  const findoc = row.findoc !== undefined ? String(row.findoc) : undefined;
  const raw = row as Record<string, unknown>;
  const projectName = pickCol(raw, "prjc_name", "prjc_prjc_name", "PRJC_NAME", "prjcName");
  const total = documentTotalFromRow(raw);
  return {
    v: 1,
    doctorId,
    sourceFindoc: findoc,
    sourceLabel: row.fincode !== undefined ? String(row.fincode) : findoc,
    ...(projectName ? { sourceProjectName: projectName } : {}),
    ...(total !== undefined ? { sourceTotal: total } : {}),
    copiedAt: new Date().toISOString(),
    comments: typeof row.comments === "string" ? row.comments : "",
    lines,
  };
}

export function offerClipboardFromTimelineHit(hit: TimelineSearchHit, doctorId: string): OfferClipboard | null {
  const items = hit.items ?? [];
  if (items.length === 0) return null;
  const lines: OfferClipboardLine[] = [];
  for (const it of items) {
    const mtrl = it.mtrl !== undefined ? String(it.mtrl) : "";
    if (!mtrl) continue;
    const qty = num(it.qty, 1);
    const price = num(it.price);
    const lineval = num(it.lineval);
    let by: OfferClipboardDrive = "discount";
    let lineValue: number | null = null;
    if (lineval > 0 && Math.abs(lineval - qty * price) > 0.009) {
      by = "value";
      lineValue = lineval;
    }
    lines.push({
      mtrl,
      code: it.itemCode || mtrl,
      name: it.itemName || it.itemCode || mtrl,
      qty,
      price: price > 0 ? price : null,
      discountPct: null,
      discountValue: null,
      lineValue,
      by,
      ...(lineval > 0 ? { sourceLineval: lineval } : {}),
    });
  }
  if (lines.length === 0) return null;
  const findoc = hit.findoc ?? hit.id;
  return {
    v: 1,
    doctorId,
    sourceFindoc: findoc,
    sourceLabel: hit.code,
    ...(hit.prjcName ? { sourceProjectName: hit.prjcName } : {}),
    ...(hit.docTotal !== undefined && hit.docTotal > 0 ? { sourceTotal: hit.docTotal } : {}),
    copiedAt: new Date().toISOString(),
    comments: hit.comments ?? hit.remarks ?? "",
    lines,
  };
}

/** Fill project / total on a draft when getData omits list-only fields. */
export function mergeOfferDraftDisplayFields(
  clip: OfferClipboard,
  hint?: { projectName?: string; total?: number; doctorName?: string },
): OfferClipboard {
  const projectName = clip.sourceProjectName?.trim() || hint?.projectName?.trim();
  const doctorName = hint?.doctorName?.trim() || clip.sourceDoctorName?.trim();
  const total =
    clip.sourceTotal !== undefined && clip.sourceTotal > 0
      ? clip.sourceTotal
      : hint?.total !== undefined && hint.total > 0
        ? hint.total
        : undefined;
  return {
    ...clip,
    ...(doctorName ? { sourceDoctorName: doctorName } : {}),
    ...(projectName ? { sourceProjectName: projectName } : {}),
    ...(total !== undefined ? { sourceTotal: total } : {}),
  };
}

/** Load SALDOC getData and build a draft clipboard for the same customer. */
export async function fetchOfferClipboard(doctorId: string, findoc: string): Promise<OfferClipboard | null> {
  const res = await apiGet<{ data?: S1OfferRow[] }>(`/api/offers/${encodeURIComponent(findoc)}`);
  const row = res.data?.[0];
  if (!row) return null;
  if (String(row.trdr ?? "") !== doctorId) return null;
  return offerClipboardFromS1Row(row, doctorId);
}

/** @deprecated use {@link saveOfferDraft} */
export async function copyOfferClipboard(data: OfferClipboard) {
  saveOfferDraft(data);
}