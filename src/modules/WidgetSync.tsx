import { close } from "./libs/bottom-sheet";
import { sheetNavigationDone } from "./libs/bottom-sheet/history.util";
import { useDiary, weekId } from "../diary/state";
import { attendanceForDay } from "../diary/domain";
import { addDays } from "./helpers/calendar.util";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { useEffect } from "react";
import { useNavigate } from "react-router";
import { usePreferences } from "./stores/preferences.store";

const android = Capacitor.getPlatform() === "android";

const widgets = registerPlugin<{
  sync(options: { data: string }): Promise<void>;
  destination(): Promise<{ route?: string }>;
}>("PotokWidgets");

const decimal = (n: number) => n.toFixed(2).replace(".", ",");

function useWidgetData() {
  const theme = usePreferences((s) => s.theme);
  const live = useDiary();
  if (live.profile) {
    const report = live.performance;
    const series = report?.history.all.map((p) => p.value) ?? [];
    const first = series[0],
      last = series.at(-1);
    const difference = last == null ? 0 : last - first;
    const item = live.posts[0];
    const today = new Date();
    const ready = [0, -1, -2, -3].every((n) => {
      const key = weekId(addDays(today, 7 * n));
      return !!live.loaded[key] && !live.errors[key];
    });
    const timetable = Object.fromEntries(
      Object.entries(live.days)
        .filter(
          ([day]) =>
            Math.abs(new Date(day + "T12:00:00").getTime() - today.getTime()) < 30 * 86400000,
        )
        .map(([day, lessons]) => [
          day,
          attendanceForDay(lessons, report?.absences?.[day]).map((l) => [
            l.times.start,
            l.times.end,
            l.subject,
            l.floor,
            l.typeSubject,
            l.principal,
            !!l.absence,
          ]),
        ]),
    );
    return {
      theme,
      real: true,
      ready,
      timetable,
      values: series,
      pending: report?.twos.map((m) => m.name),
      score: report?.average == null ? "—" : decimal(report.average),
      change: series.length < 2 ? "" : (difference >= 0 ? "↗ +" : "↘ ") + decimal(difference),
      title:
        item?.title ??
        (live.loading ? "Загрузка…" : live.errors.posts ? "Нет данных" : "Нет объявлений"),
      author: item ? item.author + " · " + item.time : "Колледж",
    };
  }
  return { signedOut: true };
}

export function WidgetSync() {
  return android ? <AndroidSync /> : null;
}

function AndroidSync() {
  const snapshot = useWidgetData();
  const data = JSON.stringify(snapshot);
  const navigate = useNavigate();
  useEffect(() => {
    const timer = setTimeout(
      () => void widgets.sync({ data }).catch(console.error),
      snapshot.signedOut ? 0 : 350,
    );
    return () => clearTimeout(timer);
  }, [data, snapshot.signedOut]);
  useEffect(() => {
    const open = () =>
      widgets
        .destination()
        .then(async ({ route }) => {
          if (route) {
            close();
            await sheetNavigationDone();
          }
          if (route) navigate(route);
        })
        .catch(console.error);
    open();
    window.addEventListener("potok-widget", open);
    document.addEventListener("resume", open);
    return () => {
      window.removeEventListener("potok-widget", open);
      document.removeEventListener("resume", open);
    };
  }, [navigate]);
  return null;
}
