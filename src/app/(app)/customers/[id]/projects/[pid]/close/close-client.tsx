"use client";

import type { ReactNode } from "react";
import { ProjectMutationForm } from "@/components/project-mutation-form";
import { useCloseProjectMutation } from "@/hooks/mutations/project-flows";

export function CloseProjectClient({ doctorId, projectId, className, children }: { doctorId: string; projectId: string; className?: string; children: ReactNode }) {
  const mutation = useCloseProjectMutation(projectId, doctorId);
  return (
    <ProjectMutationForm mutation={mutation} projectId={projectId} className={className}>
      {children}
    </ProjectMutationForm>
  );
}