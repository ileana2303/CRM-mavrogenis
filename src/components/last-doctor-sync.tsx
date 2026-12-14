"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { LAST_DOCTOR_COOKIE } from "@/lib/constants";
import {
  clearLastDoctorPersistence,
  customerIdFromPath,
  isCustomerSearchHub,
  LAST_DOCTOR_STORAGE_KEY,
} from "@/lib/last-doctor";

/**
 * Keeps the last-opened customer id in a cookie (for server nav) and localStorage (fallback)
 * whenever the user is on a customer screen. Clears both when they return to `/customers` to search again.
 */
export function LastDoctorSync() {
  const pathname = usePathname();

  useEffect(() => {
    if (isCustomerSearchHub(pathname)) {
      clearLastDoctorPersistence();
      return;
    }
    const id = customerIdFromPath(pathname);
    if (!id) return;
    document.cookie = `${LAST_DOCTOR_COOKIE}=${encodeURIComponent(id)}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
    try {
      localStorage.setItem(LAST_DOCTOR_STORAGE_KEY, id);
    } catch {
      /* private mode */
    }
  }, [pathname]);

  return null;
}