import { AbsenceTypesDescription } from "../../api/contracts";
import type { RealLesson } from "./lessons.util";

export type Absences = Record<string, { name: string; reason: string }[]>;

const subjectKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

// В отчёте есть только день и предмет. При нескольких парах помечаем время как неточное. Здесь нельзя удваивать пропуски из журнала.
export function attendanceForDay(rows: RealLesson[], reported: Absences[string] = []) {
  if (!reported.length) return rows;
  const result = rows.slice();
  for (const { name, reason } of reported) {
    const matches = result.filter((row) => subjectKey(row.subject) === subjectKey(name));
    if (
      matches.some(
        (row) =>
          row.absence === reason ||
          row.absence === AbsenceTypesDescription.Н ||
          (row.absence && reason === AbsenceTypesDescription.Н),
      )
    )
      continue;
    const available = matches.filter((row) => !row.absence && !row.late);
    if (!available.length) continue;
    const row = available[0];
    result[result.indexOf(row)] = { ...row, absence: reason, uncertainTime: available.length > 1 };
  }
  return result;
}
