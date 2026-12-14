"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { fmtDate } from "@/lib/format";
import { athensNowTime, dayNumber, layoutLanes, longDayLabel, minutes, weekdayLabel, type CalendarView } from "@/lib/calendar";
import type { Task } from "@/server/domain/types";
import { kindMeta } from "../kind-icon";
import { Modal } from "../modal";
import { TaskActions } from "../task-actions";

const HOUR_PX = 52;
/** a call / email is a moment; a meeting without an end gets an hour */
const DEFAULT_MIN = { TASK: 30, CALL: 30, EMAIL: 30, MEETING: 60 } as const;

const kindOf = (t: Task) => t.kind ?? "TASK";
/** indent (% of the column) per overlap lane: up to 22%, never pushing the last block past the middle */
const indent = (lanes: number) => (lanes > 1 ? Math.min(22, 50 / (lanes - 1)) : 0);
const done = (t: Task) => t.status === "DONE";
/** the block / chip colours: the type's own, grey when done */
const tone = (t: Task) => (done(t) ? "bg-slate-100 text-slate-500 border-slate-200" : `${kindMeta(kindOf(t)).bubble} border-transparent`);
const label = (t: Task) => t.doctorName || t.title || el.timeline.kinds[kindOf(t)];
/** one-line chips: customer · what (two tasks for the same doctor must not look alike) */
const chipText = (t: Task) => [t.doctorName, t.title].filter(Boolean).join(" · ") || el.timeline.kinds[kindOf(t)];

