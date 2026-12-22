import { useEffect, useState } from "react";
import { addDays, buildWeek, toKey } from "../helpers/calendar.util";
import { shortDate } from "../helpers/timetable.util";

export function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: number;
    const update = () => {
      window.clearTimeout(timer);
      setNow(new Date());
      // Align ticks with the minute boundary rather than letting interval drift accumulate.
      timer = window.setTimeout(update, 60000 - (Date.now() % 60000));
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return now;
}

export function useCalendar() {
  const now = useClock();
  const [picked, setPicked] = useState<Date | null>(null);
  // Null follows today automatically after midnight; an explicit choice stays fixed.
  const selected = picked ?? now;
  const week = buildWeek(selected);
  const select = (day: Date) => setPicked(toKey(day) === toKey(now) ? null : day);
  return {
    now,
    selected,
    week,
    select,
    label: shortDate(week[0]) + " – " + shortDate(week[6]),
    shift: (delta: number) => select(addDays(selected, delta * 7)),
  };
}

export type CalendarState = ReturnType<typeof useCalendar>;
