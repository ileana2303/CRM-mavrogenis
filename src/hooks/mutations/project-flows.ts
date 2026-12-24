"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useApiMutation } from "@/hooks/mutations/use-api-mutation";
import { invalidateProject } from "@/lib/query/invalidate";

export function useCloseProjectMutation(projectId: string, doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation<Record<string, unknown>>(`/api/projects/${projectId}/close`, {
    onSuccess: (r) => {
      if (r.ok) invalidateProject(qc, doctorId, projectId);
    },
  });
}

export function useFollowUpMutation(projectId: string, doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation<Record<string, unknown>>(`/api/projects/${projectId}/follow-up`, {
    onSuccess: (r) => {
      if (r.ok) invalidateProject(qc, doctorId, projectId);
    },
  });
}

export function useReviseMutation(projectId: string, doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation<Record<string, unknown>>(`/api/projects/${projectId}/revise`, {
    onSuccess: (r) => {
      if (r.ok) invalidateProject(qc, doctorId, projectId);
    },
  });
}

export function useSetProjectStateMutation(projectId: string, doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/projects/${projectId}/state`, {
    onSuccess: (r) => {
      if (r.ok) invalidateProject(qc, doctorId, projectId);
    },
  });
}

export function useRequestOfferMutation(projectId: string, doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/projects/${projectId}/request-offer`, {
    onSuccess: (r) => {
      if (r.ok) invalidateProject(qc, doctorId, projectId);
    },
  });
}