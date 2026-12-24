"use client";

import { BackLink, PageTitle } from "@/components/ui";
import { KpiGrid, PeriodForm } from "@/components/kpi-view";
import { el } from "@/lib/i18n/el";
import { defaultKpiPeriod } from "@/lib/kpi-period";
import { useKpisQuery } from "@/hooks/queries/misc";
import { useSalespeopleQuery } from "@/hooks/queries/salespeople";
import type { KpiPeriod, User } from "@/server/domain/types";
import type { Session } from "@/server/auth/session";

function personLabel(u: { fullName?: string; name?: string }) {
  return u.fullName ?? u.name ?? "—";
}

export function KpiPageView({
  session,
  period,
  userId,
  backHref,
  subtitle,
}: {
  session: Session;
  period: KpiPeriod;
  userId: string;
  backHref: string;
  subtitle?: React.ReactNode;
}) {
  const manager = session.role === "MANAGER";
  const { data: salespeople } = useSalespeopleQuery();
  const people = manager ? (salespeople ?? []) : undefined;
  const { data: kpis } = useKpisQuery(userId, period);
  const def = defaultKpiPeriod();
  const years = [def.year - 2, def.year - 1, def.year];
  const match = people?.find((u) => u.id === userId);
  const who = match ? personLabel(match) : session.fullName;

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={backHref} />
      <PageTitle>{el.kpis.title}</PageTitle>
      <p className="text-sm text-[var(--muted)] -mt-2">
        {el.kpis.salesperson}: <span className="font-semibold text-[var(--text)]">{who}</span>
        {subtitle}
      </p>
      <PeriodForm
        period={period}
        salespeople={people?.map((u) => ({ id: u.id, fullName: personLabel(u) }) as User)}
        selectedUser={userId}
        years={years}
      />
      {kpis && <KpiGrid kpis={kpis} />}
    </div>
  );
}