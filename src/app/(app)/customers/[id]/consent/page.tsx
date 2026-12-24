import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { getDoctor, getConsent } from "@/server/services/customer-service";
import { userName } from "@/server/services/auth-service";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions, consentQueryOptions } from "@/lib/query/options/customers";
import { ConsentView } from "./consent-view";

export const metadata = { title: el.consent.title };

export default async function ConsentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const doctor = await getDoctor(id);
  if (!doctor) notFound();
  const existing = await getConsent(id);
  const signedBy = existing?.byUserId ? await userName(existing.byUserId) : null;

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor))),
          qc.prefetchQuery(consentQueryOptions(id, async () => ({ consent: existing, signedBy }))),
        ]);
      }}
    >
      <ConsentView id={id} />
    </QueryHydration>
  );
}