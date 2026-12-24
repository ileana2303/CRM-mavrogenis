import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { getDoctor } from "@/server/services/customer-service";
import { listOffersForDoctor } from "@/server/services/offer-service";
import { listProjectSummaries } from "@/server/services/project-service";
import { SOON } from "@/lib/features";
import { safeDashboardBackHref } from "@/lib/timeline-search-return";
import { parseSort } from "@/lib/sort";
import { OFFER_SORT_FIELDS } from "@/server/domain/types";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions, customerOffersQueryOptions, customerProjectsQueryOptions } from "@/lib/query/options/customers";
import { OffersView } from "./offers-view";

export const metadata = { title: el.offers.title };

export default async function OffersPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; task?: string; back?: string; sort?: string; dir?: string }> }) {
  const { id } = await params;
  const { saved, task, back, sort: sortField, dir } = await searchParams;
  const sort = parseSort(OFFER_SORT_FIELDS, sortField, dir);
  const sortProps = { current: sort, basePath: `/customers/${id}/offers`, keep: { back } };
  const backHref = safeDashboardBackHref(back) ?? `/customers/${id}`;
  const doctor = await getDoctor(id);
  if (!doctor) notFound();
  const [offersEnvelope, projectsEnvelope] = await Promise.all([
    listOffersForDoctor(id, sort),
    SOON.projectOffer ? Promise.resolve({ success: true, data: [] as Record<string, unknown>[] }) : listProjectSummaries(id),
  ]);

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor))),
          qc.prefetchQuery(customerOffersQueryOptions(id, sort, () => Promise.resolve(offersEnvelope))),
          ...(SOON.projectOffer
            ? []
            : [qc.prefetchQuery(customerProjectsQueryOptions(id, undefined, () => Promise.resolve(projectsEnvelope)))]),
        ]);
      }}
    >
      <OffersView id={id} sort={sort} sortProps={sortProps} backHref={backHref} />
    </QueryHydration>
  );
}