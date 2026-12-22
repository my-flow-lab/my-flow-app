import { cn } from "../../libs/clsx.util";

const tabs = ["Общее", "Текущие", "Итоговые", "Ведомость"] as const;

export type GradeTab = (typeof tabs)[number];

type Props = { active: GradeTab; onChange: (tab: GradeTab) => void };

export function GradeChips({ active, onChange }: Props) {
  return (
    <div role="group" aria-label="Разделы успеваемости" className="flex gap-1.5">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          aria-pressed={active === tab}
          onClick={() => onChange(tab)}
          className={cn(
            "min-h-10 flex-auto rounded-2xl px-1 text-[clamp(0.6875rem,3.65cqw,0.875rem)] font-semibold transition-colors",
            active === tab
              ? "bg-selected text-on-selected/80"
              : "bg-card text-foreground active:bg-card-pressed",
          )}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
