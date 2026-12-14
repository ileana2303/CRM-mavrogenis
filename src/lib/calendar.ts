/**
 * Date maths for the calendar on "yyyy-mm-dd" strings (Athens calendar days). Computed in UTC on purpose: a day is a
 * label here, not an instant, so DST never shifts it. Weeks start on Monday (Greece).
 */
import { TZ } from "./athens";

export type CalendarView = "day" | "week" | "month";

const toUtc = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
};
const fromUtc = (t: Date) => t.toISOString().slice(0, 10);

export const isDay = (v: string | undefined): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(toUtc(v).getTime());

export function addDays(d: string, n: number): string {
  const t = toUtc(d);
  t.setUTCDate(t.getUTCDate() + n);
  return fromUtc(t);
}

export function addMonths(d: string, n: number): string {
  const t = toUtc(d);
  const day = t.getUTCDate();
  t.setUTCDate(1);
  t.setUTCMonth(t.getUTCMonth() + n);
  // 31 Jan + 1 month → 28/29 Feb, not 3 Mar
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(day, last));
  return fromUtc(t);
}

/** Monday of the week of `d` */
export function weekStart(d: string): string {
  const dow = (toUtc(d).getUTCDay() + 6) % 7; // Mon 0 … Sun 6
  return addDays(d, -dow);
}

export const monthStart = (d: string) => `${d.slice(0, 7)}-01`;

/** the days a view shows: 1, 7, or whole weeks covering the month (Mon … Sun) */
export function viewDays(view: CalendarView, d: string): string[] {
  if (view === "day") return [d];
  if (view === "week") return Array.from({ length: 7 }, (_, i) => addDays(weekStart(d), i));
  const first = weekStart(monthStart(d));
  const lastOfMonth = addDays(addMonths(monthStart(d), 1), -1);
  const days: string[] = [];
  for (let x = first; x <= lastOfMonth || days.length % 7 !== 0; x = addDays(x, 1)) days.push(x);
  return days;
}

/** where «‹ ›» go */
export function shift(view: CalendarView, d: string, dir: 1 | -1): string {
  return view === "month" ? addMonths(d, dir) : addDays(d, dir * (view === "week" ? 7 : 1));
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("el-GR", { timeZone: "UTC", ...opts });
const weekdayShort = fmt({ weekday: "short" });
const dayMonth = fmt({ day: "numeric", month: "long" });
const dayMonthYear = fmt({ day: "numeric", month: "long", year: "numeric" });
const monthYear = fmt({ month: "long", year: "numeric" });
const longDay = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });

export const weekdayLabel = (d: string) => weekdayShort.format(toUtc(d));
export const dayNumber = (d: string) => toUtc(d).getUTCDate();
export const longDayLabel = (d: string) => longDay.format(toUtc(d));

/** the heading: «14 – 20 Δεκεμβρίου 2026», «Δεκέμβριος 2026», «Δευτέρα 14 Δεκεμβρίου 2026» */
export function rangeTitle(view: CalendarView, d: string): string {
  if (view === "day") return longDayLabel(d);
  if (view === "month") return monthYear.format(toUtc(d));
  const days = viewDays("week", d);
  const a = toUtc(days[0]);
  const b = toUtc(days[6]);
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${dayMonthYear.format(a)} – ${dayMonthYear.format(b)}`;
  if (a.getUTCMonth() === b.getUTCMonth()) return `${a.getUTCDate()} – ${dayMonthYear.format(b)}`;
  return `${dayMonth.format(a)} – ${dayMonthYear.format(b)}`;
}

/** "hh:mm" → minutes after midnight */
export const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** "hh:mm" now in Athens */
export function athensNowTime(): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
}

/**
 * Side-by-side lanes for overlapping blocks of one day: each block gets its lane and how many lanes its overlap
 * group needs (its width = 1 / lanes).
 */
export function layoutLanes<T extends { start: number; end: number }>(blocks: T[]): Array<T & { lane: number; lanes: number }> {
  const sorted = [...blocks].sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Array<T & { lane: number; lanes: number }> = [];
  let group: Array<T & { lane: number; lanes: number }> = [];
  let groupEnd = -1;
  const flush = () => {
    const lanes = Math.max(1, ...group.map((g) => g.lane + 1));
    for (const g of group) g.lanes = lanes;
    out.push(...group);
    group = [];
  };
  for (const b of sorted) {
    if (group.length && b.start >= groupEnd) flush();
    const laneEnds: number[] = [];
    for (const g of group) laneEnds[g.lane] = Math.max(laneEnds[g.lane] ?? -1, g.end);
    let lane = laneEnds.findIndex((e) => e <= b.start);
    if (lane < 0) lane = laneEnds.length;
    group.push({ ...b, lane, lanes: 1 });
    groupEnd = Math.max(groupEnd, b.end);
  }
  if (group.length) flush();
  return out;
}
