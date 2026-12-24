import { queryOptions } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/http";
import { calendarItemsFromJs, myDayFromJs, type MyDayUi } from "@/lib/map-pending";
import { queryKeys } from "@/lib/query/keys";
import { STALE } from "@/lib/query/stale";
import type { Task } from "@/server/domain/types";

export function myDayQueryOptions(queryFn?: () => Promise<MyDayUi>, userId = "") {
  return queryOptions({
    queryKey: queryKeys.tasks.myDay,
    queryFn:
      queryFn ??
      (async () => {
        const raw = await apiGet<Record<string, unknown>>("/api/tasks/my-day");
        if (raw && Array.isArray((raw as MyDayUi).dueToday)) return raw as MyDayUi;
        return myDayFromJs(raw, userId);
      }),
    staleTime: STALE.report,
  });
}

export function calendarQueryOptions(from: string, to: string, prsns: string[], queryFn?: () => Promise<Task[]>) {
  const params = new URLSearchParams({ from, to });
  prsns.forEach((p) => params.append("prsn", p));
  const fallbackUserId = prsns[0] ?? "";
  return queryOptions({
    queryKey: queryKeys.tasks.calendar(from, to, prsns),
    queryFn:
      queryFn ??
      (async () => {
        const raw = await apiGet<Record<string, unknown>>(`/api/tasks/calendar?${params}`);
        const items = (raw as { items?: Task[] }).items;
        if (Array.isArray(items)) return items;
        return calendarItemsFromJs(raw, fallbackUserId);
      }),
    staleTime: STALE.report,
  });
}

export function taskTimelineQueryOptions(doctorId: string, taskId: string) {
  return queryOptions({
    queryKey: queryKeys.tasks.timeline(doctorId, taskId),
    queryFn: () => apiGet(`/api/tasks/${taskId}/timeline?doctorId=${encodeURIComponent(doctorId)}`),
    staleTime: STALE.search,
    enabled: false,
  });
}