import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";
import { getDoctor } from "@/server/services/customer-service";
import { getProjectDetail, projectLookups } from "@/server/services/project-service";
import { ProjectForm } from "../../project-form";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions } from "@/lib/query/options/customers";
import { projectLookupsQueryOptions, projectQueryOptions } from "@/lib/query/options/projects";

export const metadata = { title: el.projects.editTitle };

export default async function EditProjectPage({ params }: { params: Promise<{ id: string; pid: string }> }) {
  const { id, pid } = await params;
  const back = `/customers/${id}/projects/${pid}`;
  if (SOON.projectDetail) return <ComingSoon title={metadata.title} backHref={back} />;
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
      <ProjectForm doctorId={id} projectId={pid} title={`${el.projects.editTitle} · ${project.title}`} cancelHref={back} />
    </QueryHydration>
  );
}