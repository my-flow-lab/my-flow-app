import { ArrowRightUpIcon } from "@solar-icons/react/outline/arrow-right-up";

export const panel = "overflow-hidden rounded-2xl bg-card";
export const row =
  "flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm";
export const rule = "divide-y divide-hairline";
export const caption = "px-1 text-sm font-medium text-secondary";
export function PlaceholderRows({ labels }: { labels: string[] }) {
  return (
    <ul className={panel + " " + rule}>
      {labels.map((label) => (
        <li key={label} className={row + " text-secondary"} aria-disabled="true">
          <span>{label}</span>
          <ArrowRightUpIcon size={16} className="shrink-0 text-muted" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
}
