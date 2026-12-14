import { LAST_DOCTOR_COOKIE } from "@/lib/constants";

const RESERVED = new Set(["new", "results"]);

export const LAST_DOCTOR_STORAGE_KEY = "de-crm.last-doctor";

/** Main customer search screen — user is picking another client, not resuming the last one. */
export function isCustomerSearchHub(pathname: string): boolean {
  return pathname === "/customers";
}

/** Customer id from `/customers/[id]/…` (not `new` / `results`). */
export function customerIdFromPath(pathname: string): string | null {
  const m = pathname.match(/^\/customers\/([^/]+)/);
  if (!m || RESERVED.has(m[1])) return null;
  return m[1];
}

/** Clears cookie + localStorage last-customer (client only). */
export function clearLastDoctorPersistence(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${LAST_DOCTOR_COOKIE}=; path=/; max-age=0; samesite=lax`;
  try {
    localStorage.removeItem(LAST_DOCTOR_STORAGE_KEY);
  } catch {
    /* private mode */
  }
}

/** Where «Πελάτης» in the nav should go: current customer hub, last opened hub, or search. */
export function customerNavHref(pathname: string, lastDoctorId?: string | null): string {
  if (isCustomerSearchHub(pathname)) return "/customers";
  const current = customerIdFromPath(pathname);
  if (current) return `/customers/${current}`;
  if (lastDoctorId) return `/customers/${lastDoctorId}`;
  return "/customers";
}