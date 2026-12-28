"use client";

import { useEffect, useState, type ReactNode } from "react";
import { el } from "@/lib/i18n/el";
import { fmtDateTime, fmtEur, fmtNum } from "@/lib/format";
import type {
  TimelineSearchHit,
  TimelineSearchLineItem,
} from "@/server/domain/types";
import { apiGet } from "@/lib/api/http";
import { Empty } from "./ui";

type DetailResult = { row: TimelineSearchHit } | { error: string };

/** Load emporiko document detail (same as GET /api/timeline/search?unit=emporiko&findoc=…). */
export function useEmporikoDetail(findoc: string, enabled: boolean) {
  const [row, setRow] = useState<TimelineSearchHit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!enabled || !findoc) return;
    let cancelled = false;
    setBusy(true);
    setError(null);
    void apiGet<DetailResult & { error?: string }>(
      `/api/timeline/search?unit=emporiko&findoc=${encodeURIComponent(findoc)}`,
    )
      .then((json) => {
        if (cancelled) return;
        if (!("row" in json)) {
          setError(("error" in json ? json.error : undefined) ?? "HTTP error");
          setRow(null);
        } else {
          setRow(json.row);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
          setRow(null);
        }
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [findoc, enabled]);

  return { row, error, busy };
}

export function EmporikoLineItemsTable({
  items,
}: {
  items: TimelineSearchLineItem[];
}) {
  const ts = el.timelineSearch;
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
      <table className="table text-sm">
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
              <td className="font-mono text-xs">{it.itemCode}</td>
              <td className="min-w-[12rem]">{it.itemName}</td>
              <td className="text-right tabular-nums">{fmtNum(it.qty)}</td>
              <td className="text-right tabular-nums">
                {fmtEur(it.price, true)}
              </td>
              <td className="text-right tabular-nums">
                {fmtEur(it.lineval, true)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Header + comments + line items for one SALDOC findoc. */
export function EmporikoDetailPanel({ findoc }: { findoc: string }) {
  const { row, error, busy } = useEmporikoDetail(findoc, true);
  const ts = el.timelineSearch;

  if (busy) {
    return (
      <p className="text-sm text-[var(--muted)] py-4" aria-busy>
        {el.app.loading}
      </p>
    );
  }

  if (error) {
    return <p className="text-sm text-red-700 py-2">{ts.detailError}</p>;
  }

  if (!row) return null;

  const meta: { key: string; node: ReactNode }[] = [
    { key: "at", node: <span className="tabular-nums">{fmtDateTime(row.at)}</span> },
  ];
  if (row.salesmanName) {
    meta.push({
      key: "salesman",
      node: (
        <span>
          {ts.salesman}: <span className="font-medium text-brand-900">{row.salesmanName}</span>
        </span>
      ),
    });
  }
  if (row.docTotal !== undefined) {
    meta.push({
      key: "total",
      node: (
        <span className="font-semibold tabular-nums text-brand-800">
          {ts.total}: {fmtEur(row.docTotal, true)}
        </span>
      ),
    });
  }

  return (
    <div className="flex flex-col gap-2 text-sm">
      <header className="flex flex-col gap-1.5 border-b border-[var(--line)] pb-2.5">
        <p className="font-semibold leading-snug text-brand-900">
          {[row.category ?? row.typeName, row.code].filter(Boolean).join(" · ") || row.code}
          {row.seriesName ? <span className="font-medium text-[var(--muted)]"> · {row.seriesName}</span> : null}
        </p>
        {row.prjcName && (
          <p className="text-[var(--muted)]">
            {ts.project}: {row.prjcName}
            {row.prjcCode && ` (${row.prjcCode})`}
          </p>
        )}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[var(--muted)]">
          {meta.map((m, i) => (
            <span key={m.key} className="inline-flex items-center gap-2">
              {i > 0 ? <span aria-hidden className="text-[var(--line)]">·</span> : null}
              {m.node}
            </span>
          ))}
        </p>
      </header>
      {row.remarks && (
        <p className="whitespace-pre-line break-words text-[var(--muted)]">
          {row.remarks}
        </p>
      )}
      {row.comments && (
        <p className="whitespace-pre-line break-words">{row.comments}</p>
      )}
      {(row.items?.length ?? 0) > 0 ? (
        <>
          <p className="font-semibold uppercase text-xs tracking-wide text-[var(--muted)]">
            {ts.items}
          </p>
          <EmporikoLineItemsTable items={row.items!} />
        </>
      ) : (
        <Empty>{el.timeline.empty}</Empty>
      )}
    </div>
  );
}
