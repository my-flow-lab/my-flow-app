import { useDiary } from "../../diary/state/diary.store";
import { attendanceForDay } from "../../diary/domain";
import { addDays, startOfWeek, toKey } from "./calendar.util";

export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const clock = (now: Date) => now.getHours() * 60 + now.getMinutes();
export const shortDate = (date: Date) =>
  date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });

export function daily(date: Date): Session[] {
  return useDiary.getState().days[toKey(date)] ?? [];
}

export type Session = import("../../diary/domain").RealLesson;

// Включаем следующий понедельник, даже если на этой неделе пар больше нет.
export function nextSession(now: Date) {
  const currentMinute = clock(now);
  for (let offset = 0; offset <= 7; offset++) {
    const next = daily(addDays(now, offset)).find(
      (lesson) => !lesson.cancelled && (offset > 0 || minutes(lesson.times.end) > currentMinute),
    );
    if (next) return next;
  }
}

// В статистику не должны попасть предстоящие и ещё идущие занятия.
export function records(now: Date, weeks: number) {
  const absences = useDiary.getState().performance?.absences;
  const firstMonday = addDays(startOfWeek(now), -(weeks - 1) * 7);
  const today = toKey(now);
  const currentMinute = clock(now);
  const dates = Array.from({ length: weeks * 7 }, (_, index) => addDays(firstMonday, index));

  return dates
    .flatMap((day) => attendanceForDay(daily(day), absences?.[toKey(day)]))
    .filter((lesson) => {
      if (lesson.cancelled) return false;
      const date = toKey(lesson.date);
      return date < today || (date === today && minutes(lesson.times.end) <= currentMinute);
    })
    .map((lesson) => ({
      ...lesson,
      grade: lesson.details.grades.find((item) => /^[2-5]$/.test(item.mark))?.mark ?? null,
    }));
}
