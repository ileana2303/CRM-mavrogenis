"use client";

import { el } from "@/lib/i18n/el";
import { athensDate, athensDatePlus, TZ } from "@/lib/athens";
import { fmtDate, fmtDateTime, fmtEur, fmtTime } from "@/lib/format";
import { offerFindoc } from "@/lib/offer-findoc";
import type { TimelineEntry } from "@/server/domain/types";
import { Icon } from "./icons";
import { kindMeta } from "./kind-icon";
import { OfferItemsToggle } from "./timeline-offer-items";

export { KindIcon } from "./kind-icon";

const STATUS_TONE: Record<number, string> = {
  1: "bg-brand-50 text-brand-700 ring-brand-200",
  2: "bg-brand-50 text-brand-700 ring-brand-200",
  3: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  4: "bg-red-50 text-red-700 ring-red-200",
};

const dayFmt = new Intl.DateTimeFormat("el-GR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" });

function dayLabel(day: string, sample: string): string {
  if (day === athensDatePlus(0)) return el.timeline.today;
  if (day === athensDatePlus(-1)) return el.timeline.yesterday;
  return dayFmt.format(new Date(sample));
}

function TimelineDate({ label, at }: { label: string; at: string }) {
  return (
    <div className="min-w-0 grow basis-24 sm:basis-28">
      <dt className="text-xs font-medium text-[var(--muted)]">{label}</dt>
      <dd className="mt-0.5">
        <time dateTime={at} className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
          <span className="text-[var(--muted)]">{fmtDate(at)}</span>
          <span className="font-semibold text-slate-900">{fmtTime(at)}</span>
        </time>
      </dd>
    </div>
  );
}

/**
 * Vertical timeline, newest first, grouped by day (Athens). Used from client modals.
 * `currentId` marks the entry the user came from (the Εκκρεμότητα whose chain is shown).
 */
export function Timeline({ entries, currentId }: { entries: TimelineEntry[]; currentId?: string }) {
  const days: Array<{ day: string; items: TimelineEntry[] }> = [];
  for (const e of entries) {
    const day = athensDate(new Date(e.at));
    const last = days[days.length - 1];
    if (last?.day === day) last.items.push(e);
    else days.push({ day, items: [e] });
  }

  return (
    <div className="flex flex-col gap-5">
      {days.map(({ day, items }) => (
        <section key={day}>
          <h3 className="mb-2 pl-[52px] text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">{dayLabel(day, items[0].at)}</h3>
          <ol className="relative flex flex-col gap-3">
            {/* the rail behind the icons */}
            <span aria-hidden className="absolute left-[19px] top-5 bottom-5 w-0.5 rounded-full bg-gradient-to-b from-slate-200 via-slate-200 to-transparent" />
            {items.map((e) => {
              const k = kindMeta(e.kind);
              const current = e.id === currentId;
              const name = e.label ?? el.timeline.kinds[e.kind];
              const status = e.status !== undefined && Number.isInteger(e.status) ? el.timeline.actStatus[e.status] : undefined;
              const crmStatus = e.crmStatusName && e.crmStatus && e.crmStatusName !== e.crmStatus
                ? `${e.crmStatusName} (${e.crmStatus})`
                : e.crmStatusName ?? e.crmStatus;
              const fdoc = e.kind === "OFFER" ? offerFindoc(e.findoc, e.id) : undefined;
              return (
                <li key={e.id} className="relative grid grid-cols-[40px_minmax(0,1fr)] gap-3">
                  <span className={`relative z-[1] grid size-10 place-items-center rounded-full ring-4 ring-white ${k.bubble}`}>{k.icon({ size: 19 })}</span>
                  <div
                    className={`min-w-0 rounded-2xl border px-3 py-3 transition-colors sm:px-4 ${
                      current ? "border-brand-200 bg-brand-50/60 shadow-[0_8px_24px_-16px_rgba(30,80,160,0.5)]" : "border-[var(--line)] bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="min-w-0 break-words font-semibold leading-snug text-slate-900">{name}</span>
                        {e.code && <span className="min-w-0 break-words rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-slate-600">{e.code}</span>}
                        {current && <span className="rounded-md bg-brand-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">{el.timeline.current}</span>}
                        {status && (
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_TONE[e.status!] ?? "bg-slate-50 text-slate-600 ring-slate-200"}`}>{status}</span>
                        )}
                      </div>
                      <time dateTime={e.at} title={fmtDateTime(e.at)} className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium tabular-nums text-slate-600">
                        {fmtTime(e.at)}
                      </time>
                    </div>
                    {(crmStatus || e.salesmanName || e.fromDate || e.finalDate || e.amount !== undefined || e.comments) && (
                      <dl className="mt-3 flex flex-wrap gap-x-3 gap-y-2.5 rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-900 sm:gap-x-4">
                        {crmStatus && (
                          <div className="min-w-0 grow basis-24 sm:basis-28">
                            <dt className="text-xs font-medium text-[var(--muted)]">{el.timelineSearch.status}</dt>
                            <dd className="mt-0.5 break-words font-medium">{crmStatus}</dd>
                          </div>
                        )}
                        {e.salesmanName && (
                          <div className="min-w-0 grow-[2] basis-34 sm:basis-44">
                            <dt className="flex items-center gap-1 text-xs font-medium text-[var(--muted)]">
                              <Icon.users size={14} />
                              {el.timelineSearch.salesman}
                            </dt>
                            <dd className="mt-0.5 break-words font-medium">{e.salesmanName}</dd>
                          </div>
                        )}
                        {e.fromDate && <TimelineDate label={el.timelineSearch.from} at={e.fromDate} />}
                        {e.finalDate && <TimelineDate label={el.timelineSearch.until} at={e.finalDate} />}
                        {e.amount !== undefined && (
                          <div className="min-w-0 grow basis-24 sm:basis-28">
                            <dt className="text-xs font-medium text-[var(--muted)]">{e.amountBasis ? el.timeline.amountBasis[e.amountBasis] : el.timelineSearch.total}</dt>
                            <dd className="mt-0.5 break-words font-semibold tabular-nums text-brand-800">{fmtEur(e.amount, true)}</dd>
                          </div>
                        )}
                        {e.comments && (
                          <div className="min-w-0 basis-full">
                            <dt className="flex items-center gap-1 text-xs font-medium text-[var(--muted)]">
                              <Icon.clipboard size={14} />
                              {el.timeline.remarks}
                            </dt>
                            <dd className="mt-0.5 whitespace-pre-line break-words leading-relaxed text-slate-700">{e.comments}</dd>
                          </div>
                        )}
                      </dl>
                    )}
                    {fdoc && <OfferItemsToggle findoc={fdoc} />}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
