"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useApiMutation } from "@/hooks/mutations/use-api-mutation";
import { invalidateOffers, invalidateProject } from "@/lib/query/invalidate";

export function useCreateProjectMutation() {
  const qc = useQueryClient();
  return useApiMutation("/api/projects", {
    onSuccess: (res, vars) => {
      if (res.ok && typeof vars === "object" && vars && "doctorId" in vars) {
        invalidateProject(qc, String((vars as { doctorId: string }).doctorId));
      }
    },
  });
}

export function useCreateS1ProjectMutation() {
  const qc = useQueryClient();
  return useApiMutation("/api/projects", {
    onSuccess: (res, vars) => {
      if (res.ok && typeof vars === "object" && vars && "doctorId" in vars) {
        invalidateProject(qc, String((vars as { doctorId: string }).doctorId));
      }
    },
  });
}

export function useUpdateProjectMutation(doctorId: string, projectId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/projects/${projectId}`, {
    method: "PATCH",
    onSuccess: (res) => {
      if (res.ok) invalidateProject(qc, doctorId, projectId);
    },
  });
}

export function useDeleteProjectMutation(doctorId: string, projectId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/projects/${projectId}`, {
    method: "DELETE",
    onSuccess: (res) => {
      if (res.ok) invalidateProject(qc, doctorId, projectId);
    },
  });
}

export function useSetProjectStateMutation(doctorId: string, projectId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/projects/${projectId}/state`, {
    onSuccess: (res) => {
      if (res.ok) invalidateProject(qc, doctorId, projectId);
    },
  });
}

export function useProjectOfferMutation(doctorId: string, projectId: string) {
  const qc = useQueryClient();
  const path = projectId ? `/api/projects/${projectId}/offers` : `/api/offers`;
  return useApiMutation(path, {
    onSuccess: (res) => {
      if (res.ok) {
        invalidateProject(qc, doctorId, projectId);
        invalidateOffers(qc, doctorId);
      }
    },
  });
}

export function offerApiPath(projectId: string) {
  return projectId ? `/api/projects/${projectId}/offers` : `/api/offers`;
}

export function useCreateProjectCompanyMutation() {
  return useApiMutation("/api/project-companies");
}

export function usePriceSupportOfferMutation(offerId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/support/requests/${offerId}/price`, {
    onSuccess: (res) => {
      if (res.ok) invalidateOffers(qc);
    },
  });
}