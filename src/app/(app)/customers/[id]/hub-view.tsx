"use client";

import Link from "next/link";
import { Badge, PageTitle } from "@/components/ui";
import { useEffect, useRef } from "react";
import { appToast } from "@/lib/toast";
import { CheckInButtons } from "@/components/check-in-buttons";
import { el } from "@/lib/i18n/el";
import { Icon, type IconName } from "@/components/icons";
import { SOON } from "@/lib/features";
import { CustomerHubActions } from "@/components/customer-hub-actions";
import { PhoneWithCallLog } from "@/components/call-log";
import { BackLink } from "@/components/ui";
import { doctorFullName } from "@/lib/format";
import type { Session } from "@/server/auth/jwt";
import { useConsentQuery, useDoctorQuery, useCheckInOpenQuery, usePendingQuery, useCustomerProjectsQuery } from "@/hooks/queries/customers";
import { useSalespeopleQuery } from "@/hooks/queries/salespeople";

import { pickCol } from "@/lib/s1-pick";
import { pendingUiFromJs } from "@/lib/map-pending";
import { projectRowActive } from "@/lib/project-list-row";

export function HubView({
  id,
  session,
  backHref,
}: {
  id: string;
  session: Session;
  backHref: string;
}) {
  const { data: doctor } = useDoctorQuery(id);
  const { data: consentData } = useConsentQuery(id);
  const consent = consentData?.consent;
  const { data: checkInRaw } = useCheckInOpenQuery(id);
  const meId = session.s1Prsn ?? session.userId;
  const { data: pendingRaw } = usePendingQuery(id, meId);
  const { data: projectsRaw } = useCustomerProjectsQuery(id, undefined);
  const { data: people = [] } = useSalespeopleQuery();

  const checkInApiError = (checkInRaw as { error?: string } | undefined)?.error;
  const checkInErrShown = useRef(false);
  useEffect(() => {
    if (!checkInApiError || checkInErrShown.current) return;
    checkInErrShown.current = true;
    appToast.error(`${el.customer.arrivalTitle}: ${el.app.error} — ${checkInApiError}`);
  }, [checkInApiError]);

  if (!doctor) return null;
  const arrivalRow = (checkInRaw as { data?: Record<string, unknown>[] } | undefined)?.data?.[0];
  const open = arrivalRow ? { arrivedAt: (pickCol(arrivalRow, "fromdate") ?? "").slice(0, 19) } : null;
  const pending =
    pendingRaw && Array.isArray((pendingRaw as { tasks?: unknown }).tasks)
      ? (pendingRaw as { counts: { overdue: number; open: number } })
      : pendingUiFromJs((pendingRaw ?? {}) as Record<string, unknown>, id, meId);
  const projectRows = SOON.projectList ? null : ((projectsRaw as { data?: Record<string, unknown>[] } | undefined)?.data ?? []);
  const salesmanName =
    doctor.salesmanName ?? people.find((p) => p.id === doctor.salesmanId)?.name ?? (doctor.salesmanId ? `#${doctor.salesmanId}` : "");
  const active = projectRows?.filter((p) => projectRowActive(p)).length ?? 0;

  const tiles: Array<{ href: string; label: string; icon: IconName; meta?: React.ReactNode; soon?: boolean }> = [
    { href: `/customers/${id}/equipment`, label: el.hub.equipment, icon: "stethoscope" },
    { href: `/customers/${id}/visit`, label: el.hub.visit, icon: "pen", soon: SOON.visits },
    { href: `/customers/${id}/projects`, label: el.hub.projects, icon: "briefcase", meta: active ? <Badge tone="blue">{active}</Badge> : null, soon: SOON.projectList },
    { href: `/customers/${id}/offers`, label: el.hub.offers, icon: "file" },
    { href: `/customers/${id}/history`, label: el.hub.history, icon: "chart", soon: SOON.history },
    { href: `/customers/${id}/kpis`, label: el.hub.kpis, icon: "trending", soon: SOON.kpis },
    {
      href: `/customers/${id}/pending`,
      label: el.hub.pending,
      icon: "alarm",
      meta: pending.counts.overdue ? <Badge tone="red">{pending.counts.overdue}</Badge> : pending.counts.open ? <Badge tone="amber">{pending.counts.open}</Badge> : null,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={backHref} />
      <PageTitle
        right={
          <CustomerHubActions doctorId={id} doctorName={doctorFullName(doctor)} editHref={`/customers/${id}/edit`} />
        }
      >
        {el.hub.title}
      </PageTitle>

      <section className="card p-4 grid gap-1 sm:grid-cols-2">
        <div className="sm:col-span-2 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-brand-800">
            {el.customer.doctorPrefix} {doctorFullName(doctor)}
          </h2>
          <Link href={`/customers/${id}/consent`} className="text-xs">
            {consent ? <Badge tone="green">GDPR ✓</Badge> : <Badge tone="amber">GDPR –</Badge>}
          </Link>
        </div>
        <Info label={el.customer.clinicAddress} value={[doctor.clinicAddress, doctor.postalCode, doctor.city].filter(Boolean).join(", ")} />
        {doctor.mobile ? (
          <div className="text-sm">
            <span className="text-[var(--muted)]">{el.customer.phone}: </span>
            <PhoneWithCallLog doctorId={id} phone={doctor.mobile} />
          </div>
        ) : (
          <Info label={el.customer.phone} value="" />
        )}
        <Info label={el.customer.email} value={doctor.email} href={doctor.email ? `mailto:${doctor.email}` : undefined} />
        <Info label={el.customer.afm} value={doctor.afm} />
        <Info label={el.customer.activityType} value={doctor.activityType ? el.enums.activityType[doctor.activityType] : ""} />
        <Info label={el.customer.salesman} value={salesmanName} />
        <Info label={el.customer.rank} value={[doctor.rank ? el.enums.rank[doctor.rank] : "", (doctor.hospitals ?? []).map((h) => h.name).join(", ")].filter(Boolean).join(" · ")} />
      </section>

      {session.role === "SALESPERSON" && <CheckInButtons doctorId={id} open={open ? { arrivedAt: open.arrivedAt } : null} />}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {tiles.map((t) => {
          const Ic = Icon[t.icon];
          if (t.soon)
            return (
              <div key={t.href} className="tile opacity-60 cursor-not-allowed hover:translate-y-0 hover:shadow-none" aria-disabled>
                <span className="tile-icon from-gray-100 to-gray-200 text-gray-500">
                  <Ic size={24} />
                </span>
                <span className="font-semibold text-brand-800 leading-tight">
                  {t.label}
                  <span className="block text-xs font-normal text-[var(--muted)]">{el.app.comingSoon}</span>
                </span>
              </div>
            );
          return (
            <Link key={t.href} href={t.href} className="tile">
              <span className="tile-icon">
                <Ic size={24} />
              </span>
              <span className="flex items-center gap-2 font-semibold text-brand-800 leading-tight">
                {t.label}
                {t.meta}
              </span>
            </Link>
          );
        })}
        <div className="tile opacity-60 cursor-not-allowed hover:translate-y-0 hover:shadow-none" aria-disabled>
          <span className="tile-icon from-gray-100 to-gray-200 text-gray-500">
            <Icon.wrench size={24} />
          </span>
          <span className="font-semibold text-brand-800 leading-tight">
            {el.hub.service}
            <span className="block text-xs font-normal text-[var(--muted)]">{el.app.comingSoon}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, href }: { label: string; value?: string; href?: string }) {
  const v = value || "—";
  return (
    <div className="text-sm">
      <span className="text-[var(--muted)]">{label}: </span>
      {href && value ? (
        <a href={href} className="font-medium text-brand-700 underline-offset-2 hover:underline">
          {v}
        </a>
      ) : (
        <span className="font-medium">{v}</span>
      )}
    </div>
  );
}