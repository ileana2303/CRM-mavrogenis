"use client";

import type { ReactNode } from "react";
import { MutationForm } from "@/components/mutation-form";
import { recordFromFormData } from "@/lib/api/form-data";
import type { UseMutationResult } from "@tanstack/react-query";
import type { ApiResponse } from "@/lib/api/http";

export function ProjectMutationForm({
  mutation,
  projectId,
  className,
  children,
}: {
  mutation: Pick<UseMutationResult<ApiResponse<unknown>, Error, Record<string, unknown>>, "mutateAsync" | "isPending">;
  projectId: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <MutationForm
      mutation={mutation}
      buildBody={(fd) => ({ ...recordFromFormData(fd), projectId })}
      className={className}
    >
      <input type="hidden" name="projectId" value={projectId} />
      {children}
    </MutationForm>
  );
}