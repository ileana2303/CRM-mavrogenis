"use client";

import { useMutation, useQueryClient, type UseMutationOptions } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { apiMutate, type ApiResponse } from "@/lib/api/http";
import { appToast } from "@/lib/toast";

type MutateMethod = "POST" | "PATCH" | "DELETE";

export function useApiMutation<TBody, TData = unknown>(
  path: string,
  opts?: {
    method?: MutateMethod;
    invalidate?: () => void;
    /** Show `toast.error` when the API returns `{ ok: false }` (default true). */
    toastErrors?: boolean;
    /** Show `toast.success` when the response includes `message` (default true). */
    toastSuccess?: boolean;
    onSuccess?: (data: ApiResponse<TData>, variables: TBody) => void;
  } & Omit<UseMutationOptions<ApiResponse<TData>, Error, TBody>, "mutationFn" | "onSuccess">,
) {
  const router = useRouter();
  const { method = "POST", invalidate, toastErrors = true, toastSuccess = true, onSuccess, ...rest } = opts ?? {};
  return useMutation({
    ...rest,
    mutationFn: (body: TBody) => apiMutate<TData>(path, body, method),
    onSuccess: (data, variables) => {
      if (!data.ok) {
        if (toastErrors) appToast.error(data.error);
        return;
      }
      if (toastSuccess && data.message) appToast.success(data.message);
      invalidate?.();
      onSuccess?.(data, variables);
      if (data.redirect) router.push(data.redirect);
    },
    onError: (error) => {
      if (toastErrors) appToast.error(error instanceof Error ? error.message : String(error));
    },
  });
}

export { useQueryClient };