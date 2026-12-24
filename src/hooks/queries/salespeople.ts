"use client";

import { useQuery } from "@tanstack/react-query";
export { salespeopleQueryOptions } from "@/lib/query/options/salespeople";
import { salespeopleQueryOptions } from "@/lib/query/options/salespeople";

export function useSalespeopleQuery() {
  return useQuery(salespeopleQueryOptions());
}