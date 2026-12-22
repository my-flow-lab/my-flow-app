import { score, gradePreview, tileWidth, gap } from "../../../modules/helpers/grade-display.util";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDiary, fetchWeek, weekId } from "../../state";
import { monthId } from "../../domain/schedule/months.util";
import type { Report } from "../../domain/grades/performance.util";
import { GradeTile } from "../../../modules/ui/GradeTile";
import { CalculatorButton } from "./Calculator";
import { open, push } from "../../../modules/libs/bottom-sheet";
import { SubjectDetailsView } from "../../../modules/components/bottom-sheets/SubjectDetailsView";

type Entry = { name: string; day: string; mark: string | number };

function MarkDetails({ entry }: { entry: Entry }) {
  const diary = useDiary();
  const date = new Date(entry.day + "T12:00:00");
  const archived = !!diary.loaded[monthId(date)];
  const key = entry.day && (archived ? monthId(date) : weekId(date));
  useEffect(() => {
    if (key && !archived) void fetchWeek(date);
  }, [key, archived]);
  const candidates = ((archived ? diary.archiveDays : diary.days)[entry.day] ?? []).filter(
    (l) =>
      l.subject.trim().toLowerCase() === entry.name.trim().toLowerCase() &&
      l.details.grades.some((g) => g.mark === String(entry.mark)),
  );
  return (
    <div className="space-y-3">
      <p className="text-secondary">
        {entry.day ? date.toLocaleDateString("ru-RU") : "Дата не указана"} · Оценка {entry.mark}
      </p>
      {candidates.length === 1 ? (
        <SubjectDetailsView details={candidates[0].details} />
      ) : (
        <>
          <h2 className="font-bold">{entry.name}</h2>
          <p>
            {diary.errors[key] ||
              (key && !diary.loaded[key] ? "Загрузка…" : "Нет однозначной связи с занятием")}
          </p>
        </>
      )}
    </div>
  );
}

type Subject = Report["subjects"][number];

function SubjectGrades({ subject }: { subject: Subject }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold leading-snug">{subject.name}</h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm text-secondary">Средний балл</p>
          <b className="text-2xl tabular-nums">{score(subject.average)}</b>
        </div>
        <CalculatorButton subject={subject} />
      </div>
      <h3 className="text-sm font-medium text-secondary">Все оценки · {subject.marks.length}</h3>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(48px,1fr))] gap-x-2 gap-y-3">
        {subject.marks.map((entry, i) => {
          const date = entry.day ? entry.day.split("-").reverse().join(".") : "";
          return (
            <button
              key={i}
              className="space-y-1 active:opacity-70"
              aria-label={"Оценка " + entry.mark + ", " + (date || "Дата не указана")}
              onClick={() => push({ label: subject.name, element: <MarkDetails entry={entry} /> })}
            >
              <GradeTile grade={entry.mark} />
              <span className="block text-xs tabular-nums text-secondary">
                {date.slice(0, 5) || "—"}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function Current({ performance }: { performance: Report }) {
  const firstRow = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);
  const subjects = useMemo(
    () =>
      performance.subjects.map((subject) => ({
        ...subject,
        marks: [...subject.marks].sort((a, b) => b.day.localeCompare(a.day)),
      })),
    [performance.subjects],
  );
  useLayoutEffect(() => {
    const row = firstRow.current;
    if (!row) return;
    setWidth(row.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(row);
    return () => observer.disconnect();
  }, [subjects[0]?.name]);
  if (!subjects.length) return <p>Пока нет оценок</p>;
  return (
    <>
      {subjects.map((subject, i) => {
        const { visible, hidden } = gradePreview(subject.marks.length, width);
        return (
          <button
            key={subject.name + i}
            type="button"
            aria-haspopup="dialog"
            className="min-w-0 space-y-3 rounded-2xl bg-card p-3 text-left active:bg-card-pressed"
            onClick={() =>
              open({
                label: subject.name,
                element: <SubjectGrades subject={subject} />,
                sizes: ["auto"],
              })
            }
          >
            <span className="flex items-start justify-between gap-2">
              <span className="font-semibold">{subject.name}</span>
              <b
                className="shrink-0 whitespace-nowrap tabular-nums"
                aria-label={"Средний балл " + score(subject.average)}
              >
                {score(subject.average)}
              </b>
            </span>
            <span
              ref={i === 0 ? firstRow : undefined}
              className="flex min-h-9 items-center"
              style={{ gap }}
            >
              {subject.marks.slice(0, visible).map((entry, j) => (
                <span key={j} style={{ width: tileWidth }}>
                  <GradeTile compact grade={entry.mark} />
                </span>
              ))}
              {hidden > 0 && (
                <span
                  className="grid h-9 place-items-center rounded-[10px] bg-foreground/10 text-sm font-semibold tabular-nums"
                  style={{ width: tileWidth }}
                  aria-label={"Ещё оценок: " + hidden}
                >
                  +{hidden}
                </span>
              )}
              {!subject.marks.length && (
                <span className="text-sm text-secondary">Пока нет оценок</span>
              )}
            </span>
          </button>
        );
      })}
    </>
  );
}
