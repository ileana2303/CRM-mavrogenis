"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { rangeTitle, shift, type CalendarView } from "@/lib/calendar";
import { Icon } from "../icons";
import { usePeople } from "../owner-select";
import { Select } from "../select";

/** builds /calendar links that keep the other query params (whose calendar, view, date) */
export function useCalendarHref() {
  const sp = useSearchParams();
  return (patch: Record<string, string | null>) => {
    const q = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch))
      v === null ? q.delete(k) : q.set(k, v);
    return `/calendar?${q}`;
  };
}

const roundBtn =
  "grid size-11 place-items-center rounded-full border border-[var(--line)] bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95";

/**
 * Calendar header. Phones: the range on top, «‹ Σήμερα ›» beside it, Ημέρα / Εβδομάδα / Μήνας full width under it.
 * iPad / desktop: all on one row. Then whose calendar: the logged-in salesperson by default, others added from the
 * bootstrap salespeople (a row that scrolls sideways on phones). Everything lives in the URL.
 */
export function CalendarToolbar({
  view,
  date,
  today,
  people,
  meId,
}: {
  view: CalendarView;
  date: string;
  today: string;
  people: string[];
  meId: string;
}) {
  const router = useRouter();
  const href = useCalendarHref();
  const { people: all } = usePeople();
  // only me → no ?p (the default); otherwise the full list
  const setPeople = (ids: string[]) =>
    router.push(
      href({
        p:
          ids.length === 0 || (ids.length === 1 && ids[0] === meId)
            ? null
            : ids.join(","),
      }),
    );
  const nameOf = (id: string) =>
    id === meId
      ? el.calendar.me
      : (all.find((p) => p.id === id)?.name ?? `#${id}`);
  const onToday =
    view === "month"
      ? date.slice(0, 7) === today.slice(0, 7)
      : view === "day"
        ? date === today
        : false;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            {el.calendar.title}
          </p>
          <h1 className="text-lg font-bold leading-tight text-slate-900 first-letter:uppercase sm:text-xl md:text-2xl">
            {rangeTitle(view, date)}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={href({ date: shift(view, date, -1) })}
            className={roundBtn}
            aria-label={el.calendar.prev}
          >
            <Icon.chevronLeft size={20} />
          </Link>
          <Link
            href={href({ date: today })}
            aria-disabled={onToday || undefined}
            className={`h-11 rounded-full border px-4 text-sm font-semibold leading-[2.6rem] shadow-sm transition active:scale-95 ${onToday ? "border-brand-200 bg-brand-50 text-brand-700" : "border-[var(--line)] bg-white text-slate-800 hover:bg-slate-50"}`}
          >
            {el.calendar.today}
          </Link>
          <Link
            href={href({ date: shift(view, date, 1) })}
            className={roundBtn}
            aria-label={el.calendar.next}
          >
            <Icon.chevronRight size={20} />
          </Link>
        </div>
        {/* its own full-width row below xl (phones, iPad portrait: 1024px wide but ~740px beside the sidebar) */}
        <div
          role="group"
          aria-label={el.calendar.view}
          className="grid w-full grid-cols-3 rounded-full bg-slate-100 p-1 xl:w-auto"
        >
          {(["day", "week", "month"] as const).map((v) => (
            <Link
              key={v}
              href={href({ view: v })}
              aria-current={v === view || undefined}
              className={`rounded-full px-4 py-2 text-center text-sm font-semibold transition ${v === view ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            >
              {el.calendar.views[v]}
            </Link>
          ))}
        </div>
      </div>

      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 text-sm md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        <span className="hidden shrink-0 font-medium text-[var(--muted)] sm:inline">
          {el.calendar.people}
        </span>
        {people.map((id) => (
          <span
            key={id}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 py-1 pl-3 pr-1 font-medium text-brand-800"
          >
            <Icon.users size={14} />
            {nameOf(id)}
            {people.length > 1 ? (
              <button
                type="button"
                aria-label={`${el.calendar.removePerson}: ${nameOf(id)}`}
                onClick={() => setPeople(people.filter((x) => x !== id))}
                className="grid size-7 place-items-center rounded-full text-brand-700 hover:bg-brand-100"
              >
                <Icon.x size={14} />
              </button>
            ) : (
              <span className="w-2" />
            )}
          </span>
        ))}
        {all.length > 0 && (
          <div className="w-44 shrink-0">
            <Select
              value=""
              onChange={(id) =>
                id && !people.includes(id) && setPeople([...people, id])
              }
              searchable
              placeholder={el.calendar.addPerson}
              ariaLabel={el.calendar.addPerson}
              title={el.calendar.addPerson}
              options={all
                .filter((p) => !people.includes(p.id))
                .map((p) => ({
                  value: p.id,
                  label: p.id === meId ? `${p.name} (${el.owner.me})` : p.name,
                  hint: p.code,
                }))}
            />
          </div>
        )}
      </div>
    </div>
  );
}
