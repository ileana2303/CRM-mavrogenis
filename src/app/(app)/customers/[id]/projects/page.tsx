import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { getDoctor } from "@/server/services/customer-service";
import { listProjectSummaries } from "@/server/services/project-service";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";
import { PROJECT_SORT_FIELDS } from "@/server/domain/types";
import { parseSort } from "@/lib/sort";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions, customerProjectsQueryOptions } from "@/lib/query/options/customers";
import { ProjectsView } from "./projects-view";

export const metadata = { title: el.projects.title };

export default async function ProjectsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; deleted?: string; sort?: string; dir?: string }>;
}) {
  const { id } = await params;
  const { saved, deleted, sort: sortField, dir } = await searchParams;
  if (SOON.projectList) return <ComingSoon title={metadata.title} backHref={`/customers/${id}`} />;
  const sort = parseSort(PROJECT_SORT_FIELDS, sortField, dir);
  const basePath = `/customers/${id}/projects`;
  const [doctor, projectsEnvelope] = await Promise.all([getDoctor(id), listProjectSummaries(id, sort)]);
  if (!doctor) notFound();

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor))),
          qc.prefetchQuery(customerProjectsQueryOptions(id, sort, () => Promise.resolve(projectsEnvelope))),
        ]);
      }}
    >
      <ProjectsView id={id} sort={sort} basePath={basePath} />
    </QueryHydration>
  );
}