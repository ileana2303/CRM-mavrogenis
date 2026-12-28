"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "./icons";
import { Modal } from "./modal";
import { MutationForm, MutationSubmit } from "./mutation-form";
import { CopyOfferDraftButton } from "./copy-offer-draft-button";
import { useDeleteOfferMutation } from "@/hooks/mutations/offers";
import { el } from "@/lib/i18n/el";
import { recordFromFormData } from "@/lib/api/form-data";

const iconBtn =
  "grid size-9 shrink-0 place-items-center rounded-lg border border-brand-200 bg-white text-brand-700 shadow-sm transition-colors hover:border-brand-400 hover:bg-brand-50";

export function OfferEditDeleteActions({
  doctorId,
  findoc,
  title,
  editHref,
  editable,
  doctorDisplayName,
  listHint,
}: {
  doctorId: string;
  findoc: string;
  title: string;
  editHref: string;
  editable: boolean;
  doctorDisplayName: string;
  listHint?: { projectName?: string; total?: number };
}) {
  const [open, setOpen] = useState(false);
  const deleteMutation = useDeleteOfferMutation(doctorId, findoc);

  return (
    <div className="flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
      <CopyOfferDraftButton
        doctorId={doctorId}
        findoc={findoc}
        doctorDisplayName={doctorDisplayName}
        variant="icon"
        listHint={listHint}
      />
      {editable && (
        <>
          <Link
            href={editHref}
            className={`${iconBtn} text-brand-700`}
            title={el.offers.editOffer}
            aria-label={el.offers.editOffer}
          >
            <Icon.pen size={18} />
          </Link>
          <button
            type="button"
            className={`${iconBtn} text-danger-600 hover:border-red-200 hover:bg-red-50`}
            title={el.offers.deleteOffer}
            aria-label={el.offers.deleteOffer}
            onClick={() => setOpen(true)}
          >
            <Icon.trash size={18} />
          </button>
        </>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={el.offers.deleteOfferTitle}>
        <MutationForm
          mutation={deleteMutation}
          buildBody={recordFromFormData}
          onDone={() => setOpen(false)}
          className="flex flex-col gap-4 px-5 pb-5 pt-2 text-left"
        >
          <p className="font-medium text-slate-900 line-clamp-2">{title}</p>
          <p className="text-sm text-red-800">{el.offers.deleteOfferWarn}</p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
              {el.app.cancel}
            </button>
            <MutationSubmit className="btn-danger">{el.offers.deleteOfferConfirm}</MutationSubmit>
          </div>
        </MutationForm>
      </Modal>
    </div>
  );
}