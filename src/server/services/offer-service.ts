import { athensToday } from "@/lib/athens";
import { offerRowEditable } from "@/lib/offer-list-row";
import { pickCol } from "@/lib/s1-pick";
import { db } from "../data";
import type { S1RawList } from "../data/provider";
import type { Session } from "../auth/jwt";
import type { NewS1Offer, Offer, OfferClosed, OfferSort } from "../domain/types";
import { fromS1 } from "./from-s1";
import { offerPrice, sum } from "./pricing";

const now = () => new Date().toISOString();

export function offersFromEnvelope(res: S1RawList): Offer[] {
  return (res.data ?? []).map((row) => fromS1.offer(row));
}

/** Full `api.crm.offers/list` envelope for REST + React Query (unmapped rows). */
export function listOffersForDoctor(doctorId: string, sort?: OfferSort) {
  return db().offers.listByDoctor(doctorId, sort);
}

/** Mapped offer for mutations and server pages that need domain fields. */
export async function getOffer(id: string): Promise<Offer | null> {
  const res = await db().offers.findById(id);
  const row = res.data?.[0];
  return row ? fromS1.offer(row) : null;
}

export function getOfferEnvelope(id: string) {
  return db().offers.findById(id);
}

export async function listOfferRequests() {
  const offers = offersFromEnvelope(await db().offers.listAll());
  const pending = offers.filter((o) => o.status === "REQUESTED").sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));
  const answered = offers
    .filter((o) => o.status !== "REQUESTED" && o.answeredAt)
    .sort((a, b) => (b.answeredAt ?? "").localeCompare(a.answeredAt ?? ""))
    .slice(0, 30);
  return { pending, answered };
}

export interface PriceLineInput {
  lineNo: number;
  discountPct: number;
  specialDiscountPct: number;
}

/** Support prices the request and returns it to the salesperson. */
export async function priceOffer(offer: Offer, lines: PriceLineInput[], supportNotes: string, user: Session) {
  const newLines = offer.lines.map((l) => {
    const p = lines.find((x) => x.lineNo === l.lineNo);
    if (!p) return l;
    const discountPct = Number(p.discountPct) || 0;
    const specialDiscountPct = Number(p.specialDiscountPct) || 0;
    return { ...l, discountPct, specialDiscountPct, offerPrice: offerPrice(l.floorPrice, l.qty, discountPct, specialDiscountPct) };
  });
  const total = sum(newLines.map((l) => l.offerPrice));
  const updated = await db().offers.update(offer.id, {
    lines: newLines,
    total,
    status: "PRICED",
    supportNotes,
    answeredBy: user.userId,
    answeredAt: now(),
  });
  const project = await db().projects.findById(offer.projectId);
  if (project) {
    const projLines = project.lines.map((l) => {
      const n = newLines.find((x) => x.lineNo === l.lineNo);
      return n ? { ...l, discountPct: n.discountPct, specialDiscountPct: n.specialDiscountPct, offerPrice: n.offerPrice } : l;
    });
    await db().projects.update(project.id, { lines: projLines, value: total, lastOfferDate: updated.date });
    await db().projects.addEvent({
      projectId: project.id,
      date: now(),
      type: "COMMENT",
      title: "Τιμολόγηση από υποστήριξη",
      description: `${offer.number}/V${offer.version}: ${total.toLocaleString("el-GR")} €${supportNotes ? " – " + supportNotes : ""}`,
      userId: user.userId,
    });
  }
  return updated;
}

/** Salesperson acknowledges the priced offer and marks it as sent to the doctor. */
export async function markOfferSent(offer: Offer, user: Session) {
  const updated = await db().offers.update(offer.id, {
    status: "SENT",
    acknowledgedAt: now(),
    date: athensToday(),
  });
  await db().projects.update(offer.projectId, { lastOfferDate: updated.date, stage: "OFFER" });
  await db().projects.addEvent({
    projectId: offer.projectId,
    date: now(),
    type: "OFFER_SENT",
    title: "Αποστολή προσφοράς",
    description: `Προσφορά ${updated.total.toLocaleString("el-GR")} € (${offer.number}/V${offer.version})`,
    userId: user.userId,
  });
  return updated;
}

export function setOfferClosed(offerId: string, closed: OfferClosed) {
  return db().offers.update(offerId, { closed });
}

export async function getOfferRowForDoctor(findoc: string, doctorId: string) {
  const res = await db().offers.findById(findoc);
  const row = res.data?.[0] as Record<string, unknown> | undefined;
  if (!row) return null;
  if (String(pickCol(row, "trdr") ?? row.trdr ?? "") !== doctorId) return null;
  return row;
}

export async function assertEditableOfferRow(findoc: string, doctorId: string) {
  const row = await getOfferRowForDoctor(findoc, doctorId);
  if (!row) throw new Error("Η προσφορά δεν βρέθηκε.");
  if (!offerRowEditable(row)) throw new Error("Η προσφορά έχει κατάσταση CRM και δεν μπορεί να τροποποιηθεί.");
  return row;
}

export async function updateEditableOffer(findoc: string, input: NewS1Offer, user: Session) {
  if (!user.s1Prsn) throw new Error("Η σύνδεση δεν έχει PRSN πωλητή· αποσυνδεθείτε και συνδεθείτε ξανά.");
  if (input.lines.length === 0) throw new Error("Προσθέστε τουλάχιστον ένα είδος.");
  await assertEditableOfferRow(findoc, input.doctorId);
  return db().offers.updateForProject(findoc, input, user.s1Prsn);
}

export async function deleteEditableOffer(findoc: string, doctorId: string) {
  await assertEditableOfferRow(findoc, doctorId);
  await db().offers.remove(findoc);
}
