import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { doctorFullName, getDoctor } from "@/server/services/customer-service";
import { projectLookups } from "@/server/services/project-service";
import { createS1ProjectAction } from "../actions";
import { ProjectForm } from "../project-form";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";

export const metadata = { title: el.projects.newTitle };

/**
 * «Νέο Project» → PRJC in SoftOne (NAME, TRDR, PRJCATEGORY, PRJSTATE, CCCMTRMARKS, REMARKS, SALESMAN = logged-in PRSN).
 * Offer lines / «Αίτημα Προσφοράς» come with the offer step (SALDOC 7015), not here.
 */
export default async function NewProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ then?: string }>;
}) {
  const { id } = await params;
  const { then } = await searchParams;
  const thenOffer = then === "offer";
  const cancelHref = thenOffer ? `/customers/${id}/offers` : `/customers/${id}/projects`;
  if (SOON.projectCreate) return <ComingSoon title={metadata.title} backHref={cancelHref} />;
  const [doctor, lookups] = await Promise.all([getDoctor(id), projectLookups()]);
  if (!doctor) notFound();

  return (
    <ProjectForm
      doctorId={id}
      doctorName={doctorFullName(doctor)}
      lookups={lookups}
      action={createS1ProjectAction}
      title={el.projects.newTitle}
      cancelHref={cancelHref}
      thenOffer={thenOffer}
    />
  );
}
