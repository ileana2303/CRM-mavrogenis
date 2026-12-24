"use client";

import { useState } from "react";
import { DateInput } from "./date-input";
import { el } from "@/lib/i18n/el";
import { athensDate } from "@/lib/athens";
import { MutationForm, MutationSubmit } from "./mutation-form";
import { Modal } from "./modal";
import { Field } from "./ui";
import { Select, type SelectOption } from "./select";
import { OwnerSelect } from "./owner-select";
import { TrnDateField } from "./trn-date-field";
import { useAddTaskMutation } from "@/hooks/mutations/customers";
import { addTaskBodyFromFormData } from "@/lib/api/form-data";

/** «+ Νέα εκκρεμότητα» at the top right of the pending page: title, due date, optional project in a modal → SOTASK. */
export function NewTaskButton({ doctorId, projects }: { doctorId: string; projects: SelectOption[] }) {
  const [open, setOpen] = useState(false);
  const mutation = useAddTaskMutation(doctorId);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-secondary whitespace-nowrap">
        {el.pending.add}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={el.pending.addTitle}>
        <MutationForm
          mutation={mutation}
          buildBody={addTaskBodyFromFormData}
          onDone={() => setOpen(false)}
          className="flex flex-col gap-4 overflow-y-auto px-5 pb-5 pt-2 text-left"
        >
          <TrnDateField />
          <Field label={el.pending.newTitle} required>
            <input name="title" className="input" required autoFocus placeholder="Αποστολή προσφοράς OCT" />
          </Field>
          <Field label={el.pending.newDue} required>
            <DateInput name="dueDate" required defaultValue={athensDate()} ariaLabel={el.pending.newDue} />
          </Field>
          <OwnerSelect />
          {projects.length > 0 && (
            <Field label={el.pending.project}>
              <Select name="projectId" defaultValue="" options={[{ value: "", label: el.pending.noProject }, ...projects]} />
            </Field>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
              Άκυρο
            </button>
            <MutationSubmit className="btn-primary">{el.pending.addSave}</MutationSubmit>
          </div>
        </MutationForm>
      </Modal>
    </>
  );
}