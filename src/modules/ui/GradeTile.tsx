const tones: Record<string, [string, string]> = {
  Зч: ["bg-violet-400/10", "bg-violet-400"],
  "5": ["bg-grade-5-soft", "bg-grade-5"],
  "4": ["bg-grade-4-soft", "bg-grade-4"],
  "3": ["bg-grade-3-soft", "bg-grade-3"],
  "2": ["bg-grade-2-soft", "bg-grade-2"],
};

export function GradeTile({
  grade,
  compact = false,
}: {
  grade: number | string;
  compact?: boolean;
}) {
  const [background, stripe] = tones[grade] ?? ["bg-grade-none-soft", "bg-grade-none"];
  const size = compact ? "h-9 text-base" : "h-11 text-xl";
  return (
    <span
      className={`relative flex w-full items-center justify-center overflow-hidden font-bold ${size} ${compact ? "rounded-[10px]" : "rounded-xl"} ${background}`}
    >
      <span aria-hidden className={`absolute inset-x-0 bottom-0 h-[2px] opacity-45 ${stripe}`} />
      {grade}
    </span>
  );
}
