import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, BackLink, DoctorLine, Empty, Notice, PageTitle } from "@/components/ui";
import { el } from "@/lib/i18n/el";
import { fmtDate } from "@/lib/format";
import { doctorFullName, getDoctor } from "@/server/services/customer-service";
import { listProjectSummaries } from "@/server/services/project-service";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";
import { SortTh } from "@/components/sort-th";
import { PROJECT_SORT_FIELDS, type ProjectSort, type ProjectSortField } from "@/server/domain/types";

export const metadata = { title: el.projects.title };

/**
 * A doctor's projects from api.crm.customers/projects (code, title, type, stage, active, dates). Value / offer date and the
 * row opens the project screen (getData PRJC _CRM_).
 */
export default async function ProjectsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; sort?: string; dir?: string }>;
}) {
  const { id } = await params;
  const { saved, sort: sortField, dir } = await searchParams;
  if (SOON.projectList) return <ComingSoon title={metadata.title} backHref={`/customers/${id}`} />;
  // only known columns reach SoftOne; anything else → no sort (SoftOne's default order)
  const sort: ProjectSort | undefined = PROJECT_SORT_FIELDS.includes(sortField as ProjectSortField)
    ? { field: sortField as ProjectSortField, dir: dir === "desc" ? "desc" : "asc" }
    : undefined;
  const basePath = `/customers/${id}/projects`;
  const [doctor, projects] = await Promise.all([getDoctor(id), listProjectSummaries(id, sort)]);
  if (!doctor) notFound();

  const stage = (p: (typeof projects)[number]) => (p.state.name ? <Badge tone="blue">{p.state.name}</Badge> : "—");
  // isActive = selectable in SoftOne (not open/closed): only a retired project gets a tag
  const retired = (active: boolean) => (active ? null : <Badge tone="gray">{el.projects.inactive}</Badge>);

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={`/customers/${id}`} />
      <PageTitle
        right={
          SOON.projectCreate ? null : (
            <Link href={`/customers/${id}/projects/new`} className="btn-primary">
              {el.projects.newProject}
            </Link>
          )
        }
      >
        {el.projects.title}
      </PageTitle>
      <DoctorLine name={doctorFullName(doctor)} />
      {saved && <Notice tone="green">{el.projects.created}</Notice>}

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
                  <SortTh field="name" current={sort} basePath={basePath}>{el.projects.project}</SortTh>
                  <SortTh field="prjCategory" current={sort} basePath={basePath}>{el.projects.type}</SortTh>
                  <SortTh field="prjState" current={sort} basePath={basePath}>{el.projects.stage}</SortTh>
                  <SortTh field="insDate" current={sort} basePath={basePath}>{el.projects.createdAt}</SortTh>
                  <SortTh field="updDate" current={sort} basePath={basePath}>{el.projects.updatedAt}</SortTh>
                </tr>
              </thead>
              <tbody>
                {projects.map((p, i) => (
                  <tr key={p.id}>
                    <td className="tabular-nums">{i + 1}</td>
                    <td>
                      {SOON.projectDetail ? (
                        <span className="font-medium">{p.title}</span>
                      ) : (
                        <Link href={`/customers/${id}/projects/${p.id}`} className="font-medium text-brand-700 hover:underline">
                          {p.title}
                        </Link>
                      )}{" "}
                      {retired(p.active)}
                      <span className="block text-xs text-[var(--muted)]">{p.code}</span>
                    </td>
                    <td>{p.category.name || "—"}</td>
                    <td>{stage(p)}</td>
                    <td>{fmtDate(p.createdAt)}</td>
                    <td>{fmtDate(p.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="md:hidden flex flex-col gap-3">
            {projects.map((p) => (
              <li key={p.id} className="card p-4 flex items-center gap-3 relative">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">
                    {SOON.projectDetail ? p.title : <Link href={`/customers/${id}/projects/${p.id}`} className="after:absolute after:inset-0">{p.title}</Link>}
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    {p.code} · {p.category.name || "—"} · {el.projects.updatedAt}: {fmtDate(p.updatedAt)}
                  </div>
                  {p.state.name && <div className="mt-1">{stage(p)}</div>}
                </div>
                {retired(p.active)}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
