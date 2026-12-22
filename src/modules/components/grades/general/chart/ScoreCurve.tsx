import type { WindowRange } from "./ChartNavigator";
import { useId } from "react";
import { type Chart, grades, gradeY, HEIGHT, WIDTH } from "./geometry.util";

type Props = {
  chart: Chart;
  index: number;
  range: WindowRange;
};

export function ScoreCurve({ chart, index, range }: Props) {
  const { points, path } = chart;
  const step = WIDTH / Math.max(1, points.length - 1);
  const gradient = "grade-" + useId().replaceAll(":", "");

  return (
    <svg
      viewBox={`${range.start * step} 0 ${points.length === 1 ? WIDTH : (range.end - range.start) * step} ${HEIGHT}`}
      preserveAspectRatio="none"
      className="h-full w-full overflow-hidden"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity=".2" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>

      {grades.map(gradeY).map((y) => (
        <line
          key={y}
          x1="0"
          x2={WIDTH}
          y1={y}
          y2={y}
          stroke="currentColor"
          strokeOpacity=".1"
          strokeDasharray="4 5"
          vectorEffect="non-scaling-stroke"
        />
      ))}

      <path d={`${path} L ${WIDTH} ${HEIGHT} L 0 ${HEIGHT} Z`} fill={`url(#${gradient})`} />

      <path
        className="grade-curve"
        pathLength="1"
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />

      <line
        x1={points[index].x}
        x2={points[index].x}
        y1={points[index].y}
        y2={HEIGHT}
        stroke="currentColor"
        strokeOpacity=".3"
        strokeDasharray="3 4"
      />
    </svg>
  );
}
