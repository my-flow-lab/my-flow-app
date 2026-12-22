import { recap2026 } from "../domain/recap/recap.util";
import { DiaryError } from "../api/diary-client.service";
import { lessons, localDay, trackRoomChanges, summarize } from "../domain";
import { gradeChanges, scheduleChanges, type ScheduleBatch } from "../domain/shared/changes.util";
import type { Day, PerformanceCurrent } from "../api/contracts";
import { toKey } from "../../modules/helpers/calendar.util";
import { hasLessons } from "../domain/schedule/months.util";
import type { Data } from "./diary.store";

// Исходное состояние не меняем. Zustand применит результат одним обновлением.
export function updateSchedule(
  s: Data,
  result: Day[],
  target: "days" | "archiveDays",
  key: string,
  start: string,
  end: string,
  at: number,
): Partial<Data> {
  const archive = target === "archiveDays";
  if (!Array.isArray(result)) throw new DiaryError(422);
  const rows = lessons(result.filter(hasLessons), archive);
  const today = toKey(new Date(at));
  const confirmed = new Set(
    result
      .filter((d) => d && (Array.isArray(d.lessons) || d.isHoliday))
      .map((d) => localDay(d.date)),
  );
  // Пустой ответ сервера не доказывает отмену всех пар. Сохраняем предыдущую неделю.
  if (!archive && !confirmed.size && Object.keys(s.days).some((d) => d >= start && d <= end))
    throw new Error("Missing weekly schedule");
  const days = { ...s[target] };
  const changes: ScheduleBatch["items"] = [];
  if (!archive && s.loaded[key] && end >= today) {
    for (const day of [...confirmed].sort()) {
      if (day < start || day > end || day < today) continue;
      changes.push(...scheduleChanges(day, s.days[day] ?? [], rows[day] ?? []));
    }
  }
  for (const d of Object.keys(days)) if (d >= start && d <= end) delete days[d];
  for (const [d, items] of Object.entries(rows))
    if (d >= start && d <= end && items.length)
      days[d] = archive ? items : trackRoomChanges(s.days[d], items);
  return {
    [target]: days,
    loaded: { ...s.loaded, [key]: at },
    errors: { ...s.errors, [key]: "" },
    ...(changes.length
      ? { scheduleHistory: [{ at, items: changes }, ...(s.scheduleHistory ?? [])].slice(0, 30) }
      : {}),
  };
}

export function updateGrades(prior: Data, report: PerformanceCurrent, at: number): Partial<Data> {
  if (!Array.isArray(report?.daysWithMarksForSubject)) throw new DiaryError(422);
  const performance = summarize(report);

  const now = new Date(at);
  // После перехода на новый семестр не показываем старые оценки как удалённые.
  const gradePeriod = now.getFullYear() + "-" + (now.getMonth() < 8 ? 2 : 1);
  const changes =
    prior.performance && prior.gradePeriod === gradePeriod
      ? gradeChanges(prior.performance.subjects, performance.subjects, at)
      : [];
  const recap = recap2026(performance.subjects, toKey(now)) ?? prior.recap;
  return {
    performance,
    recap,
    gradePeriod,
    gradeCheckedAt: at,
    gradeHistory: [...changes, ...(prior.gradeHistory ?? [])].slice(0, 300),
    errors: { ...prior.errors, performance: "" },
  };
}
