import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/http";
import { queryKeys } from "@/lib/query/keys";
import { STALE } from "@/lib/query/stale";
import { doctorFromEnvelope, doctorFromRow } from "@/lib/customer-row";
import { pendingUiFromJs } from "@/lib/map-pending";
import { rowToConsent, type S1CustomerRow } from "@/server/data/softone/mappers";
import type { Consent, Doctor, Equipment, OfferSort, ProjectSort } from "@/server/domain/types";
import type { DoctorSearch } from "@/server/data/provider";

export type ConsentQueryData = { consent: Consent | null; signedBy: string | null };

export function doctorQueryOptions(id: string, queryFn?: () => Promise<Doctor | null>) {
  return queryOptions({
    queryKey: queryKeys.customers.detail(id),
    queryFn: queryFn ?? (async () => doctorFromEnvelope(await apiGet(`/api/customers/${id}`))),
    staleTime: STALE.detail,
  });
}

export function consentQueryOptions(id: string, queryFn?: () => Promise<ConsentQueryData>) {
  return queryOptions({
    queryKey: queryKeys.customers.consent(id),
    queryFn:
      queryFn ??
      (async () => {
        const env = await apiGet<{ data?: Record<string, unknown>[] }>(`/api/customers/${id}/consent`);
        const row = env.data?.[0];
        const consent = row ? rowToConsent(row as unknown as S1CustomerRow) : null;
        return { consent, signedBy: null };
      }),
    staleTime: STALE.detail,
  });
}

export function customerSearchQueryOptions(q: string) {
  return queryOptions({
    queryKey: queryKeys.customers.search(q),
    queryFn: async () => {
      if (q.trim().length < 2) return [] as { id: string; name: string; mobile: string; address: string; afm: string }[];
      const env = await apiGet<{ data?: Record<string, unknown>[] }>(`/api/customers/search?q=${encodeURIComponent(q)}`);
      return (env.data ?? []).map((r) => {
        const d = doctorFromRow(r);
        return {
          id: d.id,
          name: [d.lastName, d.firstName].filter(Boolean).join(" ") || "—",
          mobile: d.mobile,
          address: [d.clinicAddress, d.city].filter(Boolean).join(", "),
          afm: d.afm,
        };
      });
    },
    staleTime: STALE.search,
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}

export function customerResultsQueryOptions(params: DoctorSearch, queryFn?: () => Promise<{ results: { doctor: Doctor; name: string }[] }>) {
  const key = JSON.stringify(params);
  const search = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
  return queryOptions({
    queryKey: queryKeys.customers.results(key, 0),
    queryFn: queryFn ?? (async () => apiGet<{ results: { doctor: Doctor; name: string }[] }>(`/api/customers/results?${search}`)),
    staleTime: STALE.search,
  });
}

export function equipmentQueryOptions(id: string, queryFn?: () => Promise<Equipment[]>) {
  return queryOptions({
    queryKey: queryKeys.customers.equipment(id),
    queryFn:
      queryFn ??
      (async () => {
        const env = await apiGet<{ data?: Record<string, unknown>[] }>(`/api/customers/${id}`);
        const row = env.data?.[0];
        const machines = (row?.machines as Record<string, unknown>[] | undefined) ?? [];
        return machines as unknown as Equipment[];
      }),
    staleTime: STALE.detail,
  });
}

export function pendingQueryOptions(id: string, queryFn?: () => Promise<unknown>, userId = "") {
  return queryOptions({
    queryKey: queryKeys.customers.pending(id),
    queryFn:
      queryFn ??
      (async () => {
        const raw = await apiGet<Record<string, unknown>>(`/api/customers/${id}/pending`);
        if (Array.isArray((raw as { tasks?: unknown }).tasks)) return raw;
        return pendingUiFromJs(raw, id, userId);
      }),
    staleTime: STALE.detail,
  });
}

export function customerProjectsQueryOptions(id: string, sort?: ProjectSort, queryFn?: () => Promise<unknown>) {
  return queryOptions({
    queryKey: queryKeys.customers.projects(id, sort ? String(sort) : undefined),
    queryFn: queryFn ?? (() => apiGet(`/api/customers/${id}/projects${sort ? `?sort=${sort}` : ""}`)),
    staleTime: STALE.detail,
  });
}

export function customerOffersQueryOptions(id: string, sort?: OfferSort, queryFn?: () => Promise<unknown>) {
  return queryOptions({
    queryKey: queryKeys.customers.offers(id, sort ? String(sort) : undefined),
    queryFn: queryFn ?? (() => apiGet(`/api/customers/${id}/offers${sort ? `?sort=${sort}` : ""}`)),
    // response: full SoftOne list envelope { success, page, pageSize, totalCount, data: [...] }
    staleTime: STALE.detail,
  });
}

export function customerTimelineQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.customers.timeline(id),
    queryFn: () => apiGet(`/api/customers/${id}/timeline`),
    staleTime: STALE.search,
    enabled: false,
  });
}

export function checkInQueryOptions(id: string, queryFn?: () => Promise<unknown>) {
  return queryOptions({
    queryKey: queryKeys.customers.checkIn(id),
    queryFn: queryFn ?? (() => apiGet(`/api/customers/${id}/check-in`)),
    staleTime: STALE.detail,
  });
}

export function historyQueryOptions(id: string, queryFn?: () => Promise<unknown>) {
  return queryOptions({
    queryKey: queryKeys.customers.history(id),
    queryFn: queryFn ?? (() => apiGet(`/api/customers/${id}/history`)),
    staleTime: STALE.detail,
  });
}

export function visitsQueryOptions(id: string, queryFn?: () => Promise<unknown>) {
  return queryOptions({
    queryKey: queryKeys.customers.visits(id),
    queryFn: queryFn ?? (() => apiGet(`/api/customers/${id}/visits`)),
    staleTime: STALE.detail,
  });
}