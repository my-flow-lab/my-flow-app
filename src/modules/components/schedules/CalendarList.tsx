import { useRef } from "react";
import { WEEKDAYS, toKey } from "../../helpers/calendar.util";
import type { CalendarState } from "../../hooks/useCalendar";
import { daily } from "../../helpers/timetable.util";

export function CalendarList({ cal }: { cal: CalendarState }) {
  const start = useRef<React.Touch | null>(null);
  return (
    <div
      className="grid touch-pan-y grid-cols-7 rounded-2xl bg-card p-1"
      onTouchStart={(e) => {
        start.current = e.touches[0];
      }}
      onTouchEnd={(e) => {
        if (!start.current) return;
        const end = e.changedTouches[0];
        const dx = end.clientX - start.current.clientX;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(end.clientY - start.current.clientY))
          cal.shift(dx < 0 ? 1 : -1);
        start.current = null;
      }}
    >
      {cal.week.map((date, i) => (
        <button
          key={toKey(date)}
          aria-pressed={toKey(date) === toKey(cal.selected)}
          aria-label={date.toLocaleDateString("ru-RU")}
          onClick={() => cal.select(date)}
          className="journal-day relative flex h-12 flex-col items-center justify-center rounded-xl text-sm font-semibold aria-pressed:bg-selected aria-pressed:text-on-selected"
        >
          <span className="text-xs opacity-70">{WEEKDAYS[i]}</span>
          {date.getDate()}
          {daily(date).some((l) => l.previous || l.cancelled) && (
            <span className="absolute bottom-1 size-1 rounded-full bg-grade-3" />
          )}
        </button>
      ))}
    </div>
  );
}
