"use client";

import Link from "next/link";
import { useQueries } from "@tanstack/react-query";
import { DateInput } from "@/components/date-input";
import { Badge, Card, Empty, PageTitle } from "@/components/ui";
import { el } from "@/lib/i18n/el";
import { Select } from "@/components/select";
import { fmtDate, fmtDuration, fmtTime, fmtEur, fmtPct, doctorFullName } from "@/lib/format";
import { defaultKpiPeriod } from "@/lib/kpi-period";
import { useSalespeopleQuery } from "@/hooks/queries/salespeople";
import { kpisQueryOptions, useCheckInsQuery } from "@/hooks/queries/misc";

function personLabel(u: { fullName?: string; name?: string }) {
  return u.fullName ?? u.name ?? "—";
}

type EnrichedCheckIn = {
  id: string;
  arrivedAt: string;
  departedAt?: string | null;
  arriveLat?: number | null;
  arriveLng?: number | null;
  doctor: { id: string; firstName: string; lastName: string; city?: string } | null;
  user: { fullName: string } | null;
};

export function ManagerCheckInsView({
  range,
  userFilter,
}: {
  range: { from: string; to: string };
  userFilter?: string;
}) {
  const period = defaultKpiPeriod();
  const { data: salespeople } = useSalespeopleQuery();
  const people = salespeople ?? [];
  const teamKpis = useQueries({
    queries: people.map((u) => kpisQueryOptions(u.id, period)),
  });
  const { data: checkInPayload } = useCheckInsQuery(range.from, range.to, userFilter);
  const rows = ((checkInPayload as { checkIns?: EnrichedCheckIn[] } | undefined)?.checkIns ?? []) as EnrichedCheckIn[];

  return (
    <div className="flex flex-col gap-4">
      <PageTitle>{el.managerArea.title}</PageTitle>

      <Card title={`${el.managerArea.team} · ${el.months[period.month - 1]} ${period.year}`}>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>{el.managerArea.salesperson}</th>
                <th className="text-right">{el.kpis.target}</th>
                <th className="text-right">{el.kpis.turnover}</th>
                <th className="text-right">{el.kpis.coverage}</th>
                <th className="text-right">{el.kpis.totalVisits}</th>
                <th className="text-right">{el.kpis.uniqueDoctors}</th>
                <th className="text-right">{el.kpis.winRate}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {people.map((user, i) => {
                const kpis = teamKpis[i]?.data;
                return (
                  <tr key={user.id}>
                    <td className="font-medium">{personLabel(user)}</td>
                    <td className="text-right tabular-nums">{fmtEur(kpis?.target)}</td>
                    <td className="text-right tabular-nums">{fmtEur(kpis?.turnover)}</td>
                    <td className="text-right tabular-nums">{fmtPct(kpis?.coveragePct)}</td>
                    <td className="text-right tabular-nums">{kpis?.totalVisits ?? "—"}</td>
                    <td className="text-right tabular-nums">{kpis?.uniqueDoctors ?? "—"}</td>
                    <td className="text-right tabular-nums">{fmtPct(kpis?.winRatePct)}</td>
                    <td>
                      <Link href={`/kpis?user=${user.id}`} className="text-brand-700 font-semibold hover:underline">
                        KPIs
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <h2 className="text-lg font-bold text-brand-800">{el.managerArea.checkIns}</h2>
      <form method="get" className="card p-4 grid grid-cols-2 md:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end">
        <label className="block">
          <span className="label">{el.daily.from}</span>
          <DateInput name="from" defaultValue={range.from} ariaLabel={el.daily.from} />
        </label>
        <label className="block">
          <span className="label">{el.daily.to}</span>
          <DateInput name="to" defaultValue={range.to} ariaLabel={el.daily.to} />
        </label>
        <label className="block col-span-2 md:col-span-1">
          <span className="label">{el.managerArea.salesperson}</span>
          <Select
            name="user"
            defaultValue={userFilter ?? ""}
            options={[{ value: "", label: el.app.all }, ...people.map((u) => ({ value: u.id, label: personLabel(u) }))]}
          />
        </label>
        <button className="btn-primary col-span-2 md:col-span-1">{el.daily.apply}</button>
      </form>

      <div className="card overflow-x-auto">
        {rows.length === 0 ? (
          <Empty>{el.managerArea.empty}</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>{el.app.date}</th>
                <th>{el.managerArea.salesperson}</th>
                <th>{el.managerArea.doctor}</th>
                <th>{el.managerArea.arrivedAt}</th>
                <th>{el.managerArea.departedAt}</th>
                <th>{el.managerArea.duration}</th>
                <th>{el.managerArea.location}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{fmtDate(r.arrivedAt)}</td>
                  <td>{r.user?.fullName ?? "—"}</td>
                  <td>
                    {r.doctor ? (
                      <Link href={`/customers/${r.doctor.id}`} className="hover:underline">
                        {doctorFullName(r.doctor)}
                      </Link>
                    ) : (
                      "—"
                    )}
                    {r.doctor?.city && <span className="block text-xs text-[var(--muted)]">{r.doctor.city}</span>}
                  </td>
                  <td className="tabular-nums">{fmtTime(r.arrivedAt)}</td>
                  <td className="tabular-nums">
                    {r.departedAt ? fmtTime(r.departedAt) : <Badge tone="amber">{el.managerArea.inProgress}</Badge>}
                  </td>
                  <td className="tabular-nums">{fmtDuration(r.arrivedAt, r.departedAt ?? undefined)}</td>
                  <td>
                    {r.arriveLat && r.arriveLng ? (
                      <a
                        href={`https://www.google.com/maps?q=${r.arriveLat.toFixed(5)},${r.arriveLng.toFixed(5)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-700 font-semibold hover:underline whitespace-nowrap"
                      >
                        {el.managerArea.map} ↗
                      </a>
                    ) : (
                      <span className="text-[var(--muted)]">{el.managerArea.noLocation}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}