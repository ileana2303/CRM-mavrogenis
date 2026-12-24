"use client";

import { el } from "@/lib/i18n/el";
import type { Task } from "@/server/domain/types";
import { MutationForm, MutationSubmit } from "./mutation-form";
import { useToggleTaskMutation } from "@/hooks/mutations/customers";
import { NextActionButton, type NextOfferProject } from "./next-action-button";
import { TaskEditButtons, type EditProject } from "./task-edit-buttons";
import { recordFromFormData } from "@/lib/api/form-data";

function ToggleTaskForm({
  task,
  filter,
  back,
  done,
  kind,
}: {
  task: Task;
  filter?: string;
  back?: string;
  done: boolean;
  kind: string;
}) {
  const mutation = useToggleTaskMutation(task.doctorId, task.id);
  return (
    <MutationForm
      mutation={mutation}
      buildBody={(fd) => ({
        ...recordFromFormData(fd),
        id: task.id,
        doctorId: task.doctorId,
        itemKind: kind,
        filter,
        back,
        op: done ? "reopen" : "done",
      })}
    >
      <MutationSubmit className="btn-ghost min-h-9 text-sm whitespace-nowrap">{done ? el.pending.reopen : `✓ ${el.pending.complete}`}</MutationSubmit>
    </MutationForm>
  );
}

export function TaskActions({
  task,
  meId,
  filter,
  back,
  projects,
  editProjects,
}: {
  task: Task;
  meId: string;
  filter?: string;
  back?: string;
  projects?: NextOfferProject[];
  editProjects?: EditProject[];
}) {
  const kind = task.kind ?? "TASK";
  const done = task.status === "DONE";
  const mine = !!task.userId && task.userId === meId;
  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {mine && <TaskEditButtons task={task} projects={editProjects} />}
      <ToggleTaskForm task={task} filter={filter} back={back} done={done} kind={kind} />
      {!done && task.doctorId && (
        <NextActionButton
          taskId={task.id}
          doctorId={task.doctorId}
          filter={filter}
          back={back}
          title={task.title}
          projectId={task.projectId}
          itemKind={kind}
          projects={projects}
        />
      )}
    </div>
  );
}