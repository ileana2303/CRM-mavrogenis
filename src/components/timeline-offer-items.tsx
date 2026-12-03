"use client";

import { useEffect, useState } from "react";
import { el } from "@/lib/i18n/el";
import { fmtEur, fmtNum } from "@/lib/format";
import type { TimelineSearchHit, TimelineSearchLineItem } from "@/server/domain/types";

type DetailResult = { row: TimelineSearchHit } | { error: string };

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
  const [items, setItems] = useState<TimelineSearchLineItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (items !== null) return;
    let cancelled = false;
    setBusy(true);
    setError(null);
    (async () => {
      try {
        const res = await fetch(`/api/timeline/search?unit=emporiko&findoc=${encodeURIComponent(findoc)}`, { cache: "no-store" });
        const json = (await res.json()) as DetailResult & { error?: string };
        if (cancelled) return;
        if (!res.ok || !("row" in json)) {
          setError(("error" in json ? json.error : undefined) ?? `HTTP ${res.status}`);
          setItems([]);
        } else {
          setItems(json.row.items ?? []);
        }
      } catch (e) {
        if (!cancelled) {
          setError(String(e));
          setItems([]);
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, findoc, items]);

  if (!open) return null;

  if (busy) {
    return (
      <p className="mt-2 text-xs text-[var(--muted)]" aria-busy>
        {el.app.loading}
      </p>
    );
  }

  if (error) {
    return (
      <p role="alert" className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
        <span className="font-semibold">{el.timeline.itemsLoadError}</span>
        <span className="mt-0.5 block break-words">{error}</span>
      </p>
    );
  }

  if (!items?.length) {
    return <p className="mt-2 text-xs text-[var(--muted)]">{el.timeline.empty}</p>;
  }

  const ts = el.timelineSearch;
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{ts.items}</p>
      <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-slate-50/50">
        <table className="table text-xs">
          <thead>
            <tr>
              <th>{ts.itemCode}</th>
              <th>{ts.itemName}</th>
              <th className="text-right">{ts.qty}</th>
              <th className="text-right">{ts.price}</th>
              <th className="text-right">{ts.lineval}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.linenum}>
                <td className="font-mono">{it.itemCode}</td>
                <td className="min-w-[8rem]">{it.itemName}</td>
                <td className="text-right tabular-nums">{fmtNum(it.qty)}</td>
                <td className="text-right tabular-nums">{fmtEur(it.price, true)}</td>
                <td className="text-right tabular-nums">{fmtEur(it.lineval, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}