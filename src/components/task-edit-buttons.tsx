"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { el } from "@/lib/i18n/el";
import type { Task } from "@/server/domain/types";
import { apiGet } from "@/lib/api/http";
import { MutationForm, MutationSubmit } from "./mutation-form";
import { useDeleteTaskMutation, useEditTaskMutation } from "@/hooks/mutations/customers";
import { recordFromFormData } from "@/lib/api/form-data";
import { DateInput } from "./date-input";
import { Icon } from "./icons";
import { Modal } from "./modal";
import { OwnerSelect } from "./owner-select";
import { Select } from "./select";
import { Field } from "./ui";

export interface EditProject {
  id: string;
  title: string;
  code: string;
  active: boolean;
}

const iconBtn = "btn-ghost min-h-9 min-w-9 px-2 text-sm";

/**
 * «Επεξεργασία» (pencil) and «Διαγραφή» (trash) on a pending row – shown to the item's owner only; the server checks
 * again. Edit = text, date (+ time for calls/emails/meetings), owner, project. Delete = delData, permanent.
 * After a save the modal closes and the page reloads its data; `onChanged` tells a parent (the history modal) too.
 */
export type TaskChange = "edited" | "deleted";
export function TaskEditButtons({
  task,
  projects,
  linked,
  onChanged,
}: {
  task: Task;
  projects?: EditProject[];
  /** shown in a history chain of several actions: deleting it leaves the others pointing at nothing */
  linked?: boolean;
  onChanged?: (change: TaskChange) => void;
}) {
  return (
    <>
      <EditTaskButton task={task} projects={projects} onChanged={onChanged} />
      <DeleteTaskButton task={task} linked={linked} onChanged={onChanged} />
    </>
  );
}

function Hidden({ task }: { task: Task }) {
  return (
    <>
      <input type="hidden" name="id" value={task.id} />
      <input type="hidden" name="doctorId" value={task.doctorId} />
      <input type="hidden" name="itemKind" value={task.kind ?? "TASK"} />
    </>
  );
}

/** close the modal, reload the page's server data, tell the parent */
function useDone(setOpen: (o: boolean) => void, change: TaskChange, onChanged?: (c: TaskChange) => void) {
  const router = useRouter();
  return () => {
    setOpen(false);
    router.refresh();
    onChanged?.(change);
  };
}

function EditTaskButton({ task, projects: given, onChanged }: { task: Task; projects?: EditProject[]; onChanged?: (c: TaskChange) => void }) {
  const kind = task.kind ?? "TASK";
  const editMutation = useEditTaskMutation(task.doctorId, task.id);
  const [open, setOpen] = useState(false);
  const done = useDone(setOpen, "edited", onChanged);
  const [projectId, setProjectId] = useState(task.projectId ?? "");
  const [loaded, setLoaded] = useState<EditProject[] | null>(given ?? null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // «Η μέρα μου» spans customers: the customer's projects are fetched when the form opens
  useEffect(() => {
    if (!open || loaded || !task.doctorId) return;
    let live = true;
    apiGet<{ projects: EditProject[] }>(`/api/customers/${task.doctorId}/projects`)
      .then((r) => {
        if (!live) return;
        setLoaded(r.projects);
      })
      .catch((e) => {
        if (!live) return;
        setLoadError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      live = false;
    };
  }, [open, loaded, task.doctorId]);

  // «Χωρίς project», the selectable projects, and the current one even if no longer selectable
  const current = task.projectId ? (loaded?.find((p) => p.id === task.projectId) ?? { id: task.projectId, title: task.projectName ?? `#${task.projectId}`, code: task.projectCode ?? "", active: false }) : null;
  const projectOptions = [
    { value: "", label: el.pending.noProject },
    ...(current ? [{ value: current.id, label: current.title, hint: current.code }] : []),
    ...(loaded ?? []).filter((p) => p.active && p.id !== task.projectId).map((p) => ({ value: p.id, label: p.title, hint: p.code })),
  ];

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={iconBtn} aria-label={el.pending.edit} title={el.pending.edit}>
        <Icon.pen size={18} />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={el.pending.editTitle}>
        <MutationForm mutation={editMutation} buildBody={recordFromFormData} onDone={done} className="flex flex-col gap-4 overflow-y-auto px-5 pb-5 pt-2 text-left">
          <Hidden task={task} />
          <Field label={kind === "TASK" ? el.pending.newTitle : el.pending.nextComments} required={kind === "TASK"}>
            <textarea name="title" className="input min-h-20" required={kind === "TASK"} defaultValue={task.title} />
          </Field>
          {kind === "TASK" ? (
            <Field label={el.pending.newDue} required>
              <DateInput name="date" required defaultValue={task.dueDate} ariaLabel={el.pending.newDue} />
            </Field>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Field label={el.pending.editDate} required>
                <DateInput name="date" required defaultValue={task.dueDate} ariaLabel={el.pending.editDate} />
              </Field>
              <Field label={el.pending.nextTime} required>
                <input name="time" type="time" className="input" required defaultValue={task.time ?? ""} />
              </Field>
            </div>
          )}
          <OwnerSelect />
          {task.doctorId &&
            (loaded ? (
              <Field label={el.pending.project}>
                <Select name="projectId" value={projectId} onChange={setProjectId} options={projectOptions} />
              </Field>
            ) : (
              // no list (yet) → no projectId posted → the server keeps the current project
              <p className="text-sm text-[var(--muted)]">{loadError ?? el.pending.editProjectsLoading}</p>
            ))}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
              Άκυρο
            </button>
            <MutationSubmit className="btn-primary">{el.pending.editSave}</MutationSubmit>
          </div>
        </MutationForm>
      </Modal>
    </>
  );
}

function DeleteTaskButton({ task, linked, onChanged }: { task: Task; linked?: boolean; onChanged?: (c: TaskChange) => void }) {
  const deleteMutation = useDeleteTaskMutation(task.doctorId, task.id);
  const [open, setOpen] = useState(false);
  const done = useDone(setOpen, "deleted", onChanged);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${iconBtn} text-danger-600`} aria-label={el.pending.delete} title={el.pending.delete}>
        <Icon.trash size={18} />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={el.pending.deleteTitle}>
        <MutationForm mutation={deleteMutation} buildBody={recordFromFormData} onDone={done} className="flex flex-col gap-4 px-5 pb-5 pt-2 text-left">
          <Hidden task={task} />
          <p className="font-medium text-slate-900 line-clamp-3">{task.title || el.timeline.kinds[task.kind ?? "TASK"]}</p>
          <p className="text-sm text-red-800">{el.pending.deleteWarn}</p>
          {linked && <p className="text-sm text-red-800">{el.pending.deleteLinkedWarn}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
              Άκυρο
            </button>
            <MutationSubmit className="btn-danger">{el.pending.deleteConfirm}</MutationSubmit>
          </div>
        </MutationForm>
      </Modal>
    </>
  );
}
