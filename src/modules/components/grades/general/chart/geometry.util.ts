import type { ScorePoint } from "../../../../types/grade-history.type";

export const WIDTH = 300;
export const HEIGHT = 150;
export const grades = [5, 4, 3, 2];

export function gradeY(value: number) {
  return ((5 - value) / 3) * HEIGHT;
}

export function buildChart(items: ScorePoint[]) {
  const ticks = items.flatMap(({ label }, i) =>
    label === items[i - 1]?.label ? [] : [{ label, i }],
  );

  const points = items.map((item, i) => ({
    x: items.length === 1 ? WIDTH / 2 : (i / (items.length - 1)) * WIDTH,
    y: gradeY(item.value),
  }));

  const path = points.reduce((result, point, i) => {
    if (!i) return `M ${point.x} ${point.y}`;

    const prev = points[i - 1];
    const middle = (prev.x + point.x) / 2;

    return `${result} C ${middle} ${prev.y},
      ${middle} ${point.y}, ${point.x} ${point.y}`;
  }, "");

  return { points, ticks, path };
}

export type Chart = ReturnType<typeof buildChart>;
