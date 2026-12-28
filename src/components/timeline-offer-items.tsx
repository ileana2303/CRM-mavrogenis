"use client";

import { useEffect, useState } from "react";
import { el } from "@/lib/i18n/el";
import { appToast } from "@/lib/toast";
import { EmporikoLineItemsTable, useEmporikoDetail } from "@/components/emporiko-detail-panel";

export function OfferItemsToggle({ findoc }: { findoc: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2 border-t border-[var(--line)] pt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="text-xs font-medium text-brand-700 hover:text-brand-900"
      >
        {open ? el.timeline.hideItems : el.timeline.showItems}
      </button>
      <TimelineOfferItems findoc={findoc} open={open} />
    </div>
  );
}

export function TimelineOfferItems({ findoc, open }: { findoc: string; open: boolean }) {
  const { row, error, busy } = useEmporikoDetail(findoc, open);
  const items = row?.items ?? null;

  useEffect(() => {
    if (error) appToast.error(`${el.timeline.itemsLoadError}: ${error}`);
  }, [error]);

  if (!open) return null;

  if (busy) {
    return (
      <p className="mt-2 text-xs text-[var(--muted)]" aria-busy>
        {el.app.loading}
      </p>
    );
  }

  if (error) {
    return <p className="mt-2 text-xs text-[var(--muted)]">{el.timeline.itemsLoadError}</p>;
  }

  if (!items?.length) {
    return <p className="mt-2 text-xs text-[var(--muted)]">{el.timeline.empty}</p>;
  }

  const ts = el.timelineSearch;
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{ts.items}</p>
      <EmporikoLineItemsTable items={items} />
    </div>
  );
}