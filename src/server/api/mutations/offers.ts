import { z } from "zod";
import { jsonOk, jsonErr } from "@/server/api/handler";
import { apiAttempt } from "@/server/api/attempt";
import { el } from "@/lib/i18n/el";
import type { Session } from "@/server/auth/jwt";
import { calculateOfferForProject } from "@/server/services/project-service";
import { assertEditableOfferRow, deleteEditableOffer, updateEditableOffer } from "@/server/services/offer-service";

const offerLinesSchema = z.array(
  z.object({
    mtrl: z.string().min(1),
    qty: z.number().positive(),
    price: z.number().nonnegative().nullable(),
    discountPct: z.number().min(0).max(100).nullable(),
    discountValue: z.number().nonnegative().nullable(),
    lineValue: z.number().nonnegative().nullable(),
  }),
);

export async function calculateOfferDraft(session: Session, body: Record<string, unknown>) {
  const parsed = offerLinesSchema.safeParse(body.lines);
  if (!parsed.success) return jsonErr("Ελέγξτε τις γραμμές: ποσότητα > 0, τιμή ≥ 0, έκπτωση 0–100%, αξία ≥ 0.");
  if (parsed.data.length === 0) return jsonOk({ lines: [], net: 0, vat: 0, total: 0 });
  const doctorId = String(body.doctorId ?? "");
  const findoc = String(body.findoc ?? "");
  const headerTemplateFindoc = String(body.headerTemplateFindoc ?? "").trim();
  if (findoc && /^\d+$/.test(findoc)) {
    try {
      await assertEditableOfferRow(findoc, doctorId);
    } catch (e) {
      return jsonErr(e instanceof Error ? e.message : String(e));
    }
  }
  try {
    return jsonOk(
      await calculateOfferForProject(
        { doctorId, projectId: String(body.projectId ?? ""), comments: "", lines: parsed.data },
        session,
        findoc && /^\d+$/.test(findoc) ? findoc : undefined,
        headerTemplateFindoc && /^\d+$/.test(headerTemplateFindoc) ? headerTemplateFindoc : undefined,
      ),
    );
  } catch (e) {
    return jsonErr(e instanceof Error ? e.message : String(e));
  }
}

export async function updateOfferAction(session: Session, findoc: string, doctorId: string, body: Record<string, unknown>) {
  if (!/^\d+$/.test(findoc)) return jsonErr("Μη έγκυρο FINDOC.");
  const parsed = offerLinesSchema.safeParse(body.lines);
  if (!parsed.success) return jsonErr("Ελέγξτε τις γραμμές: είδος, ποσότητα > 0, τιμή ≥ 0, έκπτωση 0–100%, αξία ≥ 0.");
  if (parsed.data.length === 0) return jsonErr("Προσθέστε τουλάχιστον ένα είδος.");
  const failed = await apiAttempt("update offer", () =>
    updateEditableOffer(
      findoc,
      { doctorId, projectId: String(body.projectId ?? ""), comments: String(body.comments ?? ""), lines: parsed.data },
      session,
    ),
  );
  if (failed) return failed;
  return jsonOk(undefined, { redirect: `/customers/${doctorId}/offers?saved=offer`, message: el.offers.saved });
}

export async function deleteOfferAction(doctorId: string, findoc: string) {
  if (!/^\d+$/.test(findoc)) return jsonErr("Μη έγκυρο FINDOC.");
  const failed = await apiAttempt("delete offer", () => deleteEditableOffer(findoc, doctorId));
  if (failed) return failed;
  return jsonOk(undefined, { redirect: `/customers/${doctorId}/offers?deleted=offer`, message: el.offers.deleted });
}