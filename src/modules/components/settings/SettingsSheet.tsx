import { logoutDiary } from "../../../diary/state";
import { sheetNavigationDone } from "../../libs/bottom-sheet/history.util";
import { Switch } from "../../ui/Switch";
import { useNavigate } from "react-router";
import { changeTheme, usePreferences, useText } from "../../stores/preferences.store";
import { disableChecks } from "../../../diary/integrations/grade-checks.service";
import { GradeChecks } from "./GradeChecks";
import { close } from "../../libs/bottom-sheet";
import { IconSetting } from "../ProfileArt";

const row = "flex min-h-14 cursor-pointer items-center justify-between gap-3 px-3 py-2";
const group = "divide-y divide-hairline rounded-2xl bg-sheet-card";
const control = "size-5 shrink-0 accent-foreground";

function Choices<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: T;
  options: Record<T, string>;
  onChange: (choice: T, input: HTMLInputElement) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-secondary">{name}</legend>
      <div className={group}>
        {(Object.keys(options) as T[]).map((key) => (
          <label key={key} className={row}>
            {options[key]}
            <input
              type="radio"
              name={name}
              className={control}
              checked={value === key}
              onChange={(event) => onChange(key, event.currentTarget)}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SettingsSheet({ section }: { section: "notifications" | "appearance" | "logout" }) {
  const navigate = useNavigate();
  const t = useText();
  const { notifications, theme, language } = usePreferences();
  const titles = {
    notifications: t("Уведомления", "Notifications"),
    appearance: t("Оформление", "Appearance"),
    logout: t("Выйти из аккаунта?", "Sign out?"),
  };
  const labels = {
    grades: t("Оценки", "Grades"),
    schedule: t("Изменения расписания", "Schedule changes"),
    news: t("Объявления колледжа", "College announcements"),
  };

  return (
    <div className="flex flex-col gap-4" lang={language}>
      <h2 className="text-xl font-bold">{titles[section]}</h2>
      {section === "notifications" && (
        <p className="text-sm text-secondary">
          {t(
            "Выберите события для индикатора на колокольчике. Изменения расписания также появятся вверху экрана. Все события доступны в центре уведомлений.",
            "Choose alerts for the notification badge. Schedule changes also appear at the top of the screen. All events stay in your inbox.",
          )}
        </p>
      )}
      {section === "notifications" && (
        <div className={group}>
          {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
            <label key={key} className={row}>
              {labels[key]}
              <Switch
                checked={notifications[key]}
                onChange={(checked) => {
                  if (key === "grades" && !checked) void disableChecks().catch(console.error);
                  usePreferences.setState({
                    notifications: { ...notifications, [key]: checked },
                  });
                }}
              />
            </label>
          ))}
        </div>
      )}
      {section === "notifications" && notifications.grades && <GradeChecks />}
      {section === "appearance" && (
        <>
          <Choices
            name={t("Тема", "Theme")}
            value={theme}
            options={{
              dark: t("Тёмная", "Dark"),
              light: t("Светлая", "Light"),
              system: t("Как в системе", "System"),
            }}
            onChange={changeTheme}
          />
          <IconSetting />
          <Choices
            name={t("Язык", "Language")}
            value={language}
            options={{ ru: "Русский", en: "English" }}
            onChange={(language) => usePreferences.setState({ language })}
          />
        </>
      )}
      {section === "logout" && (
        <button
          type="button"
          className="rounded-2xl bg-grade-2-soft py-3 font-semibold text-danger"
          onClick={async () => {
            await logoutDiary();
            close();
            await sheetNavigationDone();
            navigate("/login", { replace: true });
          }}
        >
          {t("Выйти из аккаунта", "Sign out")}
        </button>
      )}
      <button
        type="button"
        className="rounded-2xl bg-selected py-3 font-semibold text-on-selected"
        onClick={close}
      >
        {section === "logout" ? t("Отмена", "Cancel") : t("Готово", "Done")}
      </button>
    </div>
  );
}
