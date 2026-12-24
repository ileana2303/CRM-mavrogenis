"use client";

import { useQuery } from "@tanstack/react-query";
export {
  doctorQueryOptions,
  consentQueryOptions,
  customerSearchQueryOptions,
  customerResultsQueryOptions,
  equipmentQueryOptions,
  pendingQueryOptions,
  customerProjectsQueryOptions,
  customerOffersQueryOptions,
  customerTimelineQueryOptions,
  checkInQueryOptions,
  historyQueryOptions,
  visitsQueryOptions,
  type ConsentQueryData,
} from "@/lib/query/options/customers";
import {
  doctorQueryOptions,
  consentQueryOptions,
  customerSearchQueryOptions,
  customerResultsQueryOptions,
  equipmentQueryOptions,
  pendingQueryOptions,
  customerProjectsQueryOptions,
  customerOffersQueryOptions,
  customerTimelineQueryOptions,
  checkInQueryOptions,
  historyQueryOptions,
  visitsQueryOptions,
} from "@/lib/query/options/customers";
import type { OfferSort, ProjectSort } from "@/server/domain/types";
import type { DoctorSearch } from "@/server/data/provider";

export function useDoctorQuery(id: string) {
  return useQuery(doctorQueryOptions(id));
}

export function useConsentQuery(id: string) {
  return useQuery(consentQueryOptions(id));
}

export function useCustomerSearchQuery(q: string, enabled = true) {
  return useQuery({ ...customerSearchQueryOptions(q), enabled: enabled && q.trim().length >= 2 });
}

export function useCustomerResultsQuery(params: DoctorSearch) {
  return useQuery(customerResultsQueryOptions(params));
}

export function useCustomerTimelineQuery(id: string, open: boolean) {
  return useQuery({ ...customerTimelineQueryOptions(id), enabled: open });
}

export function useEquipmentQuery(id: string) {
  return useQuery(equipmentQueryOptions(id));
}

export function usePendingQuery(id: string, userId?: string) {
  return useQuery(pendingQueryOptions(id, undefined, userId ?? ""));
}

export function useCustomerProjectsQuery(id: string, sort?: ProjectSort) {
  return useQuery(customerProjectsQueryOptions(id, sort));
}

export function useCustomerOffersQuery(id: string, sort?: OfferSort) {
  return useQuery(customerOffersQueryOptions(id, sort));
}

export function useHistoryQuery(id: string) {
  return useQuery(historyQueryOptions(id));
}

export function useVisitsQuery(id: string) {
  return useQuery(visitsQueryOptions(id));
}

export function useCheckInOpenQuery(id: string) {
  return useQuery(checkInQueryOptions(id));
}