"use client";

import { useQuery } from "@tanstack/react-query";
export { myDayQueryOptions, calendarQueryOptions, taskTimelineQueryOptions } from "@/lib/query/options/tasks";
import { myDayQueryOptions, calendarQueryOptions, taskTimelineQueryOptions } from "@/lib/query/options/tasks";

export function useMyDayQuery(userId: string) {
  return useQuery(myDayQueryOptions(undefined, userId));
}

export function useTaskTimelineQuery(doctorId: string, taskId: string, open: boolean) {
  return useQuery({ ...taskTimelineQueryOptions(doctorId, taskId), enabled: open });
}

export function useCalendarQuery(from: string, to: string, prsns: string[]) {
  return useQuery(calendarQueryOptions(from, to, prsns));
}