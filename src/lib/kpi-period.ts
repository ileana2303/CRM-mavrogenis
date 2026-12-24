import type { KpiPeriod } from "@/server/domain/types";

/** Current calendar month — mirrors `defaultPeriod` in kpi-service (client-safe). */
export function defaultKpiPeriod(): KpiPeriod {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}