"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useApiMutation } from "@/hooks/mutations/use-api-mutation";
import { invalidateOffers, invalidateProject } from "@/lib/query/invalidate";

export function useUpdateOfferMutation(doctorId: string, findoc: string, projectId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/offers/${findoc}`, {
    method: "PATCH",
    onSuccess: (res) => {
      if (res.ok) {
        invalidateOffers(qc, doctorId);
        invalidateProject(qc, doctorId, projectId || undefined);
      }
    },
  });
}

export function useDeleteOfferMutation(doctorId: string, findoc: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/offers/${findoc}`, {
    method: "DELETE",
    onSuccess: (res) => {
      if (res.ok) invalidateOffers(qc, doctorId);
    },
  });
}