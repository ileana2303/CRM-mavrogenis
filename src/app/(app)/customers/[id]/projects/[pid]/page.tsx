import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { getDoctor } from "@/server/services/customer-service";
import { getProjectDetail, projectLookups } from "@/server/services/project-service";
import { SOON } from "@/lib/features";
import { safeAppBackHref } from "@/lib/timeline-search-return";
import { ComingSoon } from "@/components/coming-soon";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions } from "@/lib/query/options/customers";
import { projectLookupsQueryOptions, projectQueryOptions } from "@/lib/query/options/projects";
import { ProjectDetailView } from "./project-detail-view";

export const metadata = { title: el.projects.view };

export default async function ProjectViewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; pid: string }>;
  searchParams: Promise<{ saved?: string; stage?: string; task?: string; back?: string }>;
}) {
  const { id, pid } = await params;
  const { saved, stage, task, back } = await searchParams;
  const backHref = safeAppBackHref(back) ?? `/customers/${id}/projects`;
  if (SOON.projectDetail) return <ComingSoon title={metadata.title} backHref={`/customers/${id}/projects`} />;
  const [doctor, project, lookups] = await Promise.all([getDoctor(id), getProjectDetail(pid), projectLookups()]);
  if (!doctor || !project || project.doctorId !== id) notFound();

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor))),
          qc.prefetchQuery(projectLookupsQueryOptions(() => Promise.resolve(lookups))),
          qc.prefetchQuery(projectQueryOptions(pid, true, () => Promise.resolve(project))),
        ]);
      }}
    >
      <ProjectDetailView id={id} pid={pid} backHref={backHref} />
    </QueryHydration>
  );
}