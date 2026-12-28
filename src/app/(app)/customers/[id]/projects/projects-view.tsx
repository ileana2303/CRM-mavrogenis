"use client";

import Link from "next/link";
import { Badge, BackLink, DoctorLine, Empty, PageTitle } from "@/components/ui";
import { el } from "@/lib/i18n/el";
import { fmtDate, doctorFullName } from "@/lib/format";
import { SOON } from "@/lib/features";
import { SortTh } from "@/components/sort-th";
import type { ProjectSort } from "@/server/domain/types";
import {
  projectRowActive,
  projectRowCategoryName,
  projectRowCode,
  projectRowCreatedAt,
  projectRowId,
  projectRowStateId,
  projectRowStateName,
  projectRowTitle,
  projectRowUpdatedAt,
} from "@/lib/project-list-row";
import {
  useDoctorQuery,
  useCustomerProjectsQuery,
} from "@/hooks/queries/customers";
import { DeleteProjectButton } from "@/components/delete-project-button";

export function ProjectsView({
  id,
  sort,
  basePath,
}: {
  id: string;
  sort?: ProjectSort;
  basePath: string;
}) {
  const { data: doctor } = useDoctorQuery(id);
  const { data } = useCustomerProjectsQuery(id, sort);
  const projects = ((data as { data?: Record<string, unknown>[] } | undefined)
    ?.data ?? []) as Record<string, unknown>[];

  const stage = (p: Record<string, unknown>) => {
    const name = projectRowStateName(p) ?? projectRowStateId(p);
    return name ? <Badge tone="blue">{name}</Badge> : "—";
  };
  const retired = (active: boolean) =>
    active ? null : <Badge tone="gray">{el.projects.inactive}</Badge>;

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={`/customers/${id}`} />
      <PageTitle
        right={
          SOON.projectCreate ? null : (
            <Link
              href={`/customers/${id}/projects/new`}
              className="btn-primary"
            >
              {el.projects.newProject}
            </Link>
          )
        }
      >
        {el.projects.title}
      </PageTitle>
      {doctor && <DoctorLine name={doctorFullName(doctor)} />}
      {projects.length === 0 ? (
        <div className="card">
          <Empty>{el.projects.empty}</Empty>
        </div>
      ) : (
        <>
          <div className="hidden md:block card overflow-hidden">
            <table className="table">
              <thead>
                <tr>
                  <th className="w-12">{el.projects.no}</th>
                  <SortTh field="name" current={sort} basePath={basePath}>
                    {el.projects.project}
                  </SortTh>
                  <SortTh
                    field="prjCategory"
                    current={sort}
                    basePath={basePath}
                  >
                    {el.projects.type}
                  </SortTh>
                  <SortTh field="prjState" current={sort} basePath={basePath}>
                    {el.projects.stage}
                  </SortTh>
                  <SortTh field="insDate" current={sort} basePath={basePath}>
                    {el.projects.createdAt}
                  </SortTh>
                  <SortTh field="updDate" current={sort} basePath={basePath}>
                    {el.projects.updatedAt}
                  </SortTh>
                  <th className="w-12 text-center">
                    <span className="sr-only">{el.projects.delete}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p, i) => {
                  const pid = projectRowId(p);
                  const active = projectRowActive(p);
                  return (
                    <tr key={pid || i}>
                      <td className="tabular-nums">{i + 1}</td>
                      <td>
                        {SOON.projectDetail ? (
                          <span className="font-medium">
                            {projectRowTitle(p)}
                          </span>
                        ) : (
                          <Link
                            href={`/customers/${id}/projects/${pid}`}
                            className="font-medium text-brand-700 hover:underline"
                          >
                            {projectRowTitle(p)}
                          </Link>
                        )}{" "}
                        {retired(active)}
                        <span className="block text-xs text-[var(--muted)]">
                          {projectRowCode(p)}
                        </span>
                      </td>
                      <td>{projectRowCategoryName(p) || "—"}</td>
                      <td>{stage(p)}</td>
                      <td>{fmtDate(projectRowCreatedAt(p))}</td>
                      <td>{fmtDate(projectRowUpdatedAt(p))}</td>
                      <td className="text-center">
                        {pid ? (
                          <DeleteProjectButton
                            doctorId={id}
                            projectId={pid}
                            title={
                              projectRowTitle(p) || projectRowCode(p) || pid
                            }
                            onDeleted={() => undefined}
                          />
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ul className="md:hidden flex flex-col gap-2">
            {projects.map((p) => {
              const pid = projectRowId(p);
              const active = projectRowActive(p);
              return (
                <li
                  key={pid}
                  className="card p-4 flex items-center gap-3 relative"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">
                      {SOON.projectDetail ? (
                        projectRowTitle(p)
                      ) : (
                        <Link
                          href={`/customers/${id}/projects/${pid}`}
                          className="after:absolute after:inset-0"
                        >
                          {projectRowTitle(p)}
                        </Link>
                      )}
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {projectRowCode(p)} · {projectRowCategoryName(p) || "—"} ·{" "}
                      {el.projects.updatedAt}: {fmtDate(projectRowUpdatedAt(p))}
                    </div>
                    {(projectRowStateName(p) ?? projectRowStateId(p)) && (
                      <div className="mt-1">{stage(p)}</div>
                    )}
                  </div>
                  {retired(active)}
                  {pid ? (
                    <DeleteProjectButton
                      doctorId={id}
                      projectId={pid}
                      title={projectRowTitle(p) || projectRowCode(p) || pid}
                      className="relative z-10 btn-ghost min-h-9 min-w-9 px-2 text-sm text-danger-600 shrink-0"
                      onDeleted={() => undefined}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
