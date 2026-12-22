import type { AcademicRecord } from "../../api/contracts";
import { toKey } from "../../../modules/helpers/calendar.util";
import { attendanceForDay, markOf, summarizeGroups, type MarkGroup, type RealLesson } from "..";

export type Period = {
  course: number;
  semester: number;
  year: number;
  termId?: number;
  start: Date;
  end: Date;
  current: boolean;
};

export function periods(record: AcademicRecord, now = new Date()): Period[] {
  const years = [...record.academicYears].sort((a, b) => a.number - b.number);
  const schoolYear = now.getFullYear() - Number(now.getMonth() < 8);
  const half = now.getMonth() >= 8 ? 1 : 2;
  const active = years.flatMap((y) =>
    (y.terms ?? []).filter((t) => t.isActive).map((t) => ({ y, t })),
  );
  const anchor = active.length === 1 ? active[0] : undefined;
  const first = years[0]?.number;
  if (!first) return [];
  // В разных версиях дневника номер года означает календарный год или курс.
  const latest = anchor?.y.number ?? years.at(-1)?.number;
  if (!latest) return [];
  const firstYear = first >= 1000 ? first : schoolYear - latest + 1;
  const currentCourse = schoolYear - firstYear + 1;
  if (currentCourse < 1 || currentCourse > 10) return [];
  const currentHalf = anchor ? ((anchor.t.number - 1) % 2) + 1 : half;
  const result: Period[] = [];
  for (let course = 1; course <= currentCourse; course++) {
    const year = firstYear + course - 1;
    const source = years.find((y) => y.number === (first >= 1000 ? year : course));
    for (const semester of [1, 2]) {
      if (course === currentCourse && semester > currentHalf) continue;
      const term = source?.terms?.find((t) => ((t.number - 1) % 2) + 1 === semester);
      result.push({
        course,
        semester,
        year,
        termId: term?.id,
        current: course === currentCourse && semester === currentHalf,
        start: semester === 1 ? new Date(year, 8, 1) : new Date(year + 1, 0, 1),
        end: semester === 1 ? new Date(year, 11, 31) : new Date(year + 1, 7, 31),
      });
    }
  }
  return result;
}

export function termResults(period: Period, record: AcademicRecord) {
  const termId = period.termId;
  const rows = record.subjects.flatMap((subject) => {
    const mark = termId == null ? null : markOf(subject.marks?.[termId]);
    return mark == null ? [] : [{ name: subject.name, mark }];
  });
  const summary = summarizeGroups(
    rows.map(({ name, mark }) => ({
      name,
      marks: [{ name, mark, day: "" }],
    })),
    period.end,
  );
  return { rows, summary };
}

export function archiveReport(
  period: Period,
  days: Record<string, RealLesson[]>,
  performance?: ReturnType<typeof summarizeGroups>,
) {
  const start = toKey(period.start),
    end = toKey(period.end);
  const list = Object.keys(days)
    .filter((key) => key >= start && key <= end)
    .sort()
    .flatMap((key) => attendanceForDay(days[key], performance?.absences?.[key]));
  const groups = new Map<string, MarkGroup>();
  for (const lesson of list) {
    const name = lesson.subject.trim();
    const group = groups.get(name) ?? { name, marks: [] as MarkGroup["marks"] };
    for (const g of lesson.details.grades) {
      const mark = g.mark === "Зч" || g.mark === "Нз" ? g.mark : markOf(g.mark);
      if (mark !== null) group.marks.push({ name, mark, day: toKey(lesson.date) });
    }
    groups.set(name, group);
  }
  // Some records contain dated grades even when the timetable is unavailable.
  // Use one source at a time so the same work is never counted twice.
  const fromLessons = [...groups.values()].filter((group) => group.marks.length);
  const dated = fromLessons.length
    ? fromLessons
    : (performance?.subjects ?? [])
        .map(({ name, marks }) => ({
          name,
          marks: marks.filter((m) => m.day >= start && m.day <= end),
        }))
        .filter((group) => group.marks.length);
  const report = summarizeGroups(dated, period.end);
  return { list, performance: { ...report, history: { all: report.history.all, week: [] } } };
}
