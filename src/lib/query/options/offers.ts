import { queryOptions } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/http";
import { queryKeys } from "@/lib/query/keys";
import { STALE } from "@/lib/query/stale";
export function offerQueryOptions(id: string, queryFn?: () => Promise<unknown>) {
  return queryOptions({
    queryKey: queryKeys.offers.detail(id),
    queryFn: queryFn ?? (() => apiGet(`/api/offers/${id}`)),
    staleTime: STALE.detail,
  });
}

export function supportRequestsQueryOptions(queryFn?: () => Promise<unknown>) {
  return queryOptions({
    queryKey: queryKeys.offers.supportRequests,
    queryFn: queryFn ?? (() => apiGet("/api/support/requests")),
    staleTime: STALE.detail,
  });
}