import { useEffect } from "react";
import { dismiss, notify } from "../../modules/libs/notices";
import { useText } from "../../modules/stores/preferences.store";
import { useDiary } from "../state/diary.store";
import { refreshDiary, fetchWeek, refreshOnResume, offline } from "../state";

export function useDiaryRefresh() {
  const profile = useDiary((s) => s.profile);
  const unavailable = useDiary((s) => s.unavailable);
  const storageError = useDiary((s) => s.storageError);
  const synced = useDiary((s) => s.synced);
  const t = useText();
  useEffect(() => {
    if (!storageError) return;
    notify({
      id: "vault",
      text: t("Не удалось сохранить данные на устройстве", "Could not save data on this device"),
      details: t(
        "Дневник доступен в текущем сеансе. После перезапуска может потребоваться вход.",
        "You may need to sign in again after restarting.",
      ),
    });
    return () => dismiss("vault");
  }, [storageError, t]);
  useEffect(() => {
    if (!unavailable || !profile) return;
    const stamp = synced
      ? new Date(synced).toLocaleString(t("ru-RU", "en"), {
          dateStyle: "short",
          timeStyle: "short",
        })
      : "";
    notify({
      id: "offline",
      duration: 8000,
      text: offline()
        ? t("Нет интернета · Данные из кэша", "Offline · Saved data")
        : t("Дневник временно недоступен", "Diary temporarily unavailable"),
      details:
        t(
          "Показываем сохранённые данные. После восстановления связи обновим расписание и оценки.",
          "Showing saved data. Grades and schedules will refresh when you reconnect.",
        ) +
        (stamp
          ? t("\n\nПоследнее обновление — ", "\n\nLast updated ") + stamp
          : t(
              "\n\nПолной копии на устройстве пока нет.",
              "\n\nNo complete copy is available yet.",
            )),
    });
    return () => dismiss("offline");
  }, [unavailable, profile, synced, t]);
  useEffect(() => {
    if (!profile) return;
    const update = (event?: Event) => {
      void refreshOnResume(!!event);
    };
    const lost = () => useDiary.setState({ unavailable: true });
    const reconnect = () => {
      void refreshDiary();
      for (const key of Object.keys(useDiary.getState().errors)) {
        if (/^\d{4}-\d\d-\d\d$/.test(key) && useDiary.getState().errors[key])
          void fetchWeek(new Date(key + "T12:00:00"));
      }
    };
    window.addEventListener("offline", lost);
    window.addEventListener("online", reconnect);
    const timer = setInterval(update, 300000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("offline", lost);
      window.removeEventListener("online", reconnect);
    };
  }, [profile]);
}
