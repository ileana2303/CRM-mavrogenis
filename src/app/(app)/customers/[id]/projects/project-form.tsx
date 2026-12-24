import Link from "next/link";
import { BackLink, DoctorLine, Field, PageTitle } from "@/components/ui";
import { ActionForm, type ActionResult } from "@/components/action-form";
import { el } from "@/lib/i18n/el";
import { DictationTextarea } from "@/components/dictation-textarea";
import { Select } from "@/components/select";
import { MarkPicker } from "@/components/mark-picker";
import type { MachineRef, ProjectDetail, ProjectLookups } from "@/server/domain/types";

/** the selectable entries, plus the project's current one even when SoftOne no longer offers it */
function withCurrent(list: MachineRef[], current: { id?: string; name?: string }) {
  const options = list.map((x) => ({ value: x.id, label: x.name }));
  if (current.id && !list.some((x) => x.id === current.id)) options.unshift({ value: current.id, label: current.name ?? `#${current.id}` });
  return options;
}

/**
 * «Νέο Project» and «Επεξεργασία project»: NAME, PRJCATEGORY, PRJSTATE, CCCMTRMARKS (MTRCOMPANY), REMARKS.
 * With `project` the fields start from SoftOne's values and the action sends only what changed.
 */
export function ProjectForm({
  doctorId,
  doctorName,
  lookups,
  project,
  action,
  title,
  cancelHref,
  thenOffer,
}: {
  doctorId: string;
  doctorName: string;
  lookups: ProjectLookups;
  project?: ProjectDetail;
  action: (fd: FormData) => Promise<ActionResult>;
  title: string;
  cancelHref: string;
  /** «Νέο project (και μετά η προσφορά)» from the offers list – after save, open offer on this project */
  thenOffer?: boolean;
}) {
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <input type="hidden" name="doctorId" value={doctorId} />
      {thenOffer && <input type="hidden" name="then" value="offer" />}
      {project && <input type="hidden" name="projectId" value={project.id} />}
      <BackLink href={cancelHref} />
      <PageTitle
        right={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {/* on a phone «‹ Πίσω» above already cancels */}
            <Link href={cancelHref} className="btn-ghost hidden sm:inline-flex">
              {el.app.cancel}
            </Link>
            <button className="btn-primary">{el.app.save}</button>
          </div>
        }
      >
        {title}
      </PageTitle>
      <DoctorLine name={doctorName} />

      <div className="card p-4 grid gap-4 sm:grid-cols-2">
        <Field label={el.projects.titleField} required className="sm:col-span-2">
          <input name="title" className="input" required maxLength={128} defaultValue={project?.title} placeholder={el.projects.titlePlaceholder} />
        </Field>
        <Field label={el.projects.type} required>
          <Select
            name="categoryId"
            defaultValue={project?.category.id ?? ""}
            placeholder={el.customer.rankSelect}
            options={withCurrent(lookups.categories, project?.category ?? {})}
          />
        </Field>
        <Field label={el.projects.stage} required>
          <Select name="stateId" defaultValue={project?.state.id ?? lookups.states[0]?.id ?? ""} options={withCurrent(lookups.states, project?.state ?? {})} />
        </Field>
        {/* not a Field (<label>): a tap on it would hit the first chip's remove button */}
        <div className="sm:col-span-2">
          <span className="label">{el.projects.marks}</span>
          <MarkPicker options={lookups.companies} defaultValue={project?.marks} />
        </div>
        <Field label={el.projects.notesField} className="sm:col-span-2">
          <DictationTextarea name="notes" rows={4} defaultValue={project?.notes} placeholder={el.projects.notesPlaceholder} />
        </Field>
      </div>
    </ActionForm>
  );
}
