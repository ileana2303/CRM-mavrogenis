import { notFound } from "next/navigation";
import { BackLink, Field, Notice, PageTitle } from "@/components/ui";
import { el } from "@/lib/i18n/el";
import { Select } from "@/components/select";
import { fmtDate, fmtEur } from "@/lib/format";
import { doctorFullName, getDoctor } from "@/server/services/customer-service";
import { getProject } from "@/server/services/project-service";
import { CloseProjectClient } from "./close-client";
import { CloseProjectSubmitButton } from "@/components/mutation-submit-buttons";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";

export const metadata = { title: el.close.title };

export default async function ClosePage({
  params,
}: {
  params: Promise<{ id: string; pid: string }>;
}) {
  const { id, pid } = await params;
  if (SOON.projects)
    return <ComingSoon title={metadata.title} backHref={`/customers/${id}`} />;
  const [doctor, project] = await Promise.all([getDoctor(id), getProject(pid)]);
  if (!doctor || !project) notFound();
  const back = `/customers/${id}/projects/${pid}`;

  return (
    <CloseProjectClient
      doctorId={id}
      projectId={pid}
      className="flex flex-col gap-4"
    >
      <BackLink href={back} />
      <PageTitle>{el.close.title}</PageTitle>

      <div className="card p-4 text-sm flex flex-col gap-1">
        <div>
          {el.projects.project}: <b>{project.title}</b> •{" "}
          {el.customer.doctorPrefix}: <b>{doctorFullName(doctor)}</b> •{" "}
          {el.projects.projectCode}: <b className="font-mono">{project.code}</b>
        </div>
        <div className="text-[var(--muted)]">
          {el.projects.lastOffer}: {fmtDate(project.lastOfferDate)} |{" "}
          {el.close.value}: {fmtEur(project.value, true)} | {el.projects.status}
          :{" "}
          {project.status === "ACTIVE"
            ? el.close.statusActive
            : el.close.statusDone}
        </div>
      </div>

      {project.status === "CLOSED" && (
        <Notice tone="blue">{el.projects.closed}</Notice>
      )}

      <div className="flex flex-col gap-2">
        {project.lines.map((l) => (
          <div
            key={l.lineNo}
            className="card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-[var(--muted)]">
                  {el.projects.no} {l.lineNo} · {el.projects.productCode}
                </span>
                <div className="font-mono font-semibold">{l.productCode}</div>
              </div>
              <div className="text-right">
                <span className="text-xs text-[var(--muted)]">
                  {el.close.value}
                </span>
                <div className="font-bold tabular-nums">
                  {fmtEur(l.offerPrice, true)}
                </div>
              </div>
            </div>
            <Field label={el.close.closing}>
              <Select
                name={`won_${l.lineNo}`}
                defaultValue={l.won === true ? "YES" : "NO"}
                options={[
                  { value: "YES", label: el.app.yes },
                  { value: "NO", label: el.app.no },
                ]}
              />
            </Field>
            <Field label={el.close.competitor}>
              <input
                name={`competitor_${l.lineNo}`}
                className="input"
                defaultValue={l.competitor ?? ""}
                placeholder="OMMALITE"
              />
            </Field>
            <Field label={el.close.competitorModel}>
              <input
                name={`competitorModel_${l.lineNo}`}
                className="input"
                defaultValue={l.competitorModel ?? ""}
                placeholder="Ultra"
              />
            </Field>
            <Field label={el.close.competitorPrice}>
              <input
                name={`competitorPrice_${l.lineNo}`}
                type="number"
                min={0}
                step="0.01"
                className="input"
                defaultValue={l.competitorPrice ?? ""}
                placeholder="32000"
              />
            </Field>
            <Field
              label={el.close.comments}
              className="sm:col-span-2 lg:col-span-4"
            >
              <input
                name={`comments_${l.lineNo}`}
                className="input"
                defaultValue={l.closeComments ?? ""}
                placeholder="Του έδωσε και εγγύηση 5 έτη"
              />
            </Field>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <CloseProjectSubmitButton />
      </div>
    </CloseProjectClient>
  );
}
