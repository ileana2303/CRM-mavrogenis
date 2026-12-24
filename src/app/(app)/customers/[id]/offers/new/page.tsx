import { notFound } from "next/navigation";
import { NewOfferForm } from "@/components/new-offer-form";
import { el } from "@/lib/i18n/el";
import { getDoctor } from "@/server/services/customer-service";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions } from "@/lib/query/options/customers";

export const metadata = { title: el.projects.newOffer };

/**
 * «Νέα προσφορά» without a project, from the customer's offers list → setData SALDOC form _CRM_: SERIES = S1_OFFER_SERIES,
 * TRDR = the doctor, SALESMAN = session PRSN, no PRJC. Same form and SoftOne `calculate` as the project offer.
 */
export default async function NewCustomerOfferPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ fromTask?: string; fromKind?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const fromTask =
    sp.fromTask && /^\d+$/.test(sp.fromTask) && ["TASK", "CALL", "EMAIL", "MEETING"].includes(sp.fromKind ?? "TASK")
      ? { id: sp.fromTask, kind: sp.fromKind ?? "TASK" }
      : undefined;
  const back = `/customers/${id}/offers`;
  if (SOON.projectOffer) return <ComingSoon title={metadata.title} backHref={back} />;
  const doctor = await getDoctor(id);
  if (!doctor) notFound();
  return (
    <QueryHydration prefetch={async (qc) => qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor)))}>
      <NewOfferForm doctorId={id} projectId="" backHref={back} fromTask={fromTask} />
    </QueryHydration>
  );
}