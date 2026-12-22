import { score } from "../../../modules/helpers/grade-display.util";
import { useEffect, useMemo, useState } from "react";
import { useDiary, fetchMonth } from "../../state";
import { archiveReport, termResults, type Period } from "../../domain/grades/periods.util";
import { monthId, monthsBetween } from "../../domain/schedule/months.util";
import { Distribution } from "./GradeViews";
import { GradeSkeleton } from "../../../modules/ui/PageSkeleton";
import { AltArrowDownIcon } from "@solar-icons/react/outline/alt-arrow-down";
import type { GradeTab } from "../../../modules/components/grades/GradeChips";
import { GradeTile } from "../../../modules/ui/GradeTile";
import { open } from "../../../modules/libs/bottom-sheet";
import { TermGradeSheet } from "./GradeSheets";
import { Summary } from "./Summary";
import { Current } from "./Current";

export function Archive({
  period,
  tab,
  warming,
}: {
  period: Period;
  tab: GradeTab;
  warming: boolean;
}) {
  const { archiveDays, loaded, errors, profile, finals, performance } = useDiary();
  const months = useMemo(() => monthsBetween(period.start, period.end), [period]);
  const [request, retryLoad] = useState({ since: 0 });
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    const resume = () => {
      if (stopped) retryLoad((current) => ({ ...current }));
    };
    window.addEventListener("online", resume);
    return () => window.removeEventListener("online", resume);
  }, [stopped]);
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setStopped(false);
      let failed = false;
      for (const date of months) {
        const state = useDiary.getState();
        if (cancelled || state.profile !== profile) return;
        const key = monthId(date);
        if (state.loaded[key] && state.loaded[key] >= request.since && !state.errors[key]) continue;
        await fetchMonth(date, true);
        const updated = useDiary.getState();
        if (updated.errors[key] || !updated.loaded[key] || updated.loaded[key] < request.since) {
          failed = true;
        }
      }
      if (!cancelled) setStopped(failed);
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [months, request, profile]);
  const done = months
    .map(monthId)
    .filter((key) => loaded[key] && loaded[key] >= request.since && !errors[key]).length;
  const ready = done === months.length || stopped;
  const report = useMemo(
    () => (ready ? archiveReport(period, archiveDays, performance) : null),
    [ready, period, archiveDays, performance],
  );
  const results = useMemo(() => finals && termResults(period, finals), [period, finals]);
  const hasMarks = !!report?.performance.subjects.length;
  const title = period.course + " курс · " + period.semester + " семестр";
  const format = (d: Date) => d.toLocaleDateString("ru-RU");
  if (!report || warming)
    return (
      <>
        <GradeSkeleton chart={tab === "Общее"} />
        {!report && (
          <p role="status" className="text-sm text-secondary">
            Загружаем месяцы · {done} из {months.length}
          </p>
        )}
      </>
    );
  const finalsOnly = !report.performance.total && !!results?.summary.total;
  return (
    <>
      <p className="text-sm text-secondary">
        {format(period.start)} — {format(period.end)}
      </p>
      {stopped && (
        <button
          className="rounded-2xl bg-card p-3 text-left text-sm"
          onClick={() => retryLoad({ ...request })}
        >
          Загружено месяцев · {done} из {months.length}. Данные неполные · Повторить
        </button>
      )}
      {tab === "Общее" && finalsOnly && results && (
        <>
          <div className="flex items-center justify-between rounded-2xl bg-card p-4">
            Средний итоговый балл <b className="text-2xl">{score(results.summary.average)}</b>
          </div>
          <Distribution report={results.summary} finals />
          <p className="text-sm text-secondary">
            Дневник не передал даты оценок. Показаны итоги за весь семестр.
          </p>
        </>
      )}
      {tab === "Общее" && (hasMarks || report.list.length > 0) && (
        <Summary
          performance={report.performance}
          archive={report}
          incomplete={stopped}
          attendanceOnly={!hasMarks || finalsOnly}
        />
      )}
      {tab === "Текущие" && hasMarks && <Current performance={report.performance} />}
      {!stopped && !hasMarks && !(finalsOnly && tab === "Общее") && (
        <button
          className="min-h-11 text-left text-sm text-secondary"
          onClick={() => retryLoad({ since: Date.now() })}
        >
          Текущих оценок нет · Обновить
        </button>
      )}
      {results && results.rows.length > 0 && (
        <details className="group space-y-2" open={!hasMarks && tab === "Текущие"}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold">
            Итоги за семестр <AltArrowDownIcon className="group-open:rotate-180" size={18} />
          </summary>
          {results.rows.map((r, i) => (
            <button
              key={i}
              className="flex w-full items-center justify-between gap-3 rounded-2xl bg-card p-3 text-left active:bg-card-pressed"
              aria-haspopup="dialog"
              onClick={() =>
                open({
                  label: r.name,
                  element: <TermGradeSheet subject={r.name} period={title} mark={r.mark} />,
                })
              }
            >
              {r.name}
              <div className="w-10 shrink-0">
                <GradeTile compact grade={r.mark} />
              </div>
            </button>
          ))}
        </details>
      )}
    </>
  );
}
