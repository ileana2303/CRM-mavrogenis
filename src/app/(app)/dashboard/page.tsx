import { el } from "@/lib/i18n/el";
import { requireUser } from "@/server/auth/current-user";
import { listSalespeople } from "@/server/services/auth-service";
import { dailyReport, defaultRange } from "@/server/services/dashboard-service";
import { myDay } from "@/server/services/task-service";
import { QueryHydration } from "@/components/query-hydration";
import { dailyReportQueryOptions } from "@/lib/query/options/dashboard";
import { myDayQueryOptions } from "@/lib/query/options/tasks";
import { salespeopleQueryOptions } from "@/lib/query/options/salespeople";
import { listSalespeople as listSalespeopleTask } from "@/server/services/task-service";
import { DashboardView } from "./dashboard-view";

export const metadata = { title: el.daily.title };

type SP = { from?: string; to?: string; user?: string };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await requireUser();
  const sp = await searchParams;
  const def = defaultRange();
  const range = { from: sp.from || def.from, to: sp.to || def.to };
  const salespeople = session.role === "MANAGER" ? await listSalespeople() : [];
  const userId = session.role === "MANAGER" ? sp.user || salespeople[0]?.id || session.userId : session.userId;
  const ownDay = userId === session.userId;
  const qs = (() => {
    const p = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === "string" && !!e[1]));
    const s = p.toString();
    return s ? `?${s}` : "";
  })();

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(dailyReportQueryOptions(userId, range.from, range.to, () => dailyReport(userId, range))),
          qc.prefetchQuery(salespeopleQueryOptions(() => (session.role === "MANAGER" ? listSalespeopleTask() : Promise.resolve([])))),
          ...(ownDay ? [qc.prefetchQuery(myDayQueryOptions(() => myDay(session)))] : []),
        ]);
      }}
    >
      <DashboardView session={session} range={range} userId={userId} searchQs={qs} />
    </QueryHydration>
  );
}