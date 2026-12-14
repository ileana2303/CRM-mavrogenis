"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { athensNowTime, dayNumber, layoutLanes, longDayLabel, minutes, shift, viewDays, weekdayLabel, type CalendarView } from "@/lib/calendar";
import type { ActionKind, Task } from "@/server/domain/types";
import { kindMeta } from "../kind-icon";
import { Modal } from "../modal";
import { TaskActions } from "../task-actions";
import { useCalendarHref } from "./calendar-toolbar";

const HOUR_PX = 56;
/** a call / email is a moment; a meeting without an end gets an hour */
const DEFAULT_MIN: Record<ActionKind, number> = { TASK: 30, CALL: 30, EMAIL: 30, MEETING: 60 };

/** per type: the stripe, the card tint and its text; done items are grey whatever their type */
const PALETTE: Record<ActionKind, { bar: string; tint: string; text: string; dot: string }> = {
  TASK: { bar: "border-l-amber-500", tint: "bg-amber-50", text: "text-amber-950", dot: "bg-amber-500" },
  CALL: { bar: "border-l-emerald-500", tint: "bg-emerald-50", text: "text-emerald-950", dot: "bg-emerald-500" },
  EMAIL: { bar: "border-l-sky-500", tint: "bg-sky-50", text: "text-sky-950", dot: "bg-sky-500" },
  MEETING: { bar: "border-l-violet-500", tint: "bg-violet-50", text: "text-violet-950", dot: "bg-violet-500" },
};
const DONE = { bar: "border-l-slate-300", tint: "bg-slate-50", text: "text-slate-400", dot: "bg-slate-300" };

const kindOf = (t: Task): ActionKind => t.kind ?? "TASK";
const isDone = (t: Task) => t.status === "DONE";
const colors = (t: Task) => (isDone(t) ? DONE : PALETTE[kindOf(t)]);
const who = (t: Task) => t.doctorName || t.title || el.timeline.kinds[kindOf(t)];
/** the second line: what it is about (when the first line is the customer) */
const what = (t: Task) => (t.doctorName ? t.title : "");
/** indent (% of the column) per overlap lane: up to 22%, never pushing the last block past the middle */
const indent = (lanes: number) => (lanes > 1 ? Math.min(22, 50 / (lanes - 1)) : 0);
const isWeekend = (d: string) => {
  const dow = new Date(`${d}T12:00:00Z`).getUTCDay();
  return dow === 0 || dow === 6;
};

function KindGlyph({ t, size = 13 }: { t: Task; size?: number }) {
  return <span className="shrink-0 opacity-80">{kindMeta(kindOf(t)).icon({ size })}</span>;
}

type Ctx = {
  today: string;
  byDay: Map<string, Task[]>;
  onOpen: (id: string) => void;
  dayHref: (d: string) => string;
  manyPeople: boolean;
};

/**
 * The calendar's content. iPad / desktop: day and week are a time grid (scrolls inside its box, day heads and the
 * «Όλη μέρα» row pinned, opens at the current hour or the first item), month is a grid of chips. Phones (< md, the
 * shell's own breakpoint): week = a day strip + an agenda list, month = dots (tap → that day), day = the time grid.
 * Swipe sideways for the previous / next period. Tapping an item opens it with complete / next / edit / delete.
 */
