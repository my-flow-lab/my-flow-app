import type { WindowRange } from "./ChartNavigator";
import { useMemo } from "react";
import { cn } from "../../../../libs/clsx.util";
import type { ScorePoint } from "../../../../types/grade-history.type";
import { buildChart, grades, HEIGHT } from "./geometry.util";
import { ScoreCurve } from "./ScoreCurve";

type Props = {
  items: ScorePoint[];
  index: number;
  onSelect: (index: number) => void;
  valueText: string;
  expanded: boolean;
  range: WindowRange;
};

export function ScoreChart({ items, index, onSelect, valueText, expanded, range }: Props) {
  const chart = useMemo(() => buildChart(items), [items]);
  const { points } = chart;
  const { start, end } = range;
  const first = Math.ceil(start);
  const last = Math.floor(end);
  const position = (i: number) => (end === start ? 50 : ((i - start) / (end - start)) * 100);
  const zoomed = start > 0 || end < items.length - 1;
  const count = Math.min(4, last - first + 1);
  const ticks = zoomed
    ? Array.from({ length: count }, (_, n) => {
        const i = first + Math.round(((last - first) * n) / Math.max(1, count - 1));
        const { day, label } = items[i];
        return { i, label: day ? day + " " + label.toLowerCase() : label };
      })
    : chart.ticks.length === 1 && items[0].day
      ? items.flatMap(({ day }, i) =>
          last < 7 || i % Math.ceil(last / 5) === 0 ? [{ i, label: String(day) }] : [],
        )
      : chart.ticks;
  let prior = -Infinity;
  const visibleTicks = ticks.filter(({ i }) => {
    if (position(i) - prior < (zoomed ? 24 : 14)) return false;
    prior = position(i);
    return true;
  });
  const height = expanded
    ? "h-[clamp(10rem,calc(92dvh_-_25rem_-_env(safe-area-inset-bottom)),30rem)]"
    : "h-[clamp(120px,18dvh,158px)]";
  const dotSize = last - first >= 6 ? "size-1" : "size-1.5";

  return (
    <div className="flex gap-3">
      <div className={cn("flex flex-col justify-between text-xs text-secondary", height)}>
        {grades.map((grade) => (
          <span key={grade} className="leading-none">
            {grade}
          </span>
        ))}
      </div>

      <div className="min-w-0 flex-1 px-2">
        <div className={cn("relative", height)}>
          <ScoreCurve chart={chart} index={index} range={range} />

          {points.map(
            (point, i) =>
              i >= first &&
              i <= last &&
              (i === index || last - first < 24) && (
                <div
                  key={i}
                  className={cn(
                    "absolute -translate-x-1/2 -translate-y-1/2",
                    "rounded-full bg-foreground ",
                    i === index ? "size-3 ring-5 ring-foreground/15" : dotSize,
                  )}
                  style={{
                    left: `${position(i)}%`,
                    top: `${(point.y / HEIGHT) * 100}%`,
                  }}
                />
              ),
          )}

          {items.length > 1 && (
            <input
              type="range"
              min={first}
              max={last}
              value={index}
              aria-label="Выбрать точку графика"
              aria-valuetext={valueText}
              onChange={(e) => onSelect(Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          )}
        </div>

        <div className="relative mt-3 h-5">
          {visibleTicks.map(({ label, i }) => (
            <span
              key={i}
              className={cn(
                "absolute whitespace-nowrap text-xs transition-colors",
                (
                  zoomed
                    ? i === index
                    : chart.ticks.length === 1
                      ? i === index
                      : label === items[index].label
                )
                  ? "font-semibold text-foreground"
                  : "text-secondary",
              )}
              style={{
                left: `${position(i)}%`,
                transform: `translateX(-${position(i)}%)`,
              }}
            >
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
