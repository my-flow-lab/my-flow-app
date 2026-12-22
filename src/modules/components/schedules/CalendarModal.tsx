import { useEffect } from "react";
import { useDiary, fetchWeek } from "../../../diary/state";
import { useState } from "react";
import { AltArrowLeftIcon } from "@solar-icons/react/outline/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/outline/alt-arrow-right";
import { buildMonthGrid, formatMonthLabel, toKey, WEEKDAYS } from "../../helpers/calendar.util";
import { daily } from "../../helpers/timetable.util";
import { close } from "../../libs/bottom-sheet";
import type { CalendarState } from "../../hooks/useCalendar";

export function CalendarModal({ selected, select }: CalendarState) {
  const [month, setMonth] = useState(selected);
  const profile = useDiary((s) => s.profile);
  useDiary((s) => s.days);
  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    const days = buildMonthGrid(month.getFullYear(), month.getMonth());
    void (async () => {
      for (let i = 0; i < days.length && !cancelled; i += 7) await fetchWeek(days[i]);
    })();
    return () => {
      cancelled = true;
    };
  }, [month, profile]);
  const shift = (delta: number) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));
  const choose = (date: Date) => {
    select(date);
    close();
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold capitalize">{formatMonthLabel(month)}</h2>
        <button
          className="ml-auto grid size-11 place-items-center"
          aria-label="Предыдущий месяц"
          onClick={() => shift(-1)}
        >
          <AltArrowLeftIcon />
        </button>
        <button
          className="grid size-11 place-items-center"
          aria-label="Следующий месяц"
          onClick={() => shift(1)}
        >
          <AltArrowRightIcon />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-sm">
        {WEEKDAYS.map((day) => (
          <span className="pb-2 text-secondary" key={day}>
            {day}
          </span>
        ))}
        {buildMonthGrid(month.getFullYear(), month.getMonth()).map((day) => {
          const lessons = daily(day);
          const changed = lessons.some((l) => l.previous || l.cancelled);
          return (
            <button
              key={toKey(day)}
              onClick={() => choose(day)}
              aria-label={day.toLocaleDateString("ru-RU") + (changed ? ", есть изменения" : "")}
              aria-current={toKey(day) === toKey(new Date()) ? "date" : undefined}
              aria-pressed={toKey(day) === toKey(selected)}
              className="relative h-11 rounded-xl font-semibold aria-[current=date]:font-black aria-[current=date]:underline aria-pressed:bg-selected aria-pressed:text-on-selected aria-pressed:no-underline"
              style={{ opacity: day.getMonth() === month.getMonth() ? 1 : 0.45 }}
            >
              {day.getDate()}
              {!!lessons.length && (
                <span
                  className={`absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full ${changed ? "bg-grade-3" : "bg-current opacity-50"}`}
                />
              )}
            </button>
          );
        })}
      </div>
      <p className="text-center text-xs text-secondary">Точкой отмечены дни с занятиями</p>
      <button
        className="h-12 rounded-2xl bg-sheet-card font-semibold"
        onClick={() => choose(new Date())}
      >
        Сегодня
      </button>
    </div>
  );
}
