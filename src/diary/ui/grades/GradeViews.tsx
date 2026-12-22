import { AltArrowDownIcon } from "@solar-icons/react/outline/alt-arrow-down";
import type { Report } from "../../domain/grades/performance.util";
import { score } from "../../../modules/helpers/grade-display.util";

export function Distribution({ report, finals = false }: { report: Report; finals?: boolean }) {
  return (
    <section className="rounded-2xl bg-card p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="font-semibold">{finals ? "Итоговые оценки" : "Распределение оценок"}</h3>
        <span className="text-sm text-secondary">Всего · {report.total}</span>
      </div>
      <ul className="space-y-2.5">
        {report.grades.map(({ rating, count }) => (
          <li key={rating} className="flex items-center gap-3 text-sm tabular-nums">
            <b>{rating}</b>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-foreground/10">
              <div
                className="grade-bar h-full rounded-full bg-foreground/80"
                style={{ width: (100 * count) / (report.total || 1) + "%" }}
              />
            </div>
            <span className="min-w-7 text-right">{count}</span>
            <span className="w-11 text-right text-secondary">
              {report.total ? Math.round((count / report.total) * 100) + "%" : "—"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Overview({ report }: { report: Report }) {
  return (
    <details className="group rounded-2xl bg-card">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
        <span className="flex-1 text-sm text-secondary">
          Средний балл
          <b className="mt-1 block text-3xl font-semibold tracking-tight text-foreground">
            {score(report.average)}
          </b>
        </span>
        <span className="flex-1 text-sm text-secondary">
          Всего оценок
          <b className="mt-1 block text-3xl font-semibold tracking-tight text-foreground">
            {report.total}
          </b>
        </span>
        <AltArrowDownIcon size={18} className="text-secondary group-open:rotate-180" />
      </summary>
      <Distribution report={report} />
    </details>
  );
}
