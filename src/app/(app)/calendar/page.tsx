import { unstable_rethrow } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { athensToday } from "@/lib/athens";
import { isDay, viewDays, type CalendarView } from "@/lib/calendar";
import { requireUser } from "@/server/auth/current-user";
import { calendarItems } from "@/server/services/task-service";
import { PageTitle } from "@/components/ui";
import { CalendarToolbar } from "@/components/calendar/calendar-toolbar";
import { CalendarBody } from "@/components/calendar/calendar-body";

export const metadata = { title: el.calendar.title };

type SP = { view?: string; date?: string; p?: string };

/**
 * «Ημερολόγιο»: the planned tasks, calls, emails and meetings (getPendings by date – no arrivals / departures) of the
 * logged-in salesperson, or of the people picked in the filter (?p=59,450). Done items show grey.
 * URL = state: ?view=day|week|month&date=yyyy-mm-dd&p=…
 */
export default async function CalendarPage({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await requireUser();
  const meId = session.s1Prsn ?? session.userId;
  const sp = await searchParams;
  const view: CalendarView = sp.view === "day" || sp.view === "month" ? sp.view : "week";
  const today = athensToday();
  const date = isDay(sp.date) ? sp.date : today;
  const picked = (sp.p ?? "").split(",").filter((x) => /^\d+$/.test(x));
  const people = picked.length ? [...new Set(picked)] : [meId];
  const days = viewDays(view, date);

  const qs = new URLSearchParams({ view, date, ...(picked.length ? { p: people.join(",") } : {}) });
  const back = `/calendar?${qs}`;

  let items: Awaited<ReturnType<typeof calendarItems>> = [];
  let error: string | null = null;
  try {
    items = await calendarItems(people, days[0], days[days.length - 1]);
  } catch (e) {
    unstable_rethrow(e); // expired session → /login
    console.error("[calendar] load failed", e);
    error = e instanceof Error ? e.message : String(e);
  }

  return (
    <div className="flex flex-col gap-4">
      <PageTitle>{el.calendar.title}</PageTitle>
      <CalendarToolbar view={view} date={date} today={today} people={people} meId={meId} />
      {error ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <p className="font-semibold">{el.calendar.loadError}</p>
          <p className="mt-0.5 break-words">{error}</p>
        </div>
      ) : (
        <CalendarBody view={view} date={date} days={days} today={today} items={items} meId={meId} back={back} manyPeople={people.length > 1} />
      )}
    </div>
  );
}
