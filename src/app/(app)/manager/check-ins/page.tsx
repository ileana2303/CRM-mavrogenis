import { el } from "@/lib/i18n/el";
import { todayIso } from "@/lib/format";
import { athensDatePlus } from "@/lib/athens";
import { requireUser } from "@/server/auth/current-user";
import { listSalespeople } from "@/server/services/auth-service";
import { listCheckIns } from "@/server/services/checkin-service";
import { defaultPeriod, kpisFor } from "@/server/services/kpi-service";
import { SOON } from "@/lib/features";
import { ComingSoon } from "@/components/coming-soon";
import { QueryHydration } from "@/components/query-hydration";
import { salespeopleQueryOptions } from "@/lib/query/options/salespeople";
import { checkInsQueryOptions, kpisQueryOptions } from "@/lib/query/options/misc";
import { ManagerCheckInsView } from "./manager-check-ins-view";

export const metadata = { title: el.managerArea.checkIns };

type SP = { from?: string; to?: string; user?: string };

export default async function CheckInsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireUser(["MANAGER"]);
  if (SOON.checkInLog) return <ComingSoon title={metadata.title} />;
  const sp = await searchParams;
  const range = { from: sp.from || athensDatePlus(-7), to: sp.to || todayIso() };
  const userFilter = sp.user || undefined;
  const salespeople = await listSalespeople();
  const checkIns = await listCheckIns(range, userFilter);
  const period = defaultPeriod();

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(
            salespeopleQueryOptions(() =>
              Promise.resolve(salespeople.map((u) => ({ id: u.id, code: u.salesPersonCode ?? "", name: u.fullName }))),
            ),
          ),
          qc.prefetchQuery(checkInsQueryOptions(range.from, range.to, userFilter, () => Promise.resolve({ checkIns }))),
          ...salespeople.map((u) => qc.prefetchQuery(kpisQueryOptions(u.id, period, () => kpisFor(u.id, period)))),
        ]);
      }}
    >
      <ManagerCheckInsView range={range} userFilter={userFilter} />
    </QueryHydration>
  );
}