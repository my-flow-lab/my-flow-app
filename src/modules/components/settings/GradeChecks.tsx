import {
  checks,
  hasGradeChecks,
  type Status,
} from "../../../diary/integrations/grade-checks.service";
import { useEffect, useState } from "react";
import { useDiary } from "../../../diary/state";
import { useText } from "../../stores/preferences.store";

export function GradeChecks() {
  const t = useText();
  const owner = useDiary((s) => s.profile?.id);
  const [status, setStatus] = useState<Status>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [denied, setDenied] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!hasGradeChecks()) return;
    const update = () =>
      checks
        .status()
        .then(setStatus)
        .catch(() => setError(true));
    void update();
    document.addEventListener("resume", update);
    return () => document.removeEventListener("resume", update);
  }, []);
  if (!owner || !hasGradeChecks()) return null;
  const background = status?.enabled && status.allowed;
  async function change(enable: boolean) {
    setPending(true);
    setError(false);
    try {
      const result = await (enable ? checks.enable({ owner: owner! }) : checks.disable());
      setStatus(result);
      setDenied(enable && !result.allowed);
      setConfirm(false);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <fieldset disabled={pending} className="space-y-2">
      <legend className="text-sm text-secondary">{t("Проверка оценок", "Grade checks")}</legend>
      <div className="divide-y divide-hairline rounded-2xl bg-sheet-card">
        {[false, true].map((bg) => (
          <label key={String(bg)} className="flex min-h-14 items-center justify-between gap-3 px-3">
            {bg
              ? t("В фоне каждый час", "Hourly in the background")
              : t("При каждом входе", "Every time I open the app")}
            <input
              type="radio"
              name="grade-check"
              className="size-5 accent-foreground"
              checked={bg === (confirm || !!status?.enabled)}
              onChange={() => {
                setConfirm(bg);
                if (!bg) void change(false);
              }}
            />
          </label>
        ))}
      </div>
      <p className="text-sm text-secondary">
        {confirm || background
          ? t(
              "По будням с 08:30 до 18:00 по времени колледжа. Последняя проверка в 17:30. Android может задержать запуск.",
              "Weekdays, 08:30–18:00 college time. Last check at 17:30. Android may delay checks.",
            )
          : t(
              "Новые оценки отмечаются точкой на колокольчике.",
              "A dot on the bell indicates new grades.",
            )}
      </p>
      {confirm && (
        <div className="space-y-3 rounded-2xl bg-sheet-card p-3">
          <p>
            {t(
              "Разрешить «Моему Потоку» проверять дневник в фоне и присылать уведомления с предметом и оценкой?",
              "Allow background checks and notifications showing the subject and grade?",
            )}
          </p>
          <button
            type="button"
            className="min-h-12 w-full rounded-2xl bg-selected font-semibold text-on-selected"
            onClick={() => change(true)}
          >
            {t("Разрешить", "Allow")}
          </button>
        </div>
      )}
      {status &&
        (((denied || status.enabled) && !status.allowed) || (background && status.restricted)) && (
          <button
            type="button"
            className="min-h-12 text-left text-sm font-semibold"
            onClick={() => checks.settings().catch(() => setError(true))}
          >
            {!status.allowed
              ? t("Разрешить уведомления в Android", "Allow notifications in Android")
              : t(
                  "Снять ограничение фоновой работы в Android",
                  "Review Android background restrictions",
                )}
          </button>
        )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {t(
            "Не удалось настроить проверку. Попробуйте ещё раз.",
            "Could not configure checks. Try again.",
          )}
        </p>
      )}
    </fieldset>
  );
}
