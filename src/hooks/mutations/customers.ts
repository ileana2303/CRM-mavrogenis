"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useApiMutation } from "@/hooks/mutations/use-api-mutation";
import { invalidateCustomer, invalidateOffers, invalidateTasks } from "@/lib/query/invalidate";

export function useSaveDoctorMutation() {
  const qc = useQueryClient();
  return useApiMutation<Record<string, unknown>>("/api/customers", {
    onSuccess: (res) => {
      if (res.ok && res.data && typeof res.data === "object" && "id" in res.data) {
        invalidateCustomer(qc, String((res.data as { id: string }).id));
      }
    },
  });
}

export function useSaveConsentMutation(doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/consent`, {
    onSuccess: (res) => {
      if (res.ok) invalidateCustomer(qc, doctorId);
    },
  });
}

export function useSaveEquipmentMutation(doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/equipment`, {
    onSuccess: (res) => {
      if (res.ok) invalidateCustomer(qc, doctorId);
    },
  });
}

export function useSaveVisitMutation(doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/visits`, {
    onSuccess: (res) => {
      if (res.ok) invalidateCustomer(qc, doctorId);
    },
  });
}

export function useCheckInMutation(doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation<{ kind: "arrive" | "depart"; geo: { lat?: number; lng?: number } }>(`/api/customers/${doctorId}/check-in`, {
    onSuccess: (res) => {
      if (res.ok) invalidateCustomer(qc, doctorId);
    },
  });
}

export function useAddTaskMutation(doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/tasks`, {
    onSuccess: (res) => {
      if (res.ok) {
        invalidateTasks(qc);
        invalidateCustomer(qc, doctorId);
      }
    },
  });
}

export function useToggleTaskMutation(doctorId: string, taskId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/tasks/${taskId}/toggle`, {
    onSuccess: (res) => {
      if (res.ok) {
        invalidateTasks(qc);
        invalidateCustomer(qc, doctorId);
      }
    },
  });
}

export function useEditTaskMutation(doctorId: string, taskId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/tasks/${taskId}`, {
    method: "PATCH",
    onSuccess: (res) => {
      if (res.ok) {
        invalidateTasks(qc);
        invalidateCustomer(qc, doctorId);
      }
    },
  });
}

export function useDeleteTaskMutation(doctorId: string, taskId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/tasks/${taskId}`, {
    method: "DELETE",
    onSuccess: (res) => {
      if (res.ok) {
        invalidateTasks(qc);
        invalidateCustomer(qc, doctorId);
      }
    },
  });
}

export function useNextActionMutation(doctorId: string, taskId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/tasks/${taskId}/next-action`, {
    onSuccess: (res) => {
      if (res.ok) {
        invalidateTasks(qc);
        invalidateCustomer(qc, doctorId);
      }
    },
  });
}

export function useDepartMutation(doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/depart`, {
    onSuccess: (res) => {
      if (res.ok) {
        invalidateTasks(qc);
        invalidateCustomer(qc, doctorId);
      }
    },
  });
}

export function useLogCallMutation(doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/calls`, {
    onSuccess: (res) => {
      if (res.ok) {
        invalidateTasks(qc);
        invalidateCustomer(qc, doctorId);
      }
    },
  });
}

export function useSetOfferClosedMutation(doctorId: string) {
  const qc = useQueryClient();
  return useApiMutation(`/api/customers/${doctorId}/offers/closed`, {
    onSuccess: (res) => {
      if (res.ok) invalidateOffers(qc, doctorId);
    },
  });
}

export function useCreateMachineRefMutation() {
  return useApiMutation("/api/machine-refs");
}