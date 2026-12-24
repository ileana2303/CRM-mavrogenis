"use client";

import { useEffect, useRef } from "react";
import { appToast } from "@/lib/toast";

/** One-shot toast when a React Query request fails. */
export function useQueryErrorToast(error: unknown, isError: boolean, title?: string) {
  const shown = useRef(false);
  useEffect(() => {
    if (!isError || !error || shown.current) return;
    shown.current = true;
    const detail = error instanceof Error ? error.message : String(error);
    appToast.error(title ? `${title}: ${detail}` : detail);
  }, [isError, error, title]);
}