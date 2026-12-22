import type { MarkGroup, RealLesson } from "..";

export type GradeChange = {
  at: number;
  day: string;
  name: string;
  before?: string;
  after?: string;
};

export type ScheduleChange = {
  day: string;
  name: string;
  time: string;
  fields: { label: string; before?: string; after?: string }[];
};

export type ScheduleBatch = { at: number; items: ScheduleChange[] };

export { forecast } from "../grades/grade-math.util";
function byDay(groups: MarkGroup[]) {
  const map = new Map<string, { day: string; name: string; values: string[] }>();
  for (const { name, marks } of groups)
    for (const { day, mark } of marks) {
      if (!day) continue;
      const key = day + "|" + name.trim().toLowerCase();
      if (!map.has(key)) map.set(key, { name, day, values: [] });
      map.get(key)!.values.push(String(mark));
    }
  return map;
}

// Одинаковые оценки за один день учитываем поштучно. Set потерял бы повторную пятёрку.
export function gradeChanges(previous: MarkGroup[], next: MarkGroup[], at: number) {
  const old = byDay(previous),
    fresh = byDay(next);
  const result: GradeChange[] = [];
  for (const key of new Set([...old.keys(), ...fresh.keys()])) {
    const { day, name } = fresh.get(key) ?? old.get(key)!;
    const removed = [...(old.get(key)?.values ?? [])];
    const added = (fresh.get(key)?.values ?? []).filter((value) => {
      const index = removed.indexOf(value);
      if (index < 0) return true;
      removed.splice(index, 1);
      return false;
    });
    // Считаем оценку исправленной, только если осталась ровно одна возможная пара.
    if (removed.length === 1 && added.length === 1)
      result.push({ at, day, name, before: removed[0], after: added[0] });
    else {
      for (const before of removed) result.push({ at, day, name, before });
      for (const after of added) result.push({ at, day, name, after });
    }
  }
  return result;
}

type Lesson = Pick<RealLesson, "id" | "times" | "subject" | "floor" | "principal">;

const time = (l: Lesson) => l.times.start + "–" + l.times.end;

export function scheduleChanges(day: string, previous: Lesson[], next: Lesson[]) {
  const result: ScheduleChange[] = [];
  const old = new Set(previous),
    fresh = new Set(next);
  function match(same: (a: Lesson, b: Lesson) => boolean) {
    for (const a of old) {
      const b = [...fresh].find((l) => a.subject === l.subject && same(a, l));
      if (!b) continue;
      old.delete(a);
      fresh.delete(b);
      const fields: ScheduleChange["fields"] = [];
      for (const [label, before, after] of [
        ["Время", time(a), time(b)],
        ["Кабинет", a.floor, b.floor],
        ["Преподаватель", a.principal, b.principal],
      ]) {
        if (before !== after && before !== "—" && after !== "—")
          fields.push({ label, before, after });
      }
      if (fields.length) result.push({ day, name: b.subject, time: time(b), fields });
    }
  }
  match((a, b) => a.id === b.id && a.times.start === b.times.start);
  match((a, b) => a.times.start === b.times.start);
  match((a, b) => a.id === b.id);
  match(
    (a, b) =>
      [...old].filter((l) => l.subject === a.subject).length === 1 &&
      [...fresh].filter((l) => l.subject === b.subject).length === 1,
  );
  for (const a of old)
    result.push({
      day,
      name: a.subject,
      time: time(a),
      fields: [{ label: "Пара отменена", before: time(a) }],
    });
  for (const b of fresh)
    result.push({
      day,
      name: b.subject,
      time: time(b),
      fields: [{ label: "Новая пара", after: time(b) }],
    });
  return result;
}
