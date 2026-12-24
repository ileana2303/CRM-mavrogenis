import { queryOptions } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/http";
import { queryKeys } from "@/lib/query/keys";
import { STALE } from "@/lib/query/stale";
import { rowToHospital, type S1HospitalRow } from "@/server/data/softone/mappers";
import type { Hospital, KpiPeriod, Kpis } from "@/server/domain/types";
import type { AfmLookupResult } from "@/server/api/afm-lookup";

export function hospitalsQueryOptions(term?: string, queryFn?: () => Promise<Hospital[]>) {
  return queryOptions({
    queryKey: queryKeys.hospitals(term),
    queryFn:
      queryFn ??
      (async () => {
        const env = await apiGet<{ data?: Record<string, unknown>[] }>(`/api/hospitals${term ? `?term=${encodeURIComponent(term)}` : ""}`);
        return (env.data ?? [])
          .filter((h) => String(h.isActive ?? "1") !== "0")
          .map((r) => rowToHospital(r as unknown as S1HospitalRow));
      }),
    staleTime: STALE.lookup,
  });
}

export function machineCatalogQueryOptions(queryFn?: () => Promise<unknown>) {
  return queryOptions({
    queryKey: queryKeys.machineCatalog,
    queryFn: queryFn ?? (() => apiGet("/api/machine-catalog")),
    staleTime: STALE.lookup,
  });
}

export function kpisQueryOptions(userId: string, period: KpiPeriod, queryFn?: () => Promise<Kpis>) {
  const params = new URLSearchParams({
    userId,
    year: String(period.year),
    month: period.month === undefined ? "" : String(period.month),
  });
  return queryOptions({
    queryKey: queryKeys.kpis(userId, `${period.year}-${period.month ?? ""}`),
    queryFn: queryFn ?? (async () => (await apiGet<{ kpis: Kpis }>(`/api/kpis?${params}`)).kpis),
    staleTime: STALE.report,
  });
}

export function checkInsQueryOptions(from: string, to: string, userId?: string, queryFn?: () => Promise<unknown>) {
  const params = new URLSearchParams({ from, to });
  if (userId) params.set("userId", userId);
  return queryOptions({
    queryKey: queryKeys.checkIns(from, to, userId),
    queryFn: queryFn ?? (() => apiGet(`/api/check-ins?${params}`)),
    staleTime: STALE.report,
  });
}

export function afmQueryOptions(number: string) {
  return queryOptions({
    queryKey: queryKeys.afm(number),
    queryFn: () => apiGet<AfmLookupResult>(`/api/afm/${encodeURIComponent(number)}`),
    staleTime: STALE.search,
    enabled: false,
    retry: false,
  });
}