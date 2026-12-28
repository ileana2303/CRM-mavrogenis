import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/http";
import { projectDetailFromEnvelopes, projectLookupsFromPrjc } from "@/lib/project-lookups";
import { queryKeys } from "@/lib/query/keys";
import { STALE } from "@/lib/query/stale";
import type { ProductHit, ProjectDetail } from "@/server/domain/types";

export function projectLookupsQueryOptions(queryFn?: () => Promise<unknown>) {
  return queryOptions({
    queryKey: queryKeys.projects.lookups,
    queryFn: queryFn ?? (async () => projectLookupsFromPrjc(await apiGet("/api/projects/lookups"))),
    staleTime: STALE.lookup,
  });
}

export function projectQueryOptions(pid: string, detail = false, queryFn?: () => Promise<ProjectDetail | null>) {
  return queryOptions({
    queryKey: detail ? [...queryKeys.projects.detail(pid), "detail"] : queryKeys.projects.detail(pid),
    queryFn:
      queryFn ??
      (async () => {
        if (!detail) throw new Error("projectQueryOptions: detail=false is not supported for client refetch");
        const [projectEnv, lookupEnv] = await Promise.all([
          apiGet<{ data?: Record<string, Array<Record<string, string>>> }>(`/api/projects/${pid}`),
          apiGet<{ prjc?: { companies?: Record<string, unknown>[] } }>("/api/projects/lookups"),
        ]);
        return projectDetailFromEnvelopes(projectEnv, lookupEnv);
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
      return apiGet<{ total: number; items: ProductHit[] }>(`/api/products/search?q=${encodeURIComponent(q)}`);
    },
    staleTime: STALE.search,
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}