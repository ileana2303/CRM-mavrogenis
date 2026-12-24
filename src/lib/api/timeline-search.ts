import { apiGet } from "@/lib/api/http";
import type { TimelineSearchHit } from "@/server/domain/types";

export type TimelineSearchPage = {
  rows: TimelineSearchHit[];
  page: number;
  pageSize: number;
  totalCount: number;
  error?: string;
};

export function timelineSearchPageQuery(params: URLSearchParams) {
  return `/api/timeline/search?${params}`;
}

export async function fetchTimelineSearchPage(params: URLSearchParams, signal?: AbortSignal) {
  return apiGet<TimelineSearchPage>(timelineSearchPageQuery(params), { signal });
}