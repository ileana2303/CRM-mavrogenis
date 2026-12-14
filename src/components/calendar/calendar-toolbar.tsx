"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { rangeTitle, shift, type CalendarView } from "@/lib/calendar";
import { Icon } from "../icons";
import { usePeople } from "../owner-select";
import { Select } from "../select";

/**
 * Calendar header: «‹ Σήμερα ›», the range title, Ημέρα / Εβδομάδα / Μήνας, and whose calendar it is – the logged-in
 * salesperson by default, any others added from the bootstrap salespeople. Everything lives in the URL.
 */
export function CalendarToolbar({ view, date, today, people, meId }: { view: CalendarView; date: string; today: string; people: string[]; meId: string }) {
  const router = useRouter();
  const sp = useSearchParams();
  const { people: all } = usePeople();
  const href = (patch: Record<string, string | null>) => {
    const q = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) (v === null ? q.delete(k) : q.set(k, v));
    return `/calendar?${q}`;
  };
  // only me → no ?p (the default); otherwise the full list
  const setPeople = (ids: string[]) => router.push(href({ p: ids.length === 0 || (ids.length === 1 && ids[0] === meId) ? null : ids.join(",") }));
  const nameOf = (id: string) => (id === meId ? el.calendar.me : (all.find((p) => p.id === id)?.name ?? `#${id}`));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Link href={href({ date: shift(view, date, -1) })} className="btn-ghost min-h-11 min-w-11 px-2" aria-label={el.calendar.prev}>
            <Icon.chevronsLeft size={20} />
          </Link>
          <Link href={href({ date: today })} className="btn-secondary min-h-11">
            {el.calendar.today}
          </Link>
          <Link href={href({ date: shift(view, date, 1) })} className="btn-ghost min-h-11 min-w-11 px-2" aria-label={el.calendar.next}>
            <Icon.chevronsRight size={20} />
          </Link>
        </div>
        <h2 className="min-w-0 flex-1 text-lg font-semibold text-slate-900 first-letter:uppercase">{rangeTitle(view, date)}</h2>
        <div role="group" aria-label={el.calendar.view} className="flex rounded-xl border border-[var(--line)] bg-white p-1">
          {(["day", "week", "month"] as const).map((v) => (
            <Link
              key={v}
              href={href({ view: v })}
              aria-current={v === view || undefined}
              className={`min-h-9 rounded-lg px-3 py-1.5 text-sm font-medium ${v === view ? "bg-brand-600 text-white" : "text-slate-700 hover:bg-slate-100"}`}
            >
              {el.calendar.views[v]}
            </Link>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-[var(--muted)]">{el.calendar.people}:</span>
        {people.map((id) => (
          <span key={id} className="chip !pr-1">
            <Icon.users size={14} />
            <span>{nameOf(id)}</span>
            {people.length > 1 && (
              <button
                type="button"
                aria-label={`${el.calendar.removePerson}: ${nameOf(id)}`}
                onClick={() => setPeople(people.filter((x) => x !== id))}
                className="ml-1 grid h-7 w-7 place-items-center rounded-full text-[var(--muted)] hover:bg-black/5"
              >
                <Icon.x size={14} />
              </button>
            )}
          </span>
        ))}
        {all.length > 0 && (
          <div className="w-56">
            <Select
              value=""
              onChange={(id) => id && !people.includes(id) && setPeople([...people, id])}
              searchable
              placeholder={el.calendar.addPerson}
              ariaLabel={el.calendar.addPerson}
              title={el.calendar.addPerson}
              options={all.filter((p) => !people.includes(p.id)).map((p) => ({ value: p.id, label: p.id === meId ? `${p.name} (${el.owner.me})` : p.name, hint: p.code }))}
            />
          </div>
        )}
      </div>
    </div>
  );
}
