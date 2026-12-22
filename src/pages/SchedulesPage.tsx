import { useEffect } from "react";
import { useDiary, fetchWeek, weekId } from "../diary/state";
import { useCalendar, useClock } from "../modules/hooks/useCalendar";
import { NotificationBell } from "./NotificationsPage";
import { Calendar } from "../modules/components/schedules/Calendar";
import { formatDayLabel } from "../modules/helpers/calendar.util";
import { useText } from "../modules/stores/preferences.store";
import { CalendarList } from "../modules/components/schedules/CalendarList";
import { SchedulesList } from "../modules/components/schedules/SchedulesList";
import { WeeklyGradeCard } from "../modules/components/schedules/WeeklyGradeCard";
import { HeaderPage } from "../modules/ui/HeaderPage";
import "./schedules.css";

export function TodayPage() {
  const now = useClock();
  const t = useText();
  const key = weekId(now);
  const { loaded, errors } = useDiary();
  useEffect(() => {
    void fetchWeek(now);
  }, [key]);
  return (
    <>
      <HeaderPage name={t("Сегодня", "Today")} rightContent={<NotificationBell />} />
      <div className="flex flex-col gap-3 overflow-y-auto pb-24">
        <p className="font-medium text-secondary">{formatDayLabel(now)}</p>
        {errors[key] && (
          <button className="rounded-2xl bg-card p-3" onClick={() => void fetchWeek(now, true)}>
            {errors[key]} · {t("Повторить", "Retry")}
          </button>
        )}
        {loaded[key] ? (
          <SchedulesList date={now} now={now} />
        ) : (
          !errors[key] && <p>{t("Загрузка…", "Loading…")}</p>
        )}
      </div>
    </>
  );
}

export const SchedulesPage = () => {
  const cal = useCalendar();
  useDiary((s) => s.days);
  const key = weekId(cal.selected);
  const error = useDiary((s) => s.errors[key]);
  const ready = useDiary((s) => !!s.loaded[key]);
  useEffect(() => {
    void fetchWeek(cal.selected);
  }, [key]);
  return (
    <>
      <HeaderPage name="Журнал" rightContent={<NotificationBell />} />
      <div className="w-full flex flex-col overflow-y-auto gap-3 [scrollbar-width:none]">
        {ready ? (
          <WeeklyGradeCard date={cal.selected} />
        ) : (
          !error && (
            <div aria-hidden className="h-24 rounded-2xl bg-card motion-safe:animate-pulse" />
          )
        )}
        <Calendar cal={cal} />
        <CalendarList cal={cal} />
        {error && (
          <button
            className="rounded-2xl bg-card p-4"
            onClick={() => void fetchWeek(cal.selected, true)}
          >
            {error} · Повторить
          </button>
        )}
        {ready ? (
          <SchedulesList date={cal.selected} now={cal.now} />
        ) : (
          !error && <p>Загрузка расписания…</p>
        )}
      </div>
    </>
  );
};
