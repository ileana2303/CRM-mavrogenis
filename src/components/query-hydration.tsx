import { dehydrate, HydrationBoundary, type DehydratedState } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { getQueryClient } from "@/lib/query/query-client";

/** Server Component: run prefetches then hydrate client children. */
export async function QueryHydration({
  prefetch,
  children,
  state,
}: {
  prefetch?: (qc: ReturnType<typeof getQueryClient>) => Promise<void>;
  children: ReactNode;
  state?: DehydratedState;
}) {
  if (state) {
    return <HydrationBoundary state={state}>{children}</HydrationBoundary>;
  }
  const qc = getQueryClient();
  if (prefetch) await prefetch(qc);
  return <HydrationBoundary state={dehydrate(qc)}>{children}</HydrationBoundary>;
}