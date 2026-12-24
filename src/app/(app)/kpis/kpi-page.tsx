import { requireUser } from "@/server/auth/current-user";
import { listSalespeople } from "@/server/services/auth-service";
import { defaultPeriod, kpisFor } from "@/server/services/kpi-service";
import { QueryHydration } from "@/components/query-hydration";
import { kpisQueryOptions } from "@/lib/query/options/misc";
import { salespeopleQueryOptions } from "@/lib/query/options/salespeople";
import { KpiPageView } from "./kpi-page-view";

export type KpiSearch = { year?: string; month?: string; user?: string };

/** Shared by /kpis and /customers/[id]/kpis (slide 22). */
export async function KpiPage({
  searchParams,
  backHref,
  subtitle,
}: {
  searchParams: KpiSearch;
  backHref: string;
  subtitle?: React.ReactNode;
}) {
  const session = await requireUser();
  const def = defaultPeriod();
  const period = {
    year: Number(searchParams.year) || def.year,
    month: searchParams.month === undefined || searchParams.month === "" ? def.month : Number(searchParams.month) || 0,
  };
  const salespeople = session.role === "MANAGER" ? await listSalespeople() : undefined;
  const userId = salespeople ? searchParams.user || salespeople[0]?.id || session.userId : session.userId;
  const kpis = await kpisFor(userId, period);

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await qc.prefetchQuery(kpisQueryOptions(userId, period, () => Promise.resolve(kpis)));
        if (salespeople) {
          await qc.prefetchQuery(
            salespeopleQueryOptions(() =>
              Promise.resolve(salespeople.map((u) => ({ id: u.id, code: u.salesPersonCode ?? "", name: u.fullName }))),
            ),
          );
        }
      }}
    >
      <KpiPageView session={session} period={period} userId={userId} backHref={backHref} subtitle={subtitle} />
    </QueryHydration>
  );
}