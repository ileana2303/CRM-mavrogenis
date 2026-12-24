import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { getDoctor } from "@/server/services/customer-service";
import { listVisits } from "@/server/services/visit-service";
import { listProjectSummaries } from "@/server/services/project-service";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions, visitsQueryOptions, customerProjectsQueryOptions } from "@/lib/query/options/customers";
import { VisitView } from "./visit-view";

export const metadata = { title: el.visit.title };

export default async function VisitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (SOON.visits) return <ComingSoon title={metadata.title} backHref={`/customers/${id}`} />;
  const doctor = await getDoctor(id);
  if (!doctor) notFound();
  const [visits, projectsEnvelope] = await Promise.all([listVisits(id), listProjectSummaries(id)]);

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor))),
          qc.prefetchQuery(visitsQueryOptions(id, () => Promise.resolve({ visits }))),
          qc.prefetchQuery(customerProjectsQueryOptions(id, undefined, () => Promise.resolve(projectsEnvelope))),
        ]);
      }}
    >
      <VisitView id={id} />
    </QueryHydration>
  );
}