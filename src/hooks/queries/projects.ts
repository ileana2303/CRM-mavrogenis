"use client";

import { useQuery } from "@tanstack/react-query";
export {
  projectLookupsQueryOptions,
  projectQueryOptions,
  projectBundleQueryOptions,
  projectTimelineQueryOptions,
  productSearchQueryOptions,
} from "@/lib/query/options/projects";
import {
  projectLookupsQueryOptions,
  projectQueryOptions,
  projectBundleQueryOptions,
  projectTimelineQueryOptions,
  productSearchQueryOptions,
} from "@/lib/query/options/projects";

export function useProjectTimelineQuery(pid: string, open: boolean) {
  return useQuery({ ...projectTimelineQueryOptions(pid), enabled: open });
}

export function useProductSearchQuery(q: string) {
  return useQuery(productSearchQueryOptions(q));
}

export function useProjectLookupsQuery() {
  return useQuery(projectLookupsQueryOptions());
}

export function useProjectQuery(pid: string, detail = false) {
  return useQuery(projectQueryOptions(pid, detail));
}

export function useProjectBundleQuery(pid: string) {
  return useQuery(projectBundleQueryOptions(pid));
}