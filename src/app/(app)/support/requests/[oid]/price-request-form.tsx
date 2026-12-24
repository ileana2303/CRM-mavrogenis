"use client";

import type { ReactNode } from "react";
import { MutationForm } from "@/components/mutation-form";
import { usePriceSupportOfferMutation } from "@/hooks/mutations/projects";
import type { OfferLine } from "@/server/domain/types";

const num = (v: string) => {
  const n = parseFloat(v.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

export function PriceRequestForm({ offerId, lines, children }: { offerId: string; lines: OfferLine[]; children: ReactNode }) {
  const mutation = usePriceSupportOfferMutation(offerId);
  return (
    <MutationForm
      mutation={mutation}
      buildBody={(fd) => ({
        lines: lines.map((l) => ({
          lineNo: l.lineNo,
          discountPct: num(String(fd.get(`discount_${l.lineNo}`) ?? "")),
          specialDiscountPct: num(String(fd.get(`special_${l.lineNo}`) ?? "")),
        })),
        supportNotes: String(fd.get("supportNotes") ?? "").trim(),
      })}
      className="flex flex-col gap-4"
    >
      {children}
    </MutationForm>
  );
}