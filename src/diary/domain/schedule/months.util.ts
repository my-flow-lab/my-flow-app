import { toKey } from "../../../modules/helpers/calendar.util";
import type { Day } from "../../api/contracts";

export const monthId = (date: Date) => toKey(date).slice(0, 7);

export function monthRange(date: Date) {
  const start = monthId(date) + "-01";
  const end = toKey(new Date(date.getFullYear(), date.getMonth() + 1, 0));
  return { start, end };
}

export function monthsBetween(start: Date, end: Date) {
  const months: Date[] = [];
  for (
    let d = new Date(start.getFullYear(), start.getMonth(), 1);
    d <= end;
    d = new Date(d.getFullYear(), d.getMonth() + 1, 1)
  )
    months.push(d);
  return months;
}

export function hasLessons(day: Day | null) {
  return Array.isArray(day?.lessons) && day.lessons.length > 0;
}

// Недельный запрос может перейти границу месяца. Более длинные запросы разрешены только внутри месяца.
export function validLessonRange(start: string, end: string) {
  const a = Date.parse(start),
    b = Date.parse(end);
  if (
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    b < a ||
    new Date(a).toISOString().slice(0, 10) !== start ||
    new Date(b).toISOString().slice(0, 10) !== end
  )
    return false;
  return b - a <= 6 * 86400000 || start.slice(0, 7) === end.slice(0, 7);
}
