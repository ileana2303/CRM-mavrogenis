import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/http";
import { queryKeys } from "@/lib/query/keys";
import { STALE } from "@/lib/query/stale";
import type { ProductHit, Project, ProjectDetail } from "@/server/domain/types";

export function projectLookupsQueryOptions(queryFn?: () => Promise<unknown>) {
  return queryOptions({
    queryKey: queryKeys.projects.lookups,
    queryFn: queryFn ?? (() => apiGet("/api/projects/lookups")),
    staleTime: STALE.lookup,
  });
}

export function projectQueryOptions(pid: string, detail = false, queryFn?: () => Promise<Project | ProjectDetail | null>) {
  return queryOptions({
    queryKey: detail ? [...queryKeys.projects.detail(pid), "detail"] : queryKeys.projects.detail(pid),
    queryFn:
      queryFn ??
      (async () => {
        const env = await apiGet(`/api/projects/${pid}`);
        return env;
      }),
    staleTime: STALE.detail,
  });
}

export function projectBundleQueryOptions(pid: string, queryFn?: () => Promise<unknown>) {
  return queryOptions({
    queryKey: queryKeys.projects.bundle(pid),
    queryFn: queryFn ?? (() => apiGet(`/api/projects/${pid}/bundle`)),
    staleTime: STALE.detail,
  });
}

export function projectTimelineQueryOptions(pid: string) {
  return queryOptions({
    queryKey: queryKeys.projects.timeline(pid),
    queryFn: () => apiGet(`/api/projects/${pid}/timeline`),
    staleTime: STALE.search,
    enabled: false,
  });
}

export function productSearchQueryOptions(q: string) {
  return queryOptions({
    queryKey: queryKeys.products.search(q),
    queryFn: async () => {
      if (q.trim().length < 2) return { total: 0, items: [] as ProductHit[] };
      const env = await apiGet<{ data?: Record<string, unknown>[]; totalCount?: number }>(`/api/products/search?q=${encodeURIComponent(q)}`);
      const items = (env.data ?? []).map((r) => {
        const price = Number(r.floorPrice ?? r.pricew ?? 0);
        return {
          mtrl: String(r.mtrl ?? ""),
          code: String(r.code ?? ""),
          name: String(r.name ?? ""),
          price: Number.isFinite(price) ? price : 0,
        } satisfies ProductHit;
      });
      return { total: Number(env.totalCount ?? items.length), items };
    },
    staleTime: STALE.search,
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}