import { queryOptions } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/http";
import { queryKeys } from "@/lib/query/keys";
import { STALE } from "@/lib/query/stale";
import { salespeopleFromBootstrap } from "@/lib/salespeople-row";
import type { Salesperson } from "@/server/domain/types";

export function salespeopleQueryOptions(queryFn?: () => Promise<Salesperson[]>) {
  return queryOptions({
    queryKey: queryKeys.salespeople,
    queryFn: queryFn ?? (async () => salespeopleFromBootstrap(await apiGet("/api/salespeople"))),
    staleTime: STALE.lookup,
  });
}