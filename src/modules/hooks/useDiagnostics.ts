import { collegeTimeZone } from "../config/college.constant";
import { useCallback, useEffect, useState } from "react";
import { useDiary } from "../../diary/state/diary.store";
import { checks, hasGradeChecks, type Status } from "../../diary/integrations/grade-checks.service";
import { usePreferences, useText } from "../stores/preferences.store";

// После возврата из системных настроек повторно читаем разрешения и расписание Android.
export function useDiagnostics() {
  const t = useText();
  const language = usePreferences((s) => s.language);
  const synced = useDiary((s) => s.synced);
  const [native, setNative] = useState<Status>();
  const [online, setOnline] = useState(navigator.onLine);
  const android = hasGradeChecks();
  const available = native?.nextSlot !== undefined;
  const refresh = useCallback(async () => {
    setOnline(navigator.onLine);
    if (android) {
      try {
        setNative(await checks.status());
      } catch {
        setNative(undefined);
      }
    }
  }, [android]);
  useEffect(() => {
    void refresh();
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    document.addEventListener("resume", refresh);
    return () => {
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
      document.removeEventListener("resume", refresh);
    };
  }, [refresh]);

  const format = (at?: number) =>
    at
      ? new Date(at).toLocaleString(language === "ru" ? "ru-RU" : "en-GB", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: collegeTimeZone,
        })
      : "—";
  const rows = [
    [t("Сеть", "Network"), online ? t("В сети", "Online") : t("Нет сети", "Offline")],
    [t("Синхронизация", "Last sync"), format(synced)],
    ...(native
      ? [
          [
            t("Уведомления об оценках", "Grade alerts"),
            native.allowed ? t("Разрешены", "Allowed") : t("Отключены", "Blocked"),
          ],
          [
            t("Проверка в фоне", "Background checks"),
            !native.enabled
              ? t("Выключена", "Off")
              : native.restricted
                ? t("Ограничена", "Restricted")
                : t("Включена", "On"),
          ],
          [t("Последняя проверка", "Last background check"), format(native.lastCheck)],
          [t("По расписанию", "Scheduled check"), format(native.nextSlot)],
        ]
      : []),
  ];
  return { rows, format, android, available, refresh };
}
