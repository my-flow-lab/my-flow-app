import { AltArrowRightIcon } from "@solar-icons/react/outline/alt-arrow-right";
import { version } from "../../package.json";
import { repository } from "../../release.json";
import { open, close } from "../modules/libs/bottom-sheet";
import { useText } from "../modules/stores/preferences.store";
import { android, check, install, useUpdates } from "./update.store";

const releases = "https://github.com/" + repository + "/releases";
const row =
  "flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium active:bg-card-pressed";

export function UpdatePanel() {
  const t = useText();
  const { status, candidate } = useUpdates();
  const title = t("Обновления", "Updates");
  function show() {
    if (["idle", "current", "unpublished"].includes(status) || (status === "error" && !candidate))
      void check();
    open({ label: title, element: <InstallerSheet /> });
  }
  return (
    <>
      {android && (
        <button className={row} onClick={show}>
          {status === "downloading"
            ? t("Загрузка обновления", "Downloading update")
            : candidate
              ? title
              : t("Проверить обновления", "Check for updates")}
          {candidate ? (
            <span className="rounded-full bg-grade-4-soft px-3 py-1 text-xs text-grade-4">
              {candidate.version}
            </span>
          ) : (
            <AltArrowRightIcon size={18} />
          )}
        </button>
      )}
      <a className={row} href={releases} target="_blank" rel="noreferrer">
        {t("История версий", "Release history")}
        <span className="text-secondary">GitHub ↗</span>
      </a>
    </>
  );
}

function InstallerSheet() {
  const t = useText();
  const { status, candidate, progress } = useUpdates();
  const apk = candidate?.kind === "apk";
  const busy = status === "downloading" || status === "checking";
  const done = ["current", "queued", "unpublished"].includes(status);
  const title = {
    idle: t("Обновления", "Updates"),
    checking: t("Ищем обновления", "Checking for updates"),
    available: t("Новая версия", "New version"),
    downloading:
      progress === 100
        ? t("Проверяем подпись", "Verifying signature")
        : t("Загружаем обновление", "Downloading update"),
    permission: t("Разреши установку", "Allow installation"),
    opened: t("Подтверди установку", "Confirm installation"),
    queued: t("Всё готово", "All set"),
    current: t("У тебя свежая версия", "You’re up to date"),
    error: candidate
      ? t("Не удалось обновить", "Update failed")
      : t("Не удалось проверить", "Check failed"),
    unpublished: t("Релизы недоступны", "Releases unavailable"),
  }[status];
  const hint = {
    idle: "",
    checking: t("Проверяем релизы на GitHub", "Checking GitHub releases"),
    available: apk
      ? t(
          "Проверим подпись APK и откроем установщик Android.",
          "We’ll verify the APK signature and open the Android installer.",
        )
      : t("Обновление применится при следующем запуске.", "Updates on next launch."),
    downloading: apk ? progress + "%" : t("Можно закрыть эту панель", "You can close this sheet"),
    permission: t(
      "Разреши установку из этого источника в настройках Android. Вернись и нажми «Установить».",
      "Allow installs from this source in Android settings, return and tap Install.",
    ),
    opened: t(
      "Если ты закрыл окно Android, установщик можно открыть снова.",
      "You can reopen the installer if you dismissed it.",
    ),
    queued: t("Изменения появятся при следующем запуске.", "Changes will appear on next launch."),
    current: t("Мой Поток", "My Potok") + " · " + version,
    error: candidate
      ? t(
          "Проверь соединение и убедись, что APK подписан тем же ключом.",
          "Check your connection and APK signing key.",
        )
      : t("Проверь соединение или открой GitHub.", "Check your connection or open GitHub."),
    unpublished: t(
      "Проверь, опубликован ли релиз в открытом репозитории.",
      "Check that a public release exists.",
    ),
  }[status];
  return (
    <div className="space-y-5 pb-2 text-center">
      <div className="relative mx-auto grid size-32 place-items-center">
        <div className="absolute inset-5 rounded-full bg-grade-4/20 blur-xl" />
        <svg
          viewBox="0 0 120 120"
          className="absolute inset-0 size-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="55"
            fill="none"
            stroke="var(--color-hairline)"
            strokeWidth="3"
          />
          <circle
            cx="60"
            cy="60"
            r="55"
            fill="none"
            pathLength="100"
            stroke="var(--color-grade-4)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={(busy ? (apk ? progress : 24) : 100) + " 100"}
            className={busy && !apk ? "origin-center motion-safe:animate-spin" : ""}
          />
        </svg>
        <img src="/potok.svg" alt="" className="relative size-20 rounded-3xl shadow-lg" />
      </div>
      <div role="status">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-secondary">{hint}</p>
      </div>
      {candidate && (
        <div className="flex items-center justify-between rounded-2xl bg-sheet-card px-4 py-3 text-sm font-medium tabular-nums">
          <span>
            {version} → {candidate.version}
          </span>
          <span className="text-secondary">
            {apk ? "APK · " + (candidate.size / 1048576).toFixed(1) + t(" МБ", " MB") : "OTA"}
          </span>
        </div>
      )}
      <button
        className="min-h-12 w-full rounded-2xl bg-selected px-4 py-3 font-semibold text-on-selected active:opacity-75"
        onClick={() => {
          if (done || busy) close();
          else if (candidate) void install();
          else void check();
        }}
      >
        {busy
          ? t("Свернуть", "Minimize")
          : done
            ? t("Понятно", "Done")
            : status === "error"
              ? t("Повторить", "Retry")
              : status === "permission" || status === "opened"
                ? t("Установить", "Install")
                : t("Скачать обновление", "Download update")}
      </button>
    </div>
  );
}
