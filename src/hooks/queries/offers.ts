"use client";

import { useQuery } from "@tanstack/react-query";
export { offerQueryOptions, supportRequestsQueryOptions } from "@/lib/query/options/offers";
import { offerQueryOptions, supportRequestsQueryOptions } from "@/lib/query/options/offers";

export function useOfferQuery(id: string) {
  return useQuery(offerQueryOptions(id));
}

export function useSupportRequestsQuery() {
  return useQuery(supportRequestsQueryOptions());
}