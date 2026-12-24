import { el } from "@/lib/i18n/el";
import { athensToday } from "@/lib/athens";
import { isDay, viewDays, type CalendarView } from "@/lib/calendar";
import { requireUser } from "@/server/auth/current-user";
import { calendarItems as calendarItemsSvc } from "@/server/services/task-service";
import { QueryHydration } from "@/components/query-hydration";
import { calendarQueryOptions } from "@/lib/query/options/tasks";
import { CalendarPageView } from "./calendar-page-view";

export const metadata = { title: el.calendar.title };

type SP = { view?: string; date?: string; p?: string };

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

  return (
    <QueryHydration
      prefetch={async (qc) =>
        qc.prefetchQuery(calendarQueryOptions(days[0], days[days.length - 1], people, () => calendarItemsSvc(people, days[0], days[days.length - 1])))
      }
    >
      <CalendarPageView view={view} date={date} today={today} people={people} meId={meId} back={back} />
    </QueryHydration>
  );
}