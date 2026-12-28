"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCustomerSearchQuery } from "@/hooks/queries/customers";
import { TYPED_REQUEST_DEBOUNCE_MS } from "@/lib/constants";
import { el } from "@/lib/i18n/el";
import { Icon } from "./icons";
import { InputClearButton } from "./input-clear";
import { OpenCustomerLink } from "./open-customer-link";

/**
 * One search box that queries /api/customers/search while the user types (debounced).
 * Enter still submits to /customers/results for a full page / deep link.
 */
export function CustomerSearch({ initialQ = "" }: { initialQ?: string }) {
  const [q, setQ] = useState(initialQ);
  const [debouncedQ, setDebouncedQ] = useState(initialQ.trim());

  // keep ?q= in the URL for refresh / share while searching; cleared when opening a customer (see OpenCustomerLink)
  useEffect(() => {
    const term = q.trim();
    const url = term
      ? `/customers?q=${encodeURIComponent(term)}`
      : "/customers";
    if (window.location.pathname + window.location.search !== url)
      window.history.replaceState(null, "", url);
  }, [q]);

  useEffect(() => {
    const t = setTimeout(
      () => setDebouncedQ(q.trim()),
      TYPED_REQUEST_DEBOUNCE_MS,
    );
    return () => clearTimeout(t);
  }, [q]);

  const searchEnabled = debouncedQ.length >= 2;
  const {
    data: rows,
    isFetching,
    error: queryError,
  } = useCustomerSearchQuery(debouncedQ, searchEnabled);

  const busy = isFetching;
  const error = queryError
    ? queryError instanceof Error
      ? queryError.message
      : String(queryError)
    : null;
  const displayRows = debouncedQ.length >= 2 ? (rows ?? null) : null;

  return (
    <div className="flex flex-col gap-4">
      <form
        action="/customers/results"
        method="get"
        className="card p-4 flex flex-col gap-2"
      >
        <p className="text-sm font-semibold text-[var(--muted)]">
          {el.customer.searchFields}
        </p>
        <label className="relative block">
          <span className="sr-only">{el.customer.searchLabel}</span>
          <Icon.search
            size={20}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
          />
          <input
            name="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="input pl-11 pr-11 min-h-12 text-lg"
            placeholder={el.customer.searchPlaceholder}
            autoComplete="off"
            autoFocus
            enterKeyHint="search"
          />
          {busy && (
            <span
              className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 rounded-full border-2 border-brand-200 border-t-brand-600 animate-spin"
              aria-label={el.app.loading}
            />
          )}
          {!busy && q && <InputClearButton onClick={() => setQ("")} />}
        </label>
        <p className="text-xs text-[var(--muted)]">{el.customer.searchHint}</p>
      </form>

      {error && (
        <div className="rounded-xl border px-3 py-2 text-sm bg-red-50 text-red-800 border-red-200">
          <span className="font-semibold">{el.app.error}</span>
          <pre className="mt-1 whitespace-pre-wrap text-xs font-mono">
            {error}
          </pre>
        </div>
      )}

      {displayRows && !error && displayRows.length === 0 && !busy && (
        <div className="card p-4">
          <p className="text-sm text-[var(--muted)] py-4 text-center">
            {el.customer.noResults}
          </p>
          <div className="flex justify-center">
            <Link href="/customers/new" className="btn-primary">
              {el.customer.createNew}
            </Link>
          </div>
        </div>
      )}

      {displayRows && displayRows.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {displayRows.map((d) => (
            <li key={d.id} className="card p-4 flex flex-col gap-2">
              <div>
                <OpenCustomerLink
                  href={`/customers/${d.id}`}
                  className="font-semibold text-brand-800 hover:underline"
                >
                  {d.name}
                </OpenCustomerLink>
                <p className="text-sm text-[var(--muted)]">
                  {el.customer.mobile}: {d.mobile || "—"}
                </p>
                <p className="text-sm text-[var(--muted)]">
                  {el.customer.address}: {d.address || "—"}
                </p>
                {d.afm && (
                  <p className="text-xs text-[var(--muted)]">ΑΦΜ {d.afm}</p>
                )}
              </div>
              <div className="flex gap-2 mt-auto pt-1">
                <OpenCustomerLink
                  href={`/customers/${d.id}`}
                  className="btn-primary flex-1"
                >
                  {el.app.open}
                </OpenCustomerLink>
                <OpenCustomerLink
                  href={`/customers/${d.id}/edit`}
                  className="btn-secondary flex-1"
                >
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
