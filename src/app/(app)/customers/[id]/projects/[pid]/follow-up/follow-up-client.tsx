"use client";

import type { ReactNode } from "react";
import { ProjectMutationForm } from "@/components/project-mutation-form";
import { useFollowUpMutation } from "@/hooks/mutations/project-flows";

export function FollowUpClient({ doctorId, projectId, className, children }: { doctorId: string; projectId: string; className?: string; children: ReactNode }) {
  const mutation = useFollowUpMutation(projectId, doctorId);
  return (
    <ProjectMutationForm mutation={mutation} projectId={projectId} className={className}>
      {children}
    </ProjectMutationForm>
  );
}