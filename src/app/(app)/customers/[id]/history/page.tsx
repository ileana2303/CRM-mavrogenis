import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { doctorHistory, getDoctor } from "@/server/services/customer-service";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions, historyQueryOptions } from "@/lib/query/options/customers";
import { HistoryView } from "./history-view";

export const metadata = { title: el.history.title };

export default async function HistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (SOON.history) return <ComingSoon title={metadata.title} backHref={`/customers/${id}`} />;
  const doctor = await getDoctor(id);
  if (!doctor) notFound();
  const history = await doctorHistory(id);

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor))),
          qc.prefetchQuery(historyQueryOptions(id, () => Promise.resolve(history))),
        ]);
      }}
    >
      <HistoryView id={id} />
    </QueryHydration>
  );
}