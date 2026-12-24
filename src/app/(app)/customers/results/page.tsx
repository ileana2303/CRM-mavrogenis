import { el } from "@/lib/i18n/el";
import { doctorFullName, searchDoctors } from "@/server/services/customer-service";
import { QueryHydration } from "@/components/query-hydration";
import { customerResultsQueryOptions } from "@/lib/query/options/customers";
import { ResultsView } from "./results-view";

export const metadata = { title: el.customer.results };

type SP = { q?: string; firstName?: string; lastName?: string; afm?: string; mobile?: string };

export default async function ResultsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const q = await searchParams;
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
  const params = q as Parameters<typeof searchDoctors>[0];

  return (
    <QueryHydration
      prefetch={async (qc) => {
        const hasFilter = ["q", "firstName", "lastName", "afm", "mobile"].some((k) => (String((q as Record<string, string>)[k] ?? "")).trim());
        if (hasFilter) {
          await qc.prefetchQuery(
            customerResultsQueryOptions(params, async () => {
              const rows = await searchDoctors(params);
              return { results: rows.map((doctor) => ({ doctor, name: doctorFullName(doctor) })) };
            }),
          );
        }
      }}
    >
      <ResultsView q={params} qs={qs} />
    </QueryHydration>
  );
}