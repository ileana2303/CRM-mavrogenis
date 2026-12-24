import { queryOptions } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/http";
import { queryKeys } from "@/lib/query/keys";
import { STALE } from "@/lib/query/stale";
import { fromS1 } from "@/server/services/from-s1";
import type { DailyReport } from "@/server/domain/types";
import type { S1DashboardResponse } from "@/server/data/softone/mappers";

export function dailyReportQueryOptions(userId: string, from: string, to: string, queryFn?: () => Promise<DailyReport>) {
  const params = new URLSearchParams({ userId, from, to });
  return queryOptions({
    queryKey: queryKeys.dashboard.dailyReport(userId, from, to),
    queryFn:
      queryFn ??
      (async () => fromS1.dashboard((await apiGet(`/api/dashboard/daily-report?${params}`)) as unknown as S1DashboardResponse)),
    staleTime: STALE.report,
  });
}