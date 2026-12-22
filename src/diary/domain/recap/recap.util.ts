import type { MarkGroup } from "..";

export function recap2026(groups: MarkGroup[], today: string) {
  const end = today < "2026-12-31" ? today : "2026-12-31";
  const months = [0, 0, 0, 0];
  const subjects = groups
    .map(({ name, marks }) => {
      const values = marks.flatMap(({ day, mark }) => {
        if (day < "2026-09-01" || day > end || typeof mark !== "number") return [];
        months[Number(day.slice(5, 7)) - 9]++;
        return [mark];
      });
      const sum = values.reduce((a, b) => a + b, 0);
      return {
        name,
        count: values.length,
        sum,
        average: sum / (values.length || 1),
        fives: values.filter((v) => v === 5).length,
      };
    })
    .filter((s) => s.count)
    .sort((a, b) => b.average - a.average || b.count - a.count);
  if (!subjects.length) return;
  const total = subjects.reduce((n, s) => n + s.count, 0);
  const average = subjects.reduce((n, s) => n + s.sum, 0) / total;
  const fives = subjects.reduce((n, s) => n + s.fives, 0);
  return { end, total, average, fives, months, best: subjects[0], count: subjects.length };
}

export type Recap = NonNullable<ReturnType<typeof recap2026>>;