export function CalendarBody({
  view,
  date,
  days,
  today,
  items,
  meId,
  back,
  manyPeople,
}: {
  view: CalendarView;
  date: string;
  days: string[];
  today: string;
  items: Task[];
  meId: string;
  back: string;
  /** several people's calendars at once → each item names its owner */
  manyPeople: boolean;
}) {
  // by id, so the open item follows the page's fresh data after an action (and closes when it's gone)
  const [openId, setOpenId] = useState<string | null>(null);
  const open = openId ? items.find((t) => t.id === openId) : undefined;
  const href = useCalendarHref();
  const dayHref = (d: string) => href({ view: "day", date: d });
  const byDay = new Map<string, Task[]>();
  for (const t of items) byDay.set(t.dueDate, [...(byDay.get(t.dueDate) ?? []), t]);

  // slide the new period in from the side it came from
  const prev = useRef(date);
  const dir = date === prev.current ? 0 : date > prev.current ? 1 : -1;
  useEffect(() => {
    prev.current = date;
  }, [date]);

  const swipe = useSwipe(href({ date: shift(view, date, -1) }), href({ date: shift(view, date, 1) }));
  const ctx: Ctx = { today, byDay, onOpen: setOpenId, dayHref, manyPeople };

  return (
    // fills the frame; only the panels inside scroll (the time grid, the agenda, the month)
    <div {...swipe} className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <Legend />
        {items.length === 0 && <p className="text-sm text-[var(--muted)]">{el.calendar.empty}</p>}
      </div>
      <div key={`${view}:${date}`} className="cal-in flex min-h-0 flex-1 flex-col" style={{ ["--cal-dir" as string]: dir }}>
        {view === "month" ? (
          <>
            <div className="hidden min-h-0 flex-1 flex-col md:flex">
              <MonthGrid date={date} days={days} {...ctx} />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain md:hidden">
              <MonthDots date={date} days={days} {...ctx} />
            </div>
          </>
        ) : view === "week" ? (
          <>
            <div className="hidden min-h-0 flex-1 flex-col md:flex">
              <TimeGrid days={days} {...ctx} />
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-3 md:hidden">
              <WeekStrip days={days} selected={null} link={(d) => `#d-${d}`} {...ctx} />
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-2xl">
                <Agenda days={days} {...ctx} />
              </div>
            </div>
          </>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            <WeekStrip days={viewDays("week", date)} selected={date} link={dayHref} {...ctx} />
            <TimeGrid days={days} {...ctx} />
          </div>
        )}
      </div>
      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? el.timeline.kinds[kindOf(open)] : ""}>
        {open && <ItemDetail task={open} meId={meId} back={back} />}
      </Modal>
    </div>
  );
}

/** sideways swipe (touch) → previous / next period; ignored when it is mostly vertical (scrolling) */
function useSwipe(prevHref: string, nextHref: string) {
  const router = useRouter();
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const p = e.touches[0];
      start.current = { x: p.clientX, y: p.clientY, t: Date.now() };
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const p = e.changedTouches[0];
      const dx = p.clientX - s.x;
      const dy = p.clientY - s.y;
      if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy) && Date.now() - s.t < 700) router.push(dx < 0 ? nextHref : prevHref);
    },
  };
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
      {(["TASK", "CALL", "EMAIL", "MEETING"] as const).map((k) => (
        <span key={k} className="inline-flex items-center gap-1.5">
          <span className={`size-2.5 rounded-full ${PALETTE[k].dot}`} />
          {el.timeline.kinds[k]}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className={`size-2.5 rounded-full ${DONE.dot}`} />
        {el.pending.statusDone}
      </span>
    </div>
  );
}

function ItemDetail({ task, meId, back }: { task: Task; meId: string; back: string }) {
  const c = colors(task);
  const when = task.time ? `${task.time}${task.endTime ? ` – ${task.endTime}` : ""}` : el.calendar.allDay;
  return (
    <div className="flex flex-col gap-4 overflow-y-auto px-5 pb-5 pt-1 text-left">
      <div className={`rounded-2xl border-l-4 px-4 py-3 ${c.bar} ${c.tint}`}>
        <p className={`flex flex-wrap items-center gap-x-2 text-sm font-medium ${c.text}`}>
          <KindGlyph t={task} size={16} />
          <span className="first-letter:uppercase">{longDayLabel(task.dueDate)}</span>·<span className="tabular-nums">{when}</span>
        </p>
        {task.doctorId ? (
          <Link href={`/customers/${task.doctorId}`} className="mt-1 block text-lg font-bold text-slate-900 hover:text-brand-700 hover:underline">
            {task.doctorName ?? `#${task.doctorId}`}
          </Link>
        ) : (
          <p className="mt-1 text-lg font-bold text-slate-900">{el.myDay.noCustomer}</p>
        )}
        <span className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${isDone(task) ? "bg-emerald-100 text-emerald-800" : "bg-white/80 text-slate-700"}`}>
          {isDone(task) ? `✓ ${el.pending.statusDone}` : el.pending.statusOpen}
        </span>
      </div>
      {task.title && <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-slate-800">{task.title}</p>}
      {(task.projectId || task.ownerName) && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          {task.projectId && task.doctorId && (
            <>
              <dt className="text-[var(--muted)]">{el.pending.project}</dt>
              <dd>
                <Link href={`/customers/${task.doctorId}/projects/${task.projectId}`} className="font-medium text-brand-700 hover:underline">
                  {task.projectName ?? `#${task.projectId}`}
                </Link>
              </dd>
            </>
          )}
          {task.ownerName && (
            <>
              <dt className="text-[var(--muted)]">{el.owner.label}</dt>
              <dd className="font-medium">{task.ownerName}</dd>
            </>
          )}
        </dl>
      )}
      <div className="border-t border-[var(--line)] pt-3">
        <TaskActions task={task} meId={meId} back={back} />
      </div>
    </div>
  );
}

