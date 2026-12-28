"use client";

import { useState } from "react";
import { Icon } from "./icons";
import { el } from "@/lib/i18n/el";
import { appToast } from "@/lib/toast";
import {
  fetchOfferClipboard,
  mergeOfferDraftDisplayFields,
  saveOfferDraft,
  type OfferClipboard,
} from "@/lib/offer-clipboard";

export function CopyOfferDraftButton({
  doctorId,
  findoc,
  doctorDisplayName,
  fallback,
  listHint,
  variant = "default",
  className,
}: {
  doctorId: string;
  findoc: string;
  /** The «Ιατρός» shown in CRM when copying (selected customer). */
  doctorDisplayName: string;
  /** Used when getData is unavailable (e.g. timeline row already loaded). */
  fallback?: () => OfferClipboard | null;
  /** From offers list row when getData has no PRJC name / totals. */
  listHint?: { projectName?: string; total?: number };
  variant?: "default" | "icon";
  className?: string;
}) {
  const [busy, setBusy] = useState(false);

  const onCopy = async () => {
    setBusy(true);
    try {
      let clip = await fetchOfferClipboard(doctorId, findoc);
      if (!clip && fallback) clip = fallback();
      if (!clip) {
        appToast.error(el.offers.copyDraftEmpty);
        return;
      }
      clip = mergeOfferDraftDisplayFields(clip, {
        ...listHint,
        doctorName: doctorDisplayName,
      });
      saveOfferDraft(clip);
      const label = clip.sourceLabel ? el.offers.copyDraftDoneNamed.replace("{code}", clip.sourceLabel) : el.offers.copyDraftDone;
      appToast.success(label);
    } catch (e) {
      appToast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const label = busy ? el.offers.copyDraftBusy : el.offers.copyDraft;

  if (variant === "icon") {
    return (
      <button
        type="button"
        title={label}
        aria-label={el.offers.copyDraft}
        className={
          className ??
          "grid size-9 shrink-0 place-items-center rounded-lg border border-brand-200 bg-white text-brand-700 shadow-sm transition-colors hover:border-brand-400 hover:bg-brand-50 disabled:opacity-50"
        }
        onClick={(e) => {
          e.stopPropagation();
          void onCopy();
        }}
        disabled={busy}
        aria-busy={busy}
      >
        {busy ? (
          <span className="size-4 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" aria-hidden />
        ) : (
          <Icon.clipboard size={18} className="shrink-0" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`inline-flex items-center gap-2 ${className ?? "btn-ghost text-sm"}`}
      onClick={() => void onCopy()}
      disabled={busy}
      aria-busy={busy}
    >
      <Icon.clipboard size={16} className="shrink-0" />
      {label}
    </button>
  );
}