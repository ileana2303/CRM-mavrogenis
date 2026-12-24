import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "./keys";

export function invalidateCustomer(qc: QueryClient, doctorId: string) {
  void qc.invalidateQueries({ queryKey: queryKeys.customers.all });
  void qc.invalidateQueries({ queryKey: queryKeys.customers.detail(doctorId) });
  void qc.invalidateQueries({ queryKey: ["customers", doctorId] });
}

export function invalidateTasks(qc: QueryClient) {
  void qc.invalidateQueries({ queryKey: ["tasks"] });
  void qc.invalidateQueries({ queryKey: ["dashboard"] });
}

export function invalidateProject(qc: QueryClient, doctorId: string, projectId?: string) {
  invalidateCustomer(qc, doctorId);
  void qc.invalidateQueries({ queryKey: ["projects"] });
  if (projectId) {
    void qc.invalidateQueries({ queryKey: queryKeys.projects.detail(projectId) });
    void qc.invalidateQueries({ queryKey: queryKeys.projects.bundle(projectId) });
  }
}

export function invalidateOffers(qc: QueryClient, doctorId?: string) {
  void qc.invalidateQueries({ queryKey: ["offers"] });
  if (doctorId) void qc.invalidateQueries({ queryKey: queryKeys.customers.offers(doctorId) });
}