/**
 * The calendar grid: day / week = hours down the side, timed items as blocks (overlaps side by side), tasks (a due
 * date, no time) in the «Όλη μέρα» row; month = day cells with the first items and «+N». Tapping an item opens it
 * with the same actions as the pending lists (complete, next action, edit, delete).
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
  // a day's own view, keeping whose calendar it is (?p)
  const sp = useSearchParams();
  const dayHref = (d: string) => {
    const q = new URLSearchParams(sp.toString());
    q.set("view", "day");
    q.set("date", d);
    return `/calendar?${q}`;
  };
  const open = openId ? items.find((t) => t.id === openId) : undefined;
  const byDay = new Map<string, Task[]>();
  for (const t of items) byDay.set(t.dueDate, [...(byDay.get(t.dueDate) ?? []), t]);

  return (
    <>
      {view === "month" ? (
        <MonthGrid date={date} days={days} today={today} byDay={byDay} onOpen={setOpenId} dayHref={dayHref} />
      ) : (
        <TimeGrid days={days} today={today} byDay={byDay} onOpen={setOpenId} manyPeople={manyPeople} dayHref={dayHref} />
      )}
      {items.length === 0 && <p className="text-center text-sm text-[var(--muted)]">{el.calendar.empty}</p>}
      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? el.timeline.kinds[kindOf(open)] : ""}>
        {open && <ItemDetail task={open} meId={meId} back={back} />}
      </Modal>
    </>
  );
}

function ItemDetail({ task, meId, back }: { task: Task; meId: string; back: string }) {
  const when = task.time ? `${fmtDate(task.dueDate)} · ${task.time}${task.endTime ? `–${task.endTime}` : ""}` : fmtDate(task.dueDate);
  return (
    <div className="flex flex-col gap-4 overflow-y-auto px-5 pb-5 pt-2 text-left">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-[var(--muted)]">{el.calendar.when}</dt>
        <dd className="font-medium tabular-nums">{when}</dd>
        <dt className="text-[var(--muted)]">{el.calendar.status}</dt>
        <dd className="font-medium">{done(task) ? el.pending.statusDone : el.pending.statusOpen}</dd>
        {task.doctorId && (
          <>
            <dt className="text-[var(--muted)]">{el.calendar.customer}</dt>
            <dd>
              <Link href={`/customers/${task.doctorId}`} className="font-medium text-brand-700 hover:underline">
                {task.doctorName ?? `#${task.doctorId}`}
              </Link>
            </dd>
          </>
        )}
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
      {task.title && <p className="whitespace-pre-line break-words rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-800">{task.title}</p>}
      <TaskActions task={task} meId={meId} back={back} />
    </div>
  );
}

function Chip({ task, onOpen, time }: { task: Task; onOpen: (id: string) => void; time?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(task.id)}
      className={`flex w-full min-w-0 items-center gap-1 truncate rounded-md border px-1.5 py-0.5 text-left text-xs font-medium ${tone(task)} ${done(task) ? "line-through" : ""}`}
      title={`${el.timeline.kinds[kindOf(task)]} · ${chipText(task)}`}
    >
      {time && task.time && <span className="shrink-0 tabular-nums">{task.time}</span>}
      <span className="truncate">{chipText(task)}</span>
    </button>
  );
}

function DayHead({ day, today, href }: { day: string; today: string; href: string }) {
  const isToday = day === today;
  return (
    <Link href={href} className="flex flex-col items-center gap-0.5 py-2 hover:bg-slate-50" aria-label={longDayLabel(day)}>
      <span className="text-xs font-medium uppercase text-[var(--muted)]">{weekdayLabel(day)}</span>
      <span className={`grid size-8 place-items-center rounded-full text-sm font-semibold tabular-nums ${isToday ? "bg-brand-600 text-white" : "text-slate-900"}`}>
        {dayNumber(day)}
      </span>
    </Link>
  );
}

function TimeGrid({
  days,
  today,
  byDay,
  onOpen,
  manyPeople,
  dayHref,
}: {
  days: string[];
  today: string;
  byDay: Map<string, Task[]>;
  onOpen: (id: string) => void;
  manyPeople: boolean;
  dayHref: (d: string) => string;
}) {
  const timed = days.flatMap((d) => (byDay.get(d) ?? []).filter((t) => t.time));
  // 07:00–21:00, stretched to fit anything earlier / later
  const first = Math.min(7, ...timed.map((t) => Math.floor(minutes(t.time!) / 60)));
  const last = Math.max(21, ...timed.map((t) => Math.ceil((minutes(t.endTime ?? t.time!) + DEFAULT_MIN[kindOf(t)]) / 60)));
  const hours = Array.from({ length: Math.min(24, last) - first }, (_, i) => first + i);
  const cols = `3.5rem repeat(${days.length}, minmax(0, 1fr))`;
  const now = useNow();

  return (
    <div className="card overflow-x-auto">
      <div className={days.length > 1 ? "min-w-[720px]" : ""}>
        <div className="grid border-b border-[var(--line)]" style={{ gridTemplateColumns: cols }}>
          <div />
          {days.map((d) => (
            <DayHead key={d} day={d} today={today} href={dayHref(d)} />
          ))}
        </div>
        {/* tasks: a due date, no time */}
        <div className="grid border-b border-[var(--line)]" style={{ gridTemplateColumns: cols }}>
          <div className="px-1 py-2 text-right text-[10px] font-medium uppercase leading-tight text-[var(--muted)]">{el.calendar.allDay}</div>
          {days.map((d) => (
            <div key={d} className="flex min-h-10 flex-col gap-1 border-l border-[var(--line)] p-1">
              {(byDay.get(d) ?? [])
                .filter((t) => !t.time)
                .map((t) => (
                  <Chip key={t.id} task={t} onOpen={onOpen} />
                ))}
            </div>
          ))}
        </div>
        <div className="grid" style={{ gridTemplateColumns: cols }}>
          <div className="relative">
            {hours.map((h) => (
              <div key={h} className="relative pr-2 text-right text-xs tabular-nums text-[var(--muted)]" style={{ height: HOUR_PX }}>
                <span className="relative -top-2">{String(h).padStart(2, "0")}:00</span>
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
                  return { t, start, end: Math.max(end, start + 20) };
                }),
            );
            return (
              <div key={d} className={`relative border-l border-[var(--line)] ${d === today ? "bg-brand-50/30" : ""}`} style={{ height: hours.length * HOUR_PX }}>
                {hours.map((h) => (
                  <div key={h} className="border-t border-slate-100" style={{ height: HOUR_PX }} />
                ))}
                {d === today && now && minutes(now) >= first * 60 && minutes(now) <= (first + hours.length) * 60 && (
                  <div aria-hidden className="absolute inset-x-0 z-[2] h-0.5 bg-danger-500" style={{ top: ((minutes(now) - first * 60) / 60) * HOUR_PX }} />
                )}
                {blocks.map(({ t, start, end, lane, lanes }) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onOpen(t.id)}
                    title={`${t.time}${t.endTime ? `–${t.endTime}` : ""} · ${el.timeline.kinds[kindOf(t)]} · ${label(t)}`}
                    className={`absolute overflow-hidden rounded-lg border px-1.5 py-1 text-left text-xs leading-tight shadow-sm ring-2 ring-white hover:brightness-95 ${tone(t)}`}
                    style={{
                      top: ((start - first * 60) / 60) * HOUR_PX + 1,
                      height: ((end - start) / 60) * HOUR_PX - 2,
                      // overlaps cascade: each later block indented and on top, all keep at least half the column
                      left: `calc(${lane * indent(lanes)}% + 2px)`,
                      width: `calc(${100 - lane * indent(lanes)}% - 4px)`,
                      zIndex: 1 + lane,
                    }}
                  >
                    <span className={`block truncate font-semibold ${done(t) ? "line-through" : ""}`}>
                      <span className="tabular-nums">{t.time}</span> {label(t)}
                    </span>
                    {t.title && t.doctorName && <span className="block truncate opacity-80">{t.title}</span>}
                    {manyPeople && t.ownerName && <span className="block truncate opacity-70">{t.ownerName}</span>}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MonthGrid({
  date,
  days,
  today,
  byDay,
  onOpen,
  dayHref,
}: {
  date: string;
  days: string[];
  today: string;
  byDay: Map<string, Task[]>;
  onOpen: (id: string) => void;
  dayHref: (d: string) => string;
}) {
  const month = date.slice(0, 7);
  const MAX = 3;
  return (
    <div className="card overflow-x-auto">
      <div className="grid min-w-[720px] grid-cols-7">
        {days.slice(0, 7).map((d) => (
          <div key={d} className="border-b border-[var(--line)] py-2 text-center text-xs font-medium uppercase text-[var(--muted)]">
            {weekdayLabel(d)}
          </div>
        ))}
        {days.map((d, i) => {
          const list = byDay.get(d) ?? [];
          const isToday = d === today;
          return (
            <div key={d} className={`flex min-h-28 flex-col gap-1 border-[var(--line)] p-1.5 ${i % 7 ? "border-l" : ""} ${i >= 7 ? "border-t" : ""} ${d.slice(0, 7) === month ? "" : "bg-slate-50/70"}`}>
              <Link
                href={dayHref(d)}
                aria-label={longDayLabel(d)}
                className={`grid size-7 place-items-center self-end rounded-full text-sm font-semibold tabular-nums hover:bg-slate-100 ${isToday ? "bg-brand-600 text-white hover:bg-brand-700" : d.slice(0, 7) === month ? "text-slate-900" : "text-[var(--muted)]"}`}
              >
                {dayNumber(d)}
              </Link>
              {list.slice(0, MAX).map((t) => (
                <Chip key={t.id} task={t} onOpen={onOpen} time />
              ))}
              {list.length > MAX && (
                <Link href={dayHref(d)} className="px-1.5 text-xs font-medium text-brand-700 hover:underline">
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
