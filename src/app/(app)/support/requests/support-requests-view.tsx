"use client";

import Link from "next/link";
import { Card, Empty, PageTitle } from "@/components/ui";
import { OfferStatusBadge } from "@/components/project-badges";
import { el } from "@/lib/i18n/el";
import { fmtDateTime, fmtEur } from "@/lib/format";
import type { Offer } from "@/server/domain/types";
import { useSupportRequestsQuery } from "@/hooks/queries/offers";

type SupportRequestsData = {
  requests: { pending: Offer[]; answered: Offer[] };
  doctorNames: Record<string, string>;
  userNames: Record<string, string>;
};

export function SupportRequestsView() {
  const { data } = useSupportRequestsQuery();
  const payload = data as SupportRequestsData | undefined;
  const pending = payload?.requests.pending ?? [];
  const done = payload?.requests.answered ?? [];
  const dn = (doctorId: string) => payload?.doctorNames[doctorId] ?? "—";
  const un = (userId?: string) => (userId ? (payload?.userNames[userId] ?? "—") : "—");

  return (
    <div className="flex flex-col gap-4">
      <PageTitle>{el.supportArea.title}</PageTitle>
      <Card title={`${el.supportArea.pending} (${pending.length})`}>
        {pending.length === 0 ? (
          <Empty>{el.supportArea.empty}</Empty>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {pending.map((o) => (
              <li key={o.id}>
                <Link href={`/support/requests/${o.id}`} className="flex items-center gap-3 py-3 hover:bg-brand-50 rounded-lg px-1">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">
                      {o.title} <span className="font-mono text-xs text-[var(--muted)]">{o.number}/V{o.version}</span>
                    </div>
                    <div className="text-sm text-[var(--muted)]">
                      {el.customer.doctorPrefix} {dn(o.doctorId)} · {el.supportArea.requestedBy} {un(o.requestedBy)} · {fmtDateTime(o.requestedAt)}
                    </div>
                    {o.revisionReason && (
                      <div className="text-xs text-amber-800 mt-0.5">
                        {el.revise.reason.replace("2. ", "")}: {o.revisionReason}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="font-bold tabular-nums">{fmtEur(o.total, true)}</div>
                    <span className="text-xs text-brand-700 font-semibold">{el.supportArea.price} ›</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={el.supportArea.answered}>
        {done.length === 0 ? (
          <Empty>—</Empty>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {done.map((o) => (
              <li key={o.id} className="flex items-center gap-3 py-2.5 text-sm">
                <div className="min-w-0 flex-1">
                  <span className="font-medium">{o.title}</span>{" "}
                  <span className="font-mono text-xs text-[var(--muted)]">
                    {o.number}/V{o.version}
                  </span>
                  <span className="block text-[var(--muted)]">
                    {dn(o.doctorId)} · {fmtDateTime(o.answeredAt)}
                  </span>
                </div>
                <OfferStatusBadge status={o.status} />
                <span className="font-semibold tabular-nums">{fmtEur(o.total, true)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}