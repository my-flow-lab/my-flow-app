import { ArrowRightUp, ArrowRightDown } from "@solar-icons/react-perf/category/style/Outline";
import { cn } from "../../../../libs/clsx.util";

type Props = {
  score: string;
  difference: number;
  dateLabel: string;
};

export function ScoreSummary({ score, difference, dateLabel }: Props) {
  const isPositive = difference >= 0;

  return (
    <div className="flex items-center justify-between">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-3xl font-semibold tracking-tight tabular-nums">{score}</span>

          {difference !== 0 && (
            <span
              className={cn(
                "flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
                isPositive ? "bg-grade-5/10 text-grade-5" : "bg-grade-2/10 text-grade-2",
              )}
            >
              {isPositive ? <ArrowRightUp size={12} /> : <ArrowRightDown size={12} />}

              <span className="tabular-nums">
                {isPositive ? "+" : ""}
                {difference.toFixed(2).replace(".", ",")}
              </span>
            </span>
          )}
        </div>

        <p className="mt-1 text-xs text-secondary">
          {difference === 0 ? "Средний балл" : "С начала периода"}
        </p>
      </div>

      <span className="shrink-0 rounded-xl bg-sheet-card px-3 py-1.5 text-sm tabular-nums">
        {dateLabel}
      </span>
    </div>
  );
}
