"use client";

import { useApiMutation } from "@/hooks/mutations/use-api-mutation";

export function useLoginMutation() {
  return useApiMutation<{ username: string; password: string; next?: string }>("/api/auth/login", { toastErrors: false });
}

export function useLogoutMutation() {
  return useApiMutation("/api/auth/logout");
}

export function useForgotPasswordMutation() {
  return useApiMutation<{ email: string }>("/api/auth/forgot", { toastErrors: false, toastSuccess: false });
}

export function useResetPasswordMutation() {
  return useApiMutation<{ clientID: string; password: string }>("/api/auth/reset", { toastErrors: false });
}

export function useChangePasswordMutation() {
  return useApiMutation<{ current: string; next: string }>("/api/auth/change-password", { toastErrors: false, toastSuccess: true });
}