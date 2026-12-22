import { cn } from "../../../../libs/clsx.util";
import type { Period } from "../../../../types/grade-history.type";

type Props = {
  period: Period;
  onChange: (period: Period) => void;
};

export function PeriodSwitch({ period, onChange }: Props) {
  return (
    <div
      aria-label="Период графика"
      role="group"
      className="flex flex-1 gap-1 rounded-2xl bg-card p-1"
    >
      {(["all", "week"] as const).map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={period === key}
          onClick={() => onChange(key)}
          className={cn(
            "min-h-9 flex-1 rounded-xl text-sm font-medium",
            "transition-colors duration-200",
            period === key ? "bg-sheet-card text-foreground" : "text-secondary",
          )}
        >
          {key === "all" ? "За семестр" : "За неделю"}
        </button>
      ))}
    </div>
  );
}
