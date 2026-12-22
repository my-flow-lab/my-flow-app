import { RetryGrades } from "./RetryGrades";
import { Summary } from "./Summary";
import { Archive } from "./Archive";
import { Current } from "./Current";
import { useEffect, useMemo, useState } from "react";
import { useDiary, refreshDiary } from "../../state";
import { periods } from "../../domain/grades/periods.util";
import { SemesterPicker } from "../../../modules/components/grades/general/SemesterPicker";
import { markOf } from "../../domain";
import { Examinations } from "../../api/contracts";
import { GradeSkeleton } from "../../../modules/ui/PageSkeleton";
import type { GradeTab } from "../../../modules/components/grades/GradeChips";
import { GradeTile } from "../../../modules/ui/GradeTile";
import { open } from "../../../modules/libs/bottom-sheet";
import { TermGradeSheet } from "./GradeSheets";

export { gradePreview } from "../../../modules/helpers/grade-display.util";

export function DiaryGrades({ tab }: { tab: GradeTab }) {
  const { profile, performance, finals, statement, errors, loading } = useDiary();
  const options = useMemo(() => (finals ? periods(finals) : []), [finals]);
  const choice = useDiary((s) => s.selectedSemester);
  const choose = (selectedSemester: number) => useDiary.setState({ selectedSemester });
  const period = options.find((p) => p.course * 2 - 2 + p.semester === choice) ?? options.at(-1);
  const [warming, setWarming] = useState(
    () =>
      typeof window !== "undefined" &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (!warming) return;
    const timer = setTimeout(() => setWarming(false), 260);
    return () => clearTimeout(timer);
  }, [warming]);
  if (tab === "Общее" || tab === "Текущие")
    return (
      <>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold text-secondary">
            {tab === "Общее" ? "Сводка" : "Предметы"}
          </h2>
          {!period && !errors.finals && (
            <button
              className="rounded-2xl bg-card px-3 py-2 text-sm"
              onClick={() => void refreshDiary()}
            >
              {loading ? "Загрузка…" : "Обновить курсы"}
            </button>
          )}
          {period && (
            <SemesterPicker
              options={options}
              value={period.course * 2 - 2 + period.semester}
              onChange={choose}
            />
          )}
        </div>
        {errors.finals && <RetryGrades message={"Не удалось загрузить курсы"} />}
        {period && !period.current ? (
          <Archive key={period.start.getTime()} period={period} tab={tab} warming={warming} />
        ) : errors.performance ? (
          <RetryGrades message={errors.performance} />
        ) : !performance || warming ? (
          <GradeSkeleton chart={tab === "Общее"} />
        ) : tab === "Общее" ? (
          <Summary performance={performance} />
        ) : (
          <Current performance={performance} />
        )}
      </>
    );
  const key = tab === "Итоговые" ? "finals" : "statement";
  if (errors[key]) return <RetryGrades message={errors[key]} />;
  if (!profile || !(key === "finals" ? finals : statement))
    return loading ? <GradeSkeleton /> : <p>Данные не получены</p>;
  if (tab === "Итоговые" && finals)
    return (
      <>
        {!finals.subjects.some((s) => Object.keys(s.marks ?? {}).length) && (
          <p>Нет итоговых оценок</p>
        )}
        {finals.subjects
          .filter((s) => Object.keys(s.marks ?? {}).length)
          .map((s, i) => (
            <article key={i} className="space-y-3 rounded-2xl bg-card p-3">
              <h3 className="font-semibold">{s.name}</h3>
              <div className="flex flex-wrap gap-x-5 gap-y-3">
                {finals.academicYears.map((year) => {
                  const terms = (year.terms ?? []).filter((term) =>
                    Object.hasOwn(s.marks, term.id),
                  );
                  if (!terms.length) return null;
                  return (
                    <div key={year.id} className="flex items-start gap-3">
                      <span className="flex h-11 items-center text-sm font-medium text-secondary">
                        {year.number} курс
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {terms.map((term) => {
                          const mark = markOf(s.marks[term.id]);
                          const period = year.number + " курс · " + term.number + " семестр";
                          return (
                            <button
                              key={term.id}
                              className="flex flex-col items-center gap-1 rounded-xl active:opacity-70"
                              aria-label={period + ", " + (mark ?? "Нет оценки")}
                              aria-haspopup="dialog"
                              onClick={() =>
                                open({
                                  label: s.name,
                                  element: (
                                    <TermGradeSheet subject={s.name} period={period} mark={mark} />
                                  ),
                                })
                              }
                            >
                              <div className="size-11">
                                <GradeTile grade={mark ?? "—"} />
                              </div>
                              <span className="whitespace-nowrap text-xs text-secondary">
                                {term.number} сем.
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="flex items-center justify-between text-sm text-secondary">
                Итоговая оценка <b>{markOf(s.finalMark) ?? "—"}</b>
              </p>
            </article>
          ))}
      </>
    );
  if (!statement) return null;
  const rows = [
    ...statement.subjects,
    ...(statement.profModules ?? []),
    ...(statement.courseWorks ?? []),
  ];
  return (
    <>
      <h2 className="font-semibold">
        {statement.termNumber} семестр {statement.departmentName && "· " + statement.departmentName}
      </h2>
      {!rows.length && <p>Нет записей в ведомости</p>}
      {rows.map((s, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl bg-card p-3">
          <div className="flex-1">
            <b>{s.name}</b>
            <p className="text-sm text-secondary">
              {s.examinationType && Examinations[s.examinationType]} {s.teacher?.lastName}
            </p>
          </div>
          <div className="w-10">
            <GradeTile compact grade={markOf(s.marks?.[profile.id]) ?? "—"} />
          </div>
        </div>
      ))}
    </>
  );
}
