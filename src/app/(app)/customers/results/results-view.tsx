"use client";

import Link from "next/link";
import { OpenCustomerLink } from "@/components/open-customer-link";
import { BackLink, Card, Empty, PageTitle } from "@/components/ui";
import { el } from "@/lib/i18n/el";
import { useCustomerResultsQuery } from "@/hooks/queries/customers";
import { useQueryErrorToast } from "@/hooks/use-query-error-toast";
import type { DoctorSearch } from "@/server/data/provider";

export function ResultsView({ q, qs }: { q: DoctorSearch; qs: string }) {
  const { data, error, isError } = useCustomerResultsQuery(q);
  const results = data?.results ?? [];
  useQueryErrorToast(error, isError, el.app.error);

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={`/customers?${qs}`} />
      <PageTitle
        right={
          <Link href="/customers/new" className="btn-secondary">
            {el.customer.createNew}
          </Link>
        }
      >
        {el.customer.results}
      </PageTitle>

      {results.length === 0 ? (
        <Card>
          <Empty>{el.customer.noResults}</Empty>
          <div className="flex justify-center">
            <Link href="/customers/new" className="btn-primary">
              {el.customer.createNew}
            </Link>
          </div>
        </Card>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {results.map(({ doctor: d, name }) => (
            <li key={d.id} className="card p-4 flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <OpenCustomerLink href={`/customers/${d.id}`} className="font-semibold text-brand-800 hover:underline">
                    {name}
                  </OpenCustomerLink>
                  <p className="text-sm text-[var(--muted)]">
                    {el.customer.mobile}: {d.mobile || "—"}
                  </p>
                  <p className="text-sm text-[var(--muted)]">
                    {el.customer.address}: {[d.clinicAddress, d.city].filter(Boolean).join(", ") || "—"}
                  </p>
                  {d.afm && <p className="text-xs text-[var(--muted)]">ΑΦΜ {d.afm}</p>}
                </div>
              </div>
              <div className="flex gap-2 mt-auto pt-1">
                <OpenCustomerLink href={`/customers/${d.id}`} className="btn-primary flex-1">
                  {el.app.open}
                </OpenCustomerLink>
                <OpenCustomerLink href={`/customers/${d.id}/edit`} className="btn-secondary flex-1">
                  {el.customer.edit}
                </OpenCustomerLink>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}