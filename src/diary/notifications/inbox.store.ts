import type { GradeChange } from "../domain/shared/changes.util";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useInbox = create(
  persist(() => ({ read: [] as string[] }), { name: "college.inbox" }),
);
export const gradeNoticeId = (owner: number, at: number) => "grades-" + owner + "-" + at;

export function gradeNotices(owner: number, history: GradeChange[]) {
  const batches = new Map<number, GradeChange[]>();
  for (const change of history) {
    const { at, after } = change;
    if (!after) continue;
    const rows = batches.get(at) ?? [];
    rows.push(change);
    batches.set(at, rows);
  }
  return Array.from(batches, ([at, rows]) => {
    const titles = rows.map(
      ({ name, before, after }) => name + " · " + (before ? before + " → " : "") + after,
    );
    return {
      at,
      rows,
      id: gradeNoticeId(owner, at),
      type: "grades" as const,
      title: titles.length > 2 ? titles[0] + " и ещё " + (titles.length - 1) : titles.join(" · "),
      time: new Date(at).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" }),
    };
  });
}
