import { el } from "@/lib/i18n/el";
import type { Task } from "@/server/domain/types";
import { nextActionAction, toggleTaskAction } from "@/app/(app)/customers/actions";
import { ActionForm } from "./action-form";
import { NextActionButton, type NextOfferProject } from "./next-action-button";
import { TaskEditButtons, type EditProject } from "./task-edit-buttons";

/**
 * The row buttons of an Εκκρεμότητα / call / email / meeting: «✓ Ολοκλήρωση» (or «Επαναφορά» when done) and
 * «→ Επόμενη ενέργεια», plus «Επεξεργασία» / «Διαγραφή» for the item's owner (ACTPRSN = `meId`). All act on the item's
 * own SoftOne object. Used by the customer's pending list and «Η μέρα μου».
 */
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
  /** the customer's projects for «Επεξεργασία»; absent → fetched when the form opens */
  editProjects?: EditProject[];
}) {
  const kind = task.kind ?? "TASK";
  const done = task.status === "DONE";
  const mine = !!task.userId && task.userId === meId;
  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {mine && <TaskEditButtons task={task} back={back} projects={editProjects} />}
      <ActionForm action={toggleTaskAction}>
        <input type="hidden" name="id" value={task.id} />
        <input type="hidden" name="doctorId" value={task.doctorId} />
        <input type="hidden" name="itemKind" value={kind} />
        {filter && <input type="hidden" name="filter" value={filter} />}
        {back && <input type="hidden" name="back" value={back} />}
        <input type="hidden" name="op" value={done ? "reopen" : "done"} />
        <button className="btn-ghost min-h-9 text-sm whitespace-nowrap">{done ? el.pending.reopen : `✓ ${el.pending.complete}`}</button>
      </ActionForm>
      {/* a follow-up needs a customer (TRDR); a few old SoftOne actions have none */}
      {!done && task.doctorId && (
        <NextActionButton
          action={nextActionAction}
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