/** a one-line item: all-day tasks in the grid, chips in the month */
function Chip({ task, onOpen, time }: { task: Task; onOpen: (id: string) => void; time?: boolean }) {
  const c = colors(task);
  return (
    <button
      type="button"
      onClick={() => onOpen(task.id)}
      title={[el.timeline.kinds[kindOf(task)], task.time, who(task), what(task)].filter(Boolean).join(" · ")}
      className={`flex w-full min-w-0 items-center gap-1.5 rounded-md border-l-[3px] px-1.5 py-1 text-left text-xs transition hover:brightness-[0.97] active:scale-[0.98] ${c.bar} ${c.tint} ${c.text}`}
    >
      <KindGlyph t={task} size={12} />
      {time && task.time && <span className="shrink-0 font-semibold tabular-nums">{task.time}</span>}
      <span className={`truncate font-medium ${isDone(task) ? "line-through" : ""}`}>{who(task)}</span>
    </button>
  );
}

function DayHead({ day, today, href }: { day: string; today: string; href: string }) {
  const isToday = day === today;
  return (
    <Link href={href} aria-label={longDayLabel(day)} className="group flex flex-col items-center gap-1 py-2">
      <span className={`text-[11px] font-semibold uppercase tracking-wide ${isToday ? "text-brand-600" : "text-[var(--muted)]"}`}>{weekdayLabel(day)}</span>
      <span
        className={`grid size-9 place-items-center rounded-full text-base font-bold tabular-nums transition ${isToday ? "bg-brand-600 text-white shadow-md shadow-brand-600/30" : "text-slate-900 group-hover:bg-slate-100"}`}
      >
        {dayNumber(day)}
      </span>
    </Link>
  );
}

