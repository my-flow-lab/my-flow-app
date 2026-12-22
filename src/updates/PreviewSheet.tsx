import { Capacitor } from "@capacitor/core";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useText } from "../modules/stores/preferences.store";
import { close, open } from "../modules/libs/bottom-sheet";
import { sheetNavigationDone } from "../modules/libs/bottom-sheet/history.util";
import { installed, previewProgress, releaseNotes, target } from "./preview-data.util";
import { historyPath } from "./paths.constant";

const android = Capacitor.getPlatform() === "android";
export const primary =
  "w-full rounded-2xl bg-selected px-4 py-3.5 font-semibold text-on-selected active:opacity-75";
const marker = "potok.preview.restart";

export function showPreview(details = false) {
  open({ label: installed + " → " + target, element: <PreviewSheet details={details} /> });
}

function ProgressRing({ progress }: { progress: number | null }) {
  const value = progress ?? 0;
  return (
    <div className="relative mx-auto grid size-32 place-items-center" aria-hidden="true">
      <div className="absolute inset-6 rounded-full bg-grade-4/20 blur-xl" />
      <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90">
        <defs>
          <linearGradient id="preview-ring" x2="1" y2="1">
            <stop stopColor="var(--color-grade-4)" />
            <stop offset="1" stopColor="var(--color-grade-5)" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="55" fill="none" stroke="var(--color-hairline)" strokeWidth="4" />
        <circle
          cx="60"
          cy="60"
          r="55"
          pathLength="100"
          fill="none"
          stroke="url(#preview-ring)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="100"
          strokeDashoffset={100 - value}
          className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-100"
        />
      </svg>
      <img
        src="/potok.svg"
        alt=""
        className={
          "relative size-16 rounded-[20px] " +
          (progress !== null && value < 100 ? "motion-safe:animate-pulse" : "")
        }
      />
    </div>
  );
}

function PreviewSheet({ details }: { details: boolean }) {
  const t = useText();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [progress, setProgress] = useState<number | null>(details ? 0 : null);
  const ready = progress === 100;
  const running = progress !== null && !ready;
  const latest = releaseNotes(t)[0];

  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const timer = window.setInterval(
      () => setProgress(previewProgress(performance.now() - start)),
      50,
    );
    return () => window.clearInterval(timer);
  }, [running]);

  async function more() {
    close();
    await sheetNavigationDone();
    navigate(historyPath + "/" + target, { state: { from: pathname } });
  }

  async function restart() {
    close();
    await sheetNavigationDone();
    try {
      sessionStorage.setItem(marker, target);
    } catch {
      /* Reload even if session storage is disabled. */
    }
    window.location.reload();
  }

  return (
    <div className="space-y-4 text-center">
      <ProgressRing progress={progress} />
      <div>
        <p className="text-xs font-medium text-secondary">
          {t("Тестовое обновление", "Test update")}
        </p>
        <h2 aria-live="polite" className="mt-1 text-2xl font-bold">
          {ready
            ? t("Всё готово", "All done")
            : progress === null
              ? t("Доступно обновление", "Update available")
              : progress < 85
                ? t("Загрузка", "Downloading")
                : t("Установка", "Installing")}
        </h2>
        <div className="mt-2 flex items-center justify-center gap-3 font-semibold tabular-nums">
          <span className="text-secondary">{installed}</span>
          <span className="text-secondary">→</span>
          <span className="rounded-xl bg-grade-5-soft px-3 py-1 text-grade-5">{target}</span>
        </div>
      </div>
      {progress === null ? (
        <div>
          <p className="mx-auto max-w-sm text-sm leading-5">{latest.summary}</p>
          {!details && (
            <button className="min-h-11 px-4 text-sm font-semibold" onClick={more}>
              {t("Что нового?", "What's new?")}
            </button>
          )}
        </div>
      ) : (
        <div
          role="progressbar"
          aria-label={t("Установка обновления", "Installing update")}
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="text-3xl font-semibold tabular-nums"
        >
          {progress}%
        </div>
      )}
      <p className="text-sm text-secondary">
        {android
          ? ready
            ? t(
                "Перезапусти приложение, чтобы завершить тест.",
                "Restart the app to finish the test.",
              )
            : t(
                "В конце теста потребуется перезапуск приложения.",
                "You’ll need to restart the app at the end of the test.",
              )
          : t(
              "Демо без перезагрузки страницы. Версия приложения не изменится.",
              "Demo only. The page stays open and the installed version stays the same.",
            )}
      </p>
      {progress === null ? (
        <button className={primary} onClick={() => setProgress(0)}>
          {t("Установить", "Install")}
        </button>
      ) : running ? (
        <button
          className="min-h-12 w-full rounded-2xl bg-sheet-card font-medium"
          onClick={() => setProgress(null)}
        >
          {t("Отменить", "Cancel")}
        </button>
      ) : (
        <button className={primary} onClick={android ? restart : close}>
          {android ? t("Перезапустить приложение", "Restart app") : t("Готово", "Done")}
        </button>
      )}
    </div>
  );
}

export function PreviewRestartNotice() {
  const t = useText();
  useEffect(() => {
    if (!android) return;
    try {
      if (sessionStorage.getItem(marker) !== target) return;
      sessionStorage.removeItem(marker);
      open({
        label: t("Тест завершён", "Test complete"),
        element: (
          <div className="space-y-4 text-center">
            <h2 className="text-xl font-bold">{t("Приложение перезапущено", "App restarted")}</h2>
            <p className="text-sm text-secondary">
              {t(
                "Тест завершён. Установленная версия осталась прежней.",
                "Simulation finished. Installed version unchanged.",
              )}{" "}
              · {installed}
            </p>
            <button className={primary} onClick={close}>
              {t("Готово", "Done")}
            </button>
          </div>
        ),
      });
    } catch {
      /* Session storage may not be available. */
    }
  }, [t]);
  return null;
}
