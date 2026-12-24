"use client";

import { useQuery } from "@tanstack/react-query";
export { dailyReportQueryOptions } from "@/lib/query/options/dashboard";
import { dailyReportQueryOptions } from "@/lib/query/options/dashboard";

export function useDailyReportQuery(userId: string, from: string, to: string) {
  return useQuery(dailyReportQueryOptions(userId, from, to));
}