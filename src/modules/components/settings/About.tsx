import { storageKey, type Channel, readChannel } from "../../../updates/channel.util";
import { useRef, useState } from "react";
import { usePreferences, useText } from "../../stores/preferences.store";
import { useNavigate } from "react-router";
import { unlockTaps } from "../../../diary/notifications/notification-tests.store";
import { version } from "../../../../package.json";
import { check } from "../../../updates/update.store";
import { UpdatePanel } from "../../../updates/UpdatePanel";
import { panel, row, rule, caption, PlaceholderRows } from "./PlaceholderRows";

export function About() {
  const t = useText();
  const navigate = useNavigate();
  const taps = useRef(0);
  function tapVersion() {
    const remaining = unlockTaps - ++taps.current;
    if (remaining <= 0 || usePreferences.getState().diagnostics) {
      usePreferences.setState({ diagnostics: true });
      navigate("/profile/settings/admin", { replace: true, state: { from: "/profile/settings" } });
    } else if (remaining <= 5) {
      setStatus(
        t("До открытия панели осталось нажатий — ", "Taps left to open the panel — ") + remaining,
      );
    }
  }
  const [channel, setChannel] = useState<Channel>(readChannel);
  const [status, setStatus] = useState("");
  function chooseChannel(next: Channel) {
    setChannel(next);
    try {
      localStorage.setItem(storageKey, next);
      void check();
    } catch {
      /* The current session still keeps the choice. */
    }
  }
  return (
    <>
      <section
        className={panel + " " + rule}
        aria-label={t("Версия и обновления", "Version and updates")}
      >
        <button
          type="button"
          className={row + " touch-manipulation active:bg-card-pressed"}
          onClick={tapVersion}
        >
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold">{t("Мой Поток", "My Potok")}</span>
            <span className="text-secondary">{t("Версия", "Version")}</span>
          </span>
          <span className="tabular-nums text-secondary">{version}</span>
        </button>
        <UpdatePanel />
        <p role="status" className={status ? "px-4 py-2 text-sm text-secondary" : "sr-only"}>
          {status}
        </p>
      </section>
      <fieldset className="flex flex-col gap-2">
        <legend className={caption + " mb-2"}>{t("Канал обновлений", "Update channel")}</legend>
        <div className={panel + " grid grid-cols-2 gap-1 p-1"}>
          {(["stable", "beta"] as const).map((value) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="update-channel"
                value={value}
                checked={channel === value}
                onChange={() => chooseChannel(value)}
                className="peer sr-only"
              />
              <span className="flex min-h-11 items-center justify-center rounded-xl px-2 text-sm font-medium text-secondary peer-checked:bg-selected peer-checked:text-on-selected peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2">
                {value === "stable" ? t("Стабильный", "Stable") : t("Бета", "Beta")}
              </span>
            </label>
          ))}
        </div>
        <p className="px-1 text-xs text-muted">
          {t(
            "Бета-канал также включает предварительные APK с тегом -beta.N.",
            "Beta also includes preview APKs tagged -beta.N.",
          )}
        </p>
      </fieldset>
      <section className="flex flex-col gap-2" aria-labelledby="about-docs">
        <h2 id="about-docs" className={caption}>
          {t("Документы", "Documents")}
        </h2>
        <PlaceholderRows
          labels={[
            t("Политика конфиденциальности", "Privacy policy"),
            t("Пользовательское соглашение", "Terms of use"),
            t("Согласие на обработку персональных данных", "Consent to personal data processing"),
          ]}
        />
        <p className="px-1 text-xs text-muted">
          {t("Документы пока не опубликованы.", "Documents have not been published yet.")}
        </p>
      </section>
    </>
  );
}
