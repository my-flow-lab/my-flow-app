import { useDiary } from "../../../diary/state";
import type { RealLesson } from "../../../diary/domain";
import { GradeTile } from "../../ui/GradeTile";
import { Subtitle } from "../../ui/Subtitle";
import { shortDate } from "../../helpers/timetable.util";
import { toKey, buildWeek } from "../../helpers/calendar.util";
import { showLesson } from "./SchedulesList";

function weeklySubjects(lessons: RealLesson[]) {
  const groups = new Map<string, { lesson: RealLesson; mark: string; id: string }[]>();
  for (const lesson of lessons) {
    const subject = lesson.subject.trim();
    for (const { mark, id } of lesson.details.grades) {
      if (!/^(?:[2-5]|Зч)$/.test(mark)) continue;
      const entries = groups.get(subject) ?? [];
      entries.push({ lesson, mark, id });
      groups.set(subject, entries);
    }
  }
  return [...groups];
}

export function WeeklyGradeCard({ date }: { date: Date }) {
  const days = useDiary((s) => s.days);
  return <WeeklyGrades date={date} days={days} />;
}

export function WeeklyGrades({ date, days }: { date: Date; days: Record<string, RealLesson[]> }) {
  const week = buildWeek(date);
  const weekKey = toKey(week[0]);
  const subjects = weeklySubjects(week.flatMap((day) => days[toKey(day)] ?? []));
  return (
    <section className="flex min-w-0 flex-col gap-1.5">
      <Subtitle name="Оценки за неделю" />
      <div
        key={weekKey}
        className="journal-grades flex overflow-x-auto divide-x divide-hairline [scrollbar-width:none]"
      >
        {subjects.map(([subject, entries]) => (
          <div
            key={subject}
            role="group"
            aria-label={subject}
            className="flex shrink-0 flex-col items-center gap-1.5 px-3 first:pl-0 last:pr-0"
          >
            <div className="flex gap-1.5">
              {entries.map(({ lesson, mark, id }) => (
                <button
                  key={lesson.id + ":" + id}
                  className="size-11 shrink-0 rounded-xl active:opacity-70"
                  onClick={() => showLesson(lesson)}
                  aria-label={[subject, shortDate(lesson.date), lesson.times.start, mark].join(
                    ", ",
                  )}
                >
                  <GradeTile grade={mark} />
                </button>
              ))}
            </div>
            <span className="sticky left-0 right-0 line-clamp-2 min-w-20 max-w-[clamp(130px,38vw,168px)] text-center text-xs font-medium leading-4 text-secondary [overflow-wrap:anywhere] [text-wrap:balance]">
              {subject}
            </span>
          </div>
        ))}
        {!subjects.length && (
          <div className="w-full rounded-2xl bg-card p-3 text-sm text-secondary">
            За эту неделю пока нет оценок
          </div>
        )}
      </div>
    </section>
  );
}
