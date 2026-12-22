import { useMemo, useRef, type PointerEvent } from "react";
import type { ScorePoint } from "../../../../types/grade-history.type";
import { buildChart, HEIGHT, WIDTH } from "./geometry.util";

export type WindowRange = { start: number; end: number };

type Part = "start" | "end" | "move";

type Props = {
  items: ScorePoint[];
  range: WindowRange;
  onChange: (range: WindowRange) => void;
};

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

export function ChartNavigator({ items, range, onChange }: Props) {
  const { path } = useMemo(() => buildChart(items), [items]);
  const drag = useRef<{
    part: Part;
    origin: WindowRange;
    x: number;
    id: number;
  } | null>(null);
  const last = items.length - 1;
  const minSpan = Math.min(last, last > 10 ? 3 : 2);
  const { start, end } = range;

  function move(part: Part, origin: WindowRange, delta: number) {
    const { start, end } = origin;
    if (part === "start") {
      onChange({ start: clamp(start + delta, 0, end - minSpan), end });
    } else if (part === "end") {
      onChange({ start, end: clamp(end + delta, start + minSpan, last) });
    } else {
      const shift = clamp(delta, -start, last - end);
      onChange({ start: start + shift, end: end + shift });
    }
  }

  function begin(e: PointerEvent<HTMLDivElement>, part: Part) {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { part, origin: range, x: e.clientX, id: e.pointerId };
  }

  function handle(part: "start" | "end") {
    const left = part === "start";
    const value = range[part];
    const point = items[Math.round(value)];
    return (
      <div
        role="slider"
        tabIndex={0}
        aria-label={left ? "Начало интервала" : "Конец интервала"}
        aria-valuemin={left ? 0 : start + minSpan}
        aria-valuemax={left ? end - minSpan : last}
        aria-valuenow={value}
        aria-valuetext={[point.day, point.label].filter(Boolean).join(" ")}
        onPointerDown={(e) => begin(e, part)}
        onKeyDown={(e) => {
          const steps: Record<string, number> = {
            ArrowLeft: -1,
            ArrowRight: 1,
            Home: -last,
            End: last,
          };
          if (!(e.key in steps)) return;
          e.preventDefault();
          move(part, range, steps[e.key]);
        }}
        className={
          left
            ? "absolute inset-y-0 -left-4 w-7 cursor-ew-resize"
            : "absolute inset-y-0 -right-4 w-7 cursor-ew-resize"
        }
      >
        <span
          className={`absolute inset-y-0 grid w-4 place-items-center bg-selected ${left ? "left-0 rounded-l-xl" : "right-0 rounded-r-xl"}`}
        >
          <span className="h-4 w-0.5 rounded-full bg-on-selected/70" />
        </span>
      </div>
    );
  }

  return (
    <div
      className="relative mx-4 h-14 touch-none select-none"
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        move(d.part, d.origin, ((e.clientX - d.x) * last) / e.currentTarget.clientWidth);
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      onDoubleClick={() => onChange({ start: 0, end: last })}
    >
      <div className="absolute inset-y-0 -inset-x-4 overflow-hidden rounded-xl bg-sheet-card">
        <svg
          aria-hidden="true"
          className="absolute inset-x-4 top-1 h-12 w-[calc(100%_-_2rem)] text-foreground/80"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
        >
          <path
            d={`${path} L ${WIDTH} ${HEIGHT} L 0 ${HEIGHT} Z`}
            fill="currentColor"
            opacity=".12"
          />
          <path
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div
          className="absolute inset-y-0 left-0 bg-on-selected/60"
          style={{ width: `calc((100% - 2rem) * ${start / last})` }}
        />
        <div
          className="absolute inset-y-0 right-0 bg-on-selected/60"
          style={{ width: `calc((100% - 2rem) * ${1 - end / last})` }}
        />
      </div>
      <div
        className="absolute inset-y-0"
        style={{ left: `${(100 * start) / last}%`, right: `${100 * (1 - end / last)}%` }}
      >
        <div
          className="absolute inset-0 cursor-grab border-y-2 border-selected active:cursor-grabbing"
          onPointerDown={(e) => begin(e, "move")}
        />
        {handle("start")}
        {handle("end")}
      </div>
    </div>
  );
}
