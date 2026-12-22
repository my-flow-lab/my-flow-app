import { base, historyPath } from "./paths.constant";
import { showPreview, primary } from "./PreviewSheet";
import { Link, Navigate, useLocation, useParams } from "react-router";
import { AltArrowRightIcon } from "@solar-icons/react/outline/alt-arrow-right";
import { HeaderPage } from "../modules/ui/HeaderPage";
import { useText } from "../modules/stores/preferences.store";
import { installed, releaseNotes, target } from "./preview-data.util";

export { PreviewRestartNotice } from "./PreviewSheet";
const row =
  "flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium active:bg-card-pressed";

export function PreviewControls({ about = false }: { about?: boolean }) {
  const t = useText();
  const { pathname } = useLocation();
  const buttons = (
    <>
      <button className={row} onClick={() => showPreview()}>
        {about
          ? t("Проверить обновления", "Check for updates")
          : t("Вызвать обновление", "Simulate update")}
        <span className="rounded-lg bg-grade-4-soft px-2 py-1 text-xs text-grade-4">
          {about ? t("Демо", "Demo") : installed + " → " + target}
        </span>
      </button>
      <Link className={row} to={historyPath} state={{ from: pathname }}>
        {t("История обновлений", "Update history")}
        <AltArrowRightIcon size={17} className="text-secondary" />
      </Link>
    </>
  );
  return about ? (
    buttons
  ) : (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-secondary">
        {t("Тестовое обновление", "Test update")}
      </h2>
      <div className="divide-y divide-hairline rounded-2xl bg-card">{buttons}</div>
    </section>
  );
}

export function ReleasesPage() {
  const t = useText();
  const { state } = useLocation();
  const back = state?.from === base + "/admin" ? state.from : base + "/about";
  return (
    <>
      <HeaderPage name={t("Обновления", "Updates")} backTo={back} />
      <div className="min-h-0 space-y-3 overflow-y-auto pb-28">
        <p className="px-1 text-sm text-secondary">
          {t("Демо · Установлена версия ", "Demo · Installed version ")}
          {installed}
        </p>
        {releaseNotes(t).map((item) => (
          <Link
            key={item.version}
            to={historyPath + "/" + item.version}
            state={{ from: historyPath }}
            className="block rounded-2xl bg-card p-4 active:bg-card-pressed"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-secondary">
              {item.version}
              {item.version === target && (
                <span className="rounded-lg bg-grade-5-soft px-2 py-1 text-xs text-grade-5">
                  {t("Тестовая", "Preview")}
                </span>
              )}
              {item.version === installed && <span>· {t("Установлена", "Installed")}</span>}
              <AltArrowRightIcon size={17} className="ml-auto" />
            </div>
            <h2 className="mt-2 font-semibold">{item.title}</h2>
            <p className="mt-1 text-sm text-secondary">{item.summary}</p>
          </Link>
        ))}
      </div>
    </>
  );
}

export function ReleasePage() {
  const t = useText();
  const { version } = useParams();
  const { state } = useLocation();
  const item = releaseNotes(t).find((r) => r.version === version);
  if (!item) return <Navigate to={historyPath} replace />;
  const back = [base + "/admin", base + "/about"].includes(state?.from) ? state.from : historyPath;
  return (
    <>
      <HeaderPage name={t("Версия ", "Version ") + version} backTo={back} />
      <div className="min-h-0 space-y-4 overflow-y-auto pb-28">
        <div className="flex items-center gap-3 py-2">
          <img src="/potok.svg" alt="" className="size-14 rounded-2xl" />
          <div>
            <p className="text-sm text-secondary">{t("Мой Поток · Демо", "My Potok · Demo")}</p>
            <h2 className="text-xl font-bold">{item.title}</h2>
          </div>
        </div>
        <section className="divide-y divide-hairline rounded-2xl bg-card">
          {item.changes.map(([title, text]) => (
            <div key={title} className="p-4">
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-5 text-secondary">{text}</p>
            </div>
          ))}
        </section>
        {version === target && (
          <button className={primary} onClick={() => showPreview(true)}>
            {t("Установить обновление", "Install update")}
          </button>
        )}
        {back !== historyPath && (
          <Link
            replace
            className="block py-3 text-center text-sm font-medium"
            to={historyPath}
            state={{ from: back }}
          >
            {t("Все обновления", "All updates")}
          </Link>
        )}
      </div>
    </>
  );
}
