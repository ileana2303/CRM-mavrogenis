"use client";

import { el } from "@/lib/i18n/el";
import { isDay, viewDays, type CalendarView } from "@/lib/calendar";
import { CalendarToolbar } from "@/components/calendar/calendar-toolbar";
import { CalendarBody } from "@/components/calendar/calendar-body";
import { CalendarFrame } from "@/components/calendar/calendar-frame";
import { useCalendarQuery } from "@/hooks/queries/tasks";
import { useQueryErrorToast } from "@/hooks/use-query-error-toast";
import type { Task } from "@/server/domain/types";

export function CalendarPageView({
  view,
  date,
  today,
  people,
  meId,
  back,
}: {
  view: CalendarView;
  date: string;
  today: string;
  people: string[];
  meId: string;
  back: string;
}) {
  const days = viewDays(view, date);
  const { data, error, isError } = useCalendarQuery(days[0], days[days.length - 1], people);
  const items = (data ?? []) as Task[];
  useQueryErrorToast(error, isError, el.calendar.loadError);

  return (
    <CalendarFrame>
      <CalendarToolbar view={view} date={date} today={today} people={people} meId={meId} />
      <CalendarBody view={view} date={date} days={days} today={today} items={isError ? [] : items} meId={meId} back={back} manyPeople={people.length > 1} />
    </CalendarFrame>
  );
}