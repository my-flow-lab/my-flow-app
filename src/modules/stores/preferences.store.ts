import { useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import { create } from "zustand";
import { persist } from "zustand/middleware";

type Preferences = {
  diagnostics: boolean;
  notifications: Record<"grades" | "schedule" | "news", boolean>;
  theme: "dark" | "light" | "system";
  language: "ru" | "en";
};

export const usePreferences = create<Preferences>()(
  persist<Preferences>(
    () => ({
      diagnostics: false,
      notifications: { grades: false, schedule: true, news: false },
      theme: "dark",
      language: "ru",
    }),
    { name: "college.preferences" },
  ),
);

let transition: ViewTransition | undefined;

export function changeTheme(theme: Preferences["theme"], input: HTMLInputElement) {
  const root = document.documentElement;
  const light =
    theme === "light" ||
    (theme === "system" && matchMedia("(prefers-color-scheme: light)").matches);
  const apply = () => usePreferences.setState({ theme });
  transition?.skipTransition();
  transition = undefined;
  root.classList.remove("theme-changing");
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    root.dataset.theme === (light ? "light" : "dark")
  )
    return apply();
  const rect = input.getBoundingClientRect();
  const x = rect.left + rect.width / 2,
    y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty("--theme-origin", x + "px " + y + "px");
  root.style.setProperty("--theme-radius", Math.ceil(radius) + "px");
  root.classList.add("theme-changing");
  const current = (transition = document.startViewTransition(() => {
    if (transition === current) flushSync(apply);
  }));
  void current.finished.finally(() => {
    if (transition !== current) return;
    transition = undefined;
    root.classList.remove("theme-changing");
    root.style.removeProperty("--theme-origin");
    root.style.removeProperty("--theme-radius");
  });
}

const translate = {
  ru: (ru: string, _en: string) => ru,
  en: (_ru: string, en: string) => en,
};

export function useText() {
  return translate[usePreferences((state) => state.language)];
}

export function PreferencesSync() {
  const theme = usePreferences((state) => state.theme);
  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    function update() {
      const light = theme === "light" || (theme === "system" && media.matches);
      document.documentElement.dataset.theme = light ? "light" : "dark";
    }
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [theme]);
  return null;
}
