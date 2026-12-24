import { cookies } from "next/headers";
import { AppShell } from "@/components/app-shell";
import { MeIdProvider } from "@/components/owner-select";
import { QueryHydration } from "@/components/query-hydration";
import { LAST_DOCTOR_COOKIE, SIDEBAR_COOKIE } from "@/lib/constants";
import { salespeopleQueryOptions } from "@/lib/query/options/salespeople";
import { requireUser } from "@/server/auth/current-user";
import { listSalespeople } from "@/server/services/task-service";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();
  const jar = await cookies();
  const saved = jar.get(SIDEBAR_COOKIE)?.value;
  const initialCollapsed = saved === "collapsed" ? true : saved === "expanded" ? false : null;
  const lastDoctorId = jar.get(LAST_DOCTOR_COOKIE)?.value ?? null;
  return (
    <QueryHydration prefetch={async (qc) => qc.prefetchQuery(salespeopleQueryOptions(() => listSalespeople()))}>
      <MeIdProvider meId={session.s1Prsn ?? session.userId}>
        <AppShell session={session} initialCollapsed={initialCollapsed} lastDoctorId={lastDoctorId}>
          {children}
        </AppShell>
      </MeIdProvider>
    </QueryHydration>
  );
}