function TimeGrid({ days, today, byDay, onOpen, dayHref, manyPeople }: { days: string[] } & Ctx) {
  const scroller = useRef<HTMLDivElement>(null);
  const now = useNow();
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const cols = `3.25rem repeat(${days.length}, minmax(0, 1fr))`;
  const timed = days.flatMap((d) => (byDay.get(d) ?? []).filter((t) => t.time));
  const allDay = days.some((d) => (byDay.get(d) ?? []).some((t) => !t.time));
  const firstItem = timed.length ? Math.min(...timed.map((t) => minutes(t.time!))) : 8 * 60;
  const showsToday = days.includes(today);

  // open at the current hour when today is shown during working hours, else at the first item, else at 08:00 – only
  // when the period changes (late in the evening "now" would hide the whole day above the fold)
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const nowMin = minutes(athensNowTime());
    const at = showsToday && nowMin >= 7 * 60 && nowMin <= 19 * 60 ? Math.min(nowMin - 90, firstItem - 30) : firstItem - 30;
    box.scrollTop = (Math.max(0, at) / 60) * HOUR_PX;
  }, [days[0], days.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {/* pinned: day heads + tasks (no time) */}
        <div className="sticky top-0 z-20 border-b border-[var(--line)] bg-white/95 backdrop-blur">
          {days.length > 1 && (
            <div className="grid" style={{ gridTemplateColumns: cols }}>
              <div />
              {days.map((d) => (
                <DayHead key={d} day={d} today={today} href={dayHref(d)} />
              ))}
            </div>
          )}
          {allDay && (
            <div className={`grid ${days.length > 1 ? "border-t border-slate-100" : ""}`} style={{ gridTemplateColumns: cols }}>
              <div className="self-center pr-1.5 text-right text-[10px] font-semibold uppercase leading-tight text-[var(--muted)]">{el.calendar.allDay}</div>
              {days.map((d) => (
                <div key={d} className="flex max-h-24 flex-col gap-1 overflow-y-auto p-1">
                  {(byDay.get(d) ?? [])
                    .filter((t) => !t.time)
                    .map((t) => (
                      <Chip key={t.id} task={t} onOpen={onOpen} />
                    ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid" style={{ gridTemplateColumns: cols }}>
          <div>
            {hours.map((h) => (
              <div key={h} className="relative pr-1.5 text-right text-[11px] font-medium tabular-nums text-[var(--muted)]" style={{ height: HOUR_PX }}>
                {h > 0 && <span className="relative -top-2">{String(h).padStart(2, "0")}:00</span>}
              </div>
            ))}
          </div>
          {days.map((d) => {
            const blocks = layoutLanes(
              (byDay.get(d) ?? [])
                .filter((t) => t.time)
                .map((t) => {
                  const start = minutes(t.time!);
                  const end = t.endTime ? minutes(t.endTime) : start + DEFAULT_MIN[kindOf(t)];
                  return { t, start, end: Math.max(end, start + 25) };
                }),
            );
            return (
              <div key={d} className={`relative border-l border-slate-100 ${d === today ? "bg-brand-50/40" : isWeekend(d) ? "bg-slate-50/60" : ""}`}>
                {hours.map((h) => (
                  <div key={h} className="border-t border-slate-100" style={{ height: HOUR_PX }}>
                    <div className="border-b border-dashed border-slate-100" style={{ height: HOUR_PX / 2 }} />
                  </div>
                ))}
                {d === today && now && (
                  <div aria-hidden className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: (minutes(now) / 60) * HOUR_PX - 5 }}>
                    <span className="-ml-1.5 size-2.5 rounded-full bg-danger-500 ring-2 ring-white" />
                    <span className="h-0.5 flex-1 bg-danger-500" />
                  </div>
                )}
                {blocks.map(({ t, start, end, lane, lanes }) => {
                  const c = colors(t);
                  const tall = ((end - start) / 60) * HOUR_PX >= 44;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onOpen(t.id)}
                      title={[el.timeline.kinds[kindOf(t)], `${t.time}${t.endTime ? `–${t.endTime}` : ""}`, who(t), what(t)].filter(Boolean).join(" · ")}
                      className={`absolute overflow-hidden rounded-lg border-l-[3px] px-1.5 py-1 text-left text-xs leading-snug shadow-sm ring-1 ring-white transition hover:shadow-md active:scale-[0.98] ${c.bar} ${c.tint} ${c.text}`}
                      style={{
                        top: (start / 60) * HOUR_PX + 1,
                        height: ((end - start) / 60) * HOUR_PX - 2,
                        left: `calc(${lane * indent(lanes)}% + 2px)`,
                        width: `calc(${100 - lane * indent(lanes)}% - 4px)`,
                        zIndex: 1 + lane,
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-1">
                        <KindGlyph t={t} size={12} />
                        <span className="font-semibold tabular-nums">{t.time}</span>
                        {!tall && <span className={`truncate font-medium ${isDone(t) ? "line-through" : ""}`}>{who(t)}</span>}
                      </span>
                      {tall && <span className={`block truncate font-semibold ${isDone(t) ? "line-through" : ""}`}>{who(t)}</span>}
                      {tall && what(t) && <span className="block truncate opacity-75">{what(t)}</span>}
                      {tall && manyPeople && t.ownerName && <span className="block truncate opacity-60">{t.ownerName}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** the week as seven day buttons with a dot per item (by type) – phones' week, and the day view's day picker */
function WeekStrip({ days, today, byDay, selected, link }: { days: string[]; selected: string | null; link: (d: string) => string } & Ctx) {
  return (
    <div className="grid grid-cols-7 gap-1 rounded-2xl bg-white/80 p-1.5 shadow-sm ring-1 ring-[var(--line)]">
      {days.map((d) => {
        const list = byDay.get(d) ?? [];
        const isSel = d === selected;
        const isToday = d === today;
        return (
          <Link
            key={d}
            href={link(d)}
            aria-current={isSel || undefined}
            aria-label={longDayLabel(d)}
            className={`flex flex-col items-center gap-1 rounded-xl py-2 transition active:scale-95 ${isSel ? "bg-brand-600 text-white shadow-md shadow-brand-600/30" : "hover:bg-slate-100"}`}
          >
            <span className={`text-[10px] font-semibold uppercase ${isSel ? "text-white/80" : isToday ? "text-brand-600" : "text-[var(--muted)]"}`}>{weekdayLabel(d)}</span>
            <span className={`text-base font-bold tabular-nums ${!isSel && isToday ? "text-brand-700" : ""}`}>{dayNumber(d)}</span>
            <span className="flex h-1.5 gap-0.5">
              {list.slice(0, 3).map((t) => (
                <span key={t.id} className={`size-1.5 rounded-full ${isSel ? "bg-white" : colors(t).dot}`} />
              ))}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

/** phones: the week as a list, a section per day (free days say so) */
function Agenda({ days, today, byDay, onOpen, manyPeople }: { days: string[] } & Ctx) {
  return (
    <div className="flex flex-col gap-5">
      {days.map((d) => {
        const list = byDay.get(d) ?? [];
        return (
          <section key={d} id={`d-${d}`} className="scroll-mt-2">
            <h3 className="mb-2 flex items-center gap-2 px-1">
              <span className={`text-sm font-bold first-letter:uppercase ${d === today ? "text-brand-700" : "text-slate-900"}`}>{longDayLabel(d)}</span>
              {d === today && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">{el.calendar.today}</span>}
            </h3>
            {list.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-3 text-sm text-[var(--muted)]">{el.calendar.freeDay}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {list.map((t) => (
                  <AgendaRow key={t.id} task={t} onOpen={onOpen} manyPeople={manyPeople} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function AgendaRow({ task: t, onOpen, manyPeople }: { task: Task; onOpen: (id: string) => void; manyPeople: boolean }) {
  const c = colors(t);
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(t.id)}
        className={`flex w-full items-stretch gap-3 rounded-2xl border-l-4 bg-white px-3 py-3 text-left shadow-sm ring-1 ring-[var(--line)] transition active:scale-[0.99] ${c.bar}`}
      >
        <span className="flex w-12 shrink-0 flex-col text-xs tabular-nums">
          {t.time ? (
            <>
              <span className="font-bold text-slate-900">{t.time}</span>
              {t.endTime && <span className="text-[var(--muted)]">{t.endTime}</span>}
            </>
          ) : (
            <span className="font-semibold leading-tight text-[var(--muted)]">{el.calendar.allDay}</span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`flex items-center gap-1.5 font-semibold ${isDone(t) ? "text-slate-400 line-through" : "text-slate-900"}`}>
            <span className={isDone(t) ? "" : c.text}>
              <KindGlyph t={t} size={14} />
            </span>
            <span className="truncate">{who(t)}</span>
          </span>
          {what(t) && <span className={`mt-0.5 line-clamp-2 text-sm ${isDone(t) ? "text-slate-400" : "text-slate-600"}`}>{what(t)}</span>}
          {(t.projectName || (manyPeople && t.ownerName)) && (
            <span className="mt-1 block truncate text-xs text-[var(--muted)]">{[t.projectName, manyPeople ? t.ownerName : ""].filter(Boolean).join(" · ")}</span>
          )}
        </span>
        {isDone(t) && <span className="self-center font-bold text-emerald-600">✓</span>}
      </button>
    </li>
  );
}

function MonthGrid({ date, days, today, byDay, onOpen, dayHref }: { date: string; days: string[] } & Ctx) {
  const month = date.slice(0, 7);
  const MAX = 3;
  return (
    <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="grid shrink-0 grid-cols-7 border-b border-[var(--line)]">
        {days.slice(0, 7).map((d) => (
          <div key={d} className="py-2.5 text-center text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            {weekdayLabel(d)}
          </div>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-[minmax(7.5rem,1fr)] grid-cols-7 overflow-y-auto overscroll-contain">
        {days.map((d, i) => {
          const list = byDay.get(d) ?? [];
          const inMonth = d.slice(0, 7) === month;
          const isToday = d === today;
          return (
            <div
              key={d}
              className={`flex min-w-0 flex-col gap-1 border-slate-100 p-1.5 ${i % 7 ? "border-l" : ""} ${i >= 7 ? "border-t" : ""} ${inMonth ? (isWeekend(d) ? "bg-slate-50/50" : "") : "bg-slate-50/80"}`}
            >
              <Link
                href={dayHref(d)}
                aria-label={longDayLabel(d)}
                className={`grid size-7 place-items-center self-end rounded-full text-sm font-semibold tabular-nums transition ${isToday ? "bg-brand-600 text-white shadow-md shadow-brand-600/30" : inMonth ? "text-slate-900 hover:bg-slate-100" : "text-slate-400 hover:bg-slate-100"}`}
              >
                {dayNumber(d)}
              </Link>
              {list.slice(0, MAX).map((t) => (
                <Chip key={t.id} task={t} onOpen={onOpen} time />
              ))}
              {list.length > MAX && (
                <Link href={dayHref(d)} className="rounded-md px-1.5 py-0.5 text-xs font-semibold text-brand-700 hover:bg-brand-50">
                  {el.calendar.more(list.length - MAX)}
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** phones: the month as numbers with dots; a tap opens that day */
function MonthDots({ date, days, today, byDay, dayHref }: { date: string; days: string[] } & Ctx) {
  const month = date.slice(0, 7);
  return (
    <div className="card p-2">
      <div className="grid grid-cols-7">
        {days.slice(0, 7).map((d) => (
          <div key={d} className="py-1.5 text-center text-[10px] font-semibold uppercase text-[var(--muted)]">
            {weekdayLabel(d)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {days.map((d) => {
          const list = byDay.get(d) ?? [];
          const inMonth = d.slice(0, 7) === month;
          const isToday = d === today;
          return (
            <Link key={d} href={dayHref(d)} aria-label={longDayLabel(d)} className="flex flex-col items-center gap-1 rounded-xl py-1.5 transition active:scale-95 active:bg-slate-100">
              <span className={`grid size-9 place-items-center rounded-full text-sm font-semibold tabular-nums ${isToday ? "bg-brand-600 text-white" : inMonth ? "text-slate-900" : "text-slate-300"}`}>
                {dayNumber(d)}
              </span>
              <span className="flex h-1.5 gap-0.5">
                {list.slice(0, 3).map((t) => (
                  <span key={t.id} className={`size-1.5 rounded-full ${colors(t).dot}`} />
                ))}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/** "hh:mm" Athens, ticking each minute – client only, so the server render and hydration agree */
function useNow() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setNow(athensNowTime());
    tick();
    const t = window.setInterval(tick, 60_000);
    return () => window.clearInterval(t);
  }, []);
  return now;
}
