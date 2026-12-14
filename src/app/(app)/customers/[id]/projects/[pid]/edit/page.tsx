import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";
import { doctorFullName, getDoctor } from "@/server/services/customer-service";
import { getProjectDetail, projectLookups } from "@/server/services/project-service";
import { updateS1ProjectAction } from "../../actions";
import { ProjectForm } from "../../project-form";

export const metadata = { title: el.projects.editTitle };

/** «Επεξεργασία project»: the «Νέο Project» fields from getData PRJC → setData PRJC key with only the changes. */
export default async function EditProjectPage({ params }: { params: Promise<{ id: string; pid: string }> }) {
  const { id, pid } = await params;
  const back = `/customers/${id}/projects/${pid}`;
  if (SOON.projectDetail) return <ComingSoon title={metadata.title} backHref={back} />;
  const [doctor, project, lookups] = await Promise.all([getDoctor(id), getProjectDetail(pid), projectLookups()]);
  if (!doctor || !project || project.doctorId !== id) notFound();
  return (
    <ProjectForm
      doctorId={id}
      doctorName={doctorFullName(doctor)}
      lookups={lookups}
      project={project}
      action={updateS1ProjectAction}
      title={`${el.projects.editTitle} · ${project.title}`}
      cancelHref={back}
    />
  );
}
