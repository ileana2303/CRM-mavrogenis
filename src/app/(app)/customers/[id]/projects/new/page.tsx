import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { getDoctor } from "@/server/services/customer-service";
import { projectLookups } from "@/server/services/project-service";
import { ProjectForm } from "../project-form";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions } from "@/lib/query/options/customers";
import { projectLookupsQueryOptions } from "@/lib/query/options/projects";

export const metadata = { title: el.projects.newTitle };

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
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor))),
          qc.prefetchQuery(projectLookupsQueryOptions(() => Promise.resolve(lookups))),
        ]);
      }}
    >
      <ProjectForm doctorId={id} title={el.projects.newTitle} cancelHref={cancelHref} thenOffer={thenOffer} />
    </QueryHydration>
  );
}