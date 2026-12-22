import { useState } from "react";
import { ChartNavigator, type WindowRange } from "./ChartNavigator";
import { createStore, useStore } from "zustand";
import type { GradeHistory, Period } from "../../../../types/grade-history.type";
import { PeriodSwitch } from "./PeriodSwitch";
import { ScoreChart } from "./ScoreChart";
import { ScoreSummary } from "./ScoreSummary";

type Selection = { period: Period; selected: number | null };

export const createSelection = () =>
  createStore<Selection>(() => ({ period: "all", selected: null }));

type Props = {
  history: GradeHistory;
  selection: ReturnType<typeof createSelection>;
  expanded?: boolean;
  expand?: React.ReactNode;
  archive?: boolean;
};

export function ScorePanel({ history, selection, expanded = false, archive, expand }: Props) {
  const { period: chosen, selected } = useStore(selection);
  const period = archive ? "all" : chosen;
  const items = history[period];
  const [zoom, setZoom] = useState<WindowRange | null>(null);
  const last = items.length - 1;
  const range = zoom ?? { start: 0, end: last };
  const index = Math.min(selected ?? last, last);

  function changeRange(next: WindowRange) {
    setZoom(next);
    const visible = Math.max(Math.ceil(next.start), Math.min(index, Math.floor(next.end)));
    if (visible !== index) selection.setState({ selected: visible });
  }

  const controls = (
    <div className="flex items-center justify-between gap-2">
      {archive ? (
        <h3 className="text-sm font-semibold text-secondary">Динамика за семестр</h3>
      ) : (
        <PeriodSwitch
          period={period}
          onChange={(next) => {
            setZoom(null);
            selection.setState({ period: next, selected: null });
          }}
        />
      )}
      {expand}
    </div>
  );
  if (!items.length)
    return (
      <div className="grid gap-3">
        {controls}
        <p className="rounded-2xl bg-card p-4 text-secondary">За этот период нет оценок</p>
      </div>
    );
  const current = items[index];
  const dateLabel = current.day ? `${current.day} ${current.label.toLowerCase()}` : current.label;
  const score = current.value.toFixed(2).replace(".", ",");

  return (
    <div className={expanded ? "flex flex-col gap-5" : "flex flex-col gap-2"}>
      {controls}
      <div className={expanded ? "grid gap-5" : "grid gap-5 rounded-2xl bg-card px-3 py-2.5"}>
        <ScoreSummary
          score={score}
          difference={current.value - items[Math.ceil(range.start)].value}
          dateLabel={dateLabel}
        />
        <ScoreChart
          key={period}
          items={items}
          index={index}
          onSelect={(selected) => selection.setState({ selected })}
          valueText={[dateLabel, score].join(", ")}
          expanded={expanded}
          range={range}
        />
      </div>
      {expanded && items.length > 1 && (
        <ChartNavigator key={period} items={items} range={range} onChange={changeRange} />
      )}
    </div>
  );
}
