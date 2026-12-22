import { AbsenceTypesDescription, LessonType, LessonWorkType, type Day } from "../../api/contracts";
import type { ScheduleData, SubjectDetails } from "../../../modules/types/schedule.type";
import { markOf, localDay, hhmm, absenceCode } from "../shared/normalization.util";

export type RealLesson = ScheduleData & {
  details: SubjectDetails;
  subjectIndex: number;
  date: Date;
  slot: number;
  previous: string | null;
  cancelled: false;
  absence: string | null;
  late: boolean;
  uncertainTime?: boolean;
};

export function lessons(days: Day[], archive = false) {
  const byDate: Record<string, RealLesson[]> = {};
  for (const day of days) {
    const key = localDay(day.date);
    if (!key) continue;
    const date = new Date(key + "T00:00:00");
    const rows: RealLesson[] = [];
    for (const [slot, lesson] of (day.lessons ?? []).entries()) {
      if (!lesson || !("name" in lesson) || !lesson.name) continue;
      const times = { start: hhmm(lesson.startTime), end: hhmm(lesson.endTime) };
      if (!times.start || !times.end) {
        if (!archive) continue;
        times.start ||= "—";
        times.end ||= "—";
      }
      const id = key + "-" + (lesson.lessonId ?? slot);
      const book = lesson.gradebook,
        room = lesson.timetable?.classroom,
        teacher = lesson.timetable?.teacher;
      const principal =
        [teacher?.lastName, teacher?.firstName, teacher?.middleName].filter(Boolean).join(" ") ||
        "—";
      const floor = room?.name || "—",
        typeSubject = LessonType[book?.lessonType] || "Занятие";
      const grades: SubjectDetails["grades"] = [];
      // Одна работа может прийти и в журнале, и в списке заданий пары.
      const seen = new Set<number>();
      for (const task of [...(book?.tasks ?? []), ...(lesson.tasks ?? [])]) {
        const mark = markOf(task.mark);
        if (mark === null || (task.id != null && seen.has(task.id))) continue;
        seen.add(task.id);
        grades.push({
          id: id + "-" + grades.length,
          title: LessonWorkType[task.type] || "Работа",
          subtitle: task.topic || task.condition || "",
          mark: String(mark),
          markColor: "gray",
        });
      }
      const code =
        absenceCode(book?.absenceType) ??
        absenceCode("absenceType" in lesson ? lesson.absenceType : undefined);
      if (code)
        grades.push({
          id: id + "-absence",
          title: AbsenceTypesDescription[code],
          mark: code,
          subtitle: "",
          markColor: "gray",
        });
      rows.push({
        id,
        times,
        subject: lesson.name,
        principal,
        floor,
        typeSubject,
        subjectIndex: -1,
        date,
        slot,
        previous: null,
        cancelled: false,
        absence: code && code !== "О" ? AbsenceTypesDescription[code] : null,
        late: code === "О",
        details: {
          id,
          title: lesson.name,
          lessonType: typeSubject,
          time: times,
          building: room?.buildingName || "Аудитория",
          room: floor,
          topic: book?.themes?.join(", ") || "—",
          teacher: { name: principal },
          grades,
        },
      });
    }
    byDate[key] = rows.sort((a, b) => a.times.start.localeCompare(b.times.start));
  }
  return byDate;
}

export function trackRoomChanges(before: RealLesson[] = [], after: RealLesson[]) {
  const prior = new Map(before.map((lesson) => [lesson.id, lesson]));
  return after.map((lesson) => {
    const old = prior.get(lesson.id);
    if (
      !old ||
      old.subject !== lesson.subject ||
      old.times.start !== lesson.times.start ||
      old.floor === "—" ||
      lesson.floor === "—"
    )
      return lesson;
    return { ...lesson, previous: old.floor === lesson.floor ? old.previous : old.floor };
  });
}
