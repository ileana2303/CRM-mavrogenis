import { notFound } from "next/navigation";
import { NewOfferForm } from "@/components/new-offer-form";
import { el } from "@/lib/i18n/el";
import { getDoctor } from "@/server/services/customer-service";
import { getOfferEnvelope } from "@/server/services/offer-service";
import { offerClipboardFromS1Row } from "@/lib/offer-clipboard";
import { offerRowEditable, offerRowProjectId } from "@/lib/offer-list-row";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions } from "@/lib/query/options/customers";
import { projectQueryOptions } from "@/lib/query/options/projects";

export const metadata = { title: el.offers.editOffer };

export default async function EditCustomerOfferPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; findoc: string }>;
  searchParams: Promise<{ back?: string }>;
}) {
  const { id, findoc } = await params;
  const sp = await searchParams;
  const backDefault = `/customers/${id}/offers`;
  const back = sp.back?.startsWith("/") ? sp.back : backDefault;
  if (SOON.projectOffer) return <ComingSoon title={metadata.title} backHref={back} />;
  if (!/^\d+$/.test(findoc)) notFound();

  const [doctor, envelope] = await Promise.all([getDoctor(id), getOfferEnvelope(findoc)]);
  const row = envelope.data?.[0] as Record<string, unknown> | undefined;
  if (!doctor || !row || !offerRowEditable(row)) notFound();

  const initial = offerClipboardFromS1Row(row as Parameters<typeof offerClipboardFromS1Row>[0], id);
  if (!initial) notFound();

  const projectId = offerRowProjectId(row);

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor)));
        if (projectId) {
          await qc.prefetchQuery(projectQueryOptions(projectId, true));
        }
      }}
    >
      <NewOfferForm
        doctorId={id}
        projectId={projectId}
        offerId={findoc}
        backHref={back}
        initialComments={initial.comments}
        initialLines={initial.lines}
      />
    </QueryHydration>
  );
}