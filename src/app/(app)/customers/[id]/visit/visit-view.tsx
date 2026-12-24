"use client";

import { DateInput } from "@/components/date-input";
import { BackLink, Card, DoctorLine, Empty, Field, PageTitle, optionsFrom } from "@/components/ui";
import { DictationTextarea } from "@/components/dictation-textarea";
import { el } from "@/lib/i18n/el";
import { Select } from "@/components/select";
import { fmtDate, doctorFullName } from "@/lib/format";
import { MutationForm, MutationSubmit } from "@/components/mutation-form";
import { useDoctorQuery, useVisitsQuery, useCustomerProjectsQuery } from "@/hooks/queries/customers";
import { useSaveVisitMutation } from "@/hooks/mutations/customers";
import { visitBodyFromFormData } from "@/lib/api/form-data";
import type { Visit } from "@/server/domain/types";
import { projectRowActive, projectRowCode, projectRowId, projectRowTitle } from "@/lib/project-list-row";

export function VisitView({ id }: { id: string }) {
  const { data: doctor } = useDoctorQuery(id);
  const { data: visitsRaw } = useVisitsQuery(id);
  const { data: projectsRaw } = useCustomerProjectsQuery(id);
  const saveVisit = useSaveVisitMutation(id);
  if (!doctor) return null;
  const visits = ((visitsRaw as { visits?: Visit[] } | undefined)?.visits ?? (Array.isArray(visitsRaw) ? visitsRaw : [])) as Visit[];
  const projectRows = ((projectsRaw as { data?: Record<string, unknown>[] } | undefined)?.data ?? []) as Record<string, unknown>[];
  const active = projectRows.filter((p) => projectRowActive(p));

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={`/customers/${id}`} />
      <PageTitle>{el.visit.title}</PageTitle>
      <DoctorLine name={doctorFullName(doctor)} />

      <MutationForm mutation={saveVisit} buildBody={visitBodyFromFormData} className="card p-4 flex flex-col gap-4">
        <Field label={el.visit.contactMethod}>
          <Select name="contactMethod" defaultValue="VISIT" options={optionsFrom(el.enums.visitContactMethod)} />
        </Field>
        <Field label={el.visit.topic}>
          <Select name="topic" defaultValue="GENERAL" options={optionsFrom(el.enums.visitTopic)} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label={el.visit.outcome}>
            <Select name="outcome" defaultValue="NONE" options={optionsFrom(el.enums.visitOutcome)} />
          </Field>
          <Field label={el.visit.nextDate} hint="ΗΗ / ΜΜ / ΕΕΕΕ">
            <DateInput name="nextActionDate" />
          </Field>
        </div>
        {active.length > 0 && (
          <Field label={el.projects.project}>
            <Select
              name="projectId"
              defaultValue=""
              options={[
                { value: "", label: el.app.none },
                ...active.map((p) => ({ value: projectRowId(p), label: projectRowTitle(p), hint: projectRowCode(p) })),
              ]}
            />
          </Field>
        )}
        <Field label={el.visit.comment}>
          <DictationTextarea name="comment" placeholder={el.visit.commentPlaceholder} rows={4} />
        </Field>
        <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
          <MutationSubmit name="intent" value="newProject" className="btn-secondary">
            {el.visit.newProject}
          </MutationSubmit>
          <MutationSubmit className="btn-primary">{el.app.save}</MutationSubmit>
        </div>
      </MutationForm>

      <Card title={el.visit.recent}>
        {visits.length === 0 ? (
          <Empty>—</Empty>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {visits.slice(0, 8).map((v) => (
              <li key={v.id} className="py-2.5 text-sm flex gap-3">
                <span className="w-20 shrink-0 tabular-nums text-[var(--muted)]">{fmtDate(v.date)}</span>
                <span className="min-w-0">
                  <span className="font-medium">
                    {el.enums.visitContactMethod[v.contactMethod]} · {el.enums.visitTopic[v.topic]} → {el.enums.visitOutcome[v.outcome]}
                  </span>
                  {v.comment && <span className="block text-[var(--muted)]">{v.comment}</span>}
                  {v.nextActionDate && (
                    <span className="block text-xs text-brand-700">
                      {el.visit.nextDate.replace("4. ", "")}: {fmtDate(v.nextActionDate)}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}