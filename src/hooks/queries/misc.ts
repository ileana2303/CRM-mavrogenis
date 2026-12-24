"use client";

import { useQuery } from "@tanstack/react-query";
export {
  hospitalsQueryOptions,
  machineCatalogQueryOptions,
  kpisQueryOptions,
  checkInsQueryOptions,
  afmQueryOptions,
} from "@/lib/query/options/misc";
import { hospitalsQueryOptions, machineCatalogQueryOptions, kpisQueryOptions, checkInsQueryOptions, afmQueryOptions } from "@/lib/query/options/misc";
import type { KpiPeriod } from "@/server/domain/types";

export function useAfmLookup() {
  return useQuery(afmQueryOptions(""));
}

export function useKpisQuery(userId: string, period: KpiPeriod) {
  return useQuery(kpisQueryOptions(userId, period));
}

export function useHospitalsQuery(term?: string) {
  return useQuery(hospitalsQueryOptions(term));
}

export function useMachineCatalogQuery() {
  return useQuery(machineCatalogQueryOptions());
}

export function useCheckInsQuery(from: string, to: string, userId?: string) {
  return useQuery(checkInsQueryOptions(from, to, userId));
}