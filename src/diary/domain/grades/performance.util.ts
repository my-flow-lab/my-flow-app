import { AbsenceTypesDescription, type PerformanceCurrent } from "../../api/contracts";
import { toKey, startOfWeek } from "../../../modules/helpers/calendar.util";
import { markOf, localDay, absenceCode } from "../shared/normalization.util";
import type { Absences } from "../schedule/attendance.util";

export function summarize(report: PerformanceCurrent, now = new Date()) {
  const absences: Absences = {};
  const groups = report.daysWithMarksForSubject.map((subject) => {
    const marks = (subject.daysWithMarks ?? [])
      .flatMap((d) => {
        const day = localDay(d.day);
        const name = subject.subjectName;
        const code = absenceCode(d.absenceType);
        if (day && name && code && code !== "О") {
          (absences[day] ??= []).push({ name, reason: AbsenceTypesDescription[code] });
        }
        return (d.markValues ?? []).flatMap((raw) => {
          const mark = markOf(raw);
          return mark === null ? [] : [{ mark, day, name }];
        });
      })
      .sort((a, b) => a.day.localeCompare(b.day));
    return { name: subject.subjectName, marks };
  });
  return summarizeGroups(groups, now, absences);
}

export type MarkGroup = {
  name: string;
  marks: { name: string; day: string; mark: string | number }[];
};

function subjectAverage({ name, marks }: MarkGroup) {
  const numeric = marks
    .map((entry) => entry.mark)
    .filter((mark): mark is number => typeof mark === "number");
  const sum = numeric.reduce((total, mark) => total + mark, 0);
  return { name, marks, average: numeric.length ? sum / numeric.length : null };
}

// Один день даёт одну точку. Каждая оценка влияет на среднее с одинаковым весом,
// даже если в понедельник было три работы, а во вторник только одна.
function gradeHistory(marks: MarkGroup["marks"], now: Date) {
  const today = toKey(now);
  const byDay = new Map<string, number[]>();
  for (const { day, mark } of marks) {
    if (typeof mark !== "number" || !day || day > today) continue;
    const values = byDay.get(day) ?? [];
    values.push(mark);
    byDay.set(day, values);
  }

  const dates = [...byDay.keys()].sort();
  function points(from: string) {
    let count = 0;
    let sum = 0;

    return dates
      .filter((key) => key >= from)
      .map((key) => {
        for (const mark of byDay.get(key)!) {
          sum += mark;
          count++;
        }

        const date = new Date(key + "T12:00:00");
        return {
          day: date.getDate(),
          label: date.toLocaleDateString("ru-RU", { month: "short" }),
          value: sum / count,
        };
      });
  }

  return { all: points(""), week: points(toKey(startOfWeek(now))) };
}

export function summarizeGroups(groups: MarkGroup[], now: Date, absences: Absences = {}) {
  const subjects = groups.map(subjectAverage);
  const marks = subjects.flatMap((subject) => subject.marks);
  const grades = [5, 4, 3, 2].map((rating) => ({
    rating,
    count: marks.filter((item) => item.mark === rating).length,
  }));
  const total = grades.reduce((count, grade) => count + grade.count, 0);
  const sum = grades.reduce((sum, grade) => sum + grade.rating * grade.count, 0);

  return {
    subjects,
    grades,
    total,
    average: total ? sum / total : null,
    twos: marks.filter((item) => item.mark === 2),
    absences,
    history: gradeHistory(marks, now),
  };
}

export type Report = ReturnType<typeof summarizeGroups>;
