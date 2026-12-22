import { create } from "zustand";
import { persist } from "zustand/middleware";

export const routes = [
  "/schedule",
  "/grades",
  "/news",
  "/profile",
  "/today",
  "/grades/finals",
  "/notifications",
  "/profile/bells",
  "/profile/teachers",
  "/profile/settings",
] as const;

export type Destination = (typeof routes)[number];

export const defaults = routes.slice(0, 4);

export function assignTab(tabs: Destination[], index: number, to: Destination) {
  const next = [...tabs];
  const existing = tabs.indexOf(to);
  if (existing >= 0) next[existing] = tabs[index];
  next[index] = to;
  return next;
}

export function activeTab(tabs: Destination[], path: string) {
  const matches = tabs.filter((to) => path === to || path.startsWith(to + "/"));
  const best = matches.sort((a, b) => b.length - a.length)[0];
  return best ? tabs.indexOf(best) : path === "/notifications" ? tabs.indexOf("/schedule") : -1;
}

export const useNavigation = create(
  persist(() => ({ tabs: defaults }), {
    name: "potok.navigation",
    merge(saved, current) {
      const tabs = (saved as typeof current | undefined)?.tabs;
      return Array.isArray(tabs) &&
        tabs.length === defaults.length &&
        new Set(tabs).size === tabs.length &&
        tabs.every((to) => routes.includes(to))
        ? { tabs }
        : current;
    },
  }),
);

export type Gesture = {
  id: number;
  x: number;
  y: number;
  left: number;
  width: number;
  from: number;
  axis?: "x" | "y";
};

export function tabWeight(position: number, index: number) {
  const t = Math.max(0, 1 - Math.abs(position - index));
  return t * t * (3 - 2 * t);
}

export function trackTab(start: Gesture, x: number, y: number, count: number) {
  const dx = x - start.x,
    dy = y - start.y;
  if (!start.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 8)
    start.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
  if (start.axis === "y")
    return { mode: dy <= -40 ? "menu" : "cancel", index: start.from } as const;
  if (!start.axis) return { mode: "tap", index: start.from } as const;
  const slot = ((x - start.left) / start.width) * count;
  const position = Math.max(0, Math.min(count - 1, slot - 0.5));
  return { mode: "slide", index: Math.round(position), position } as const;
}
