import { useUpdateAvailable } from "../updates/UpdateBootstrap";
import { Link } from "react-router";
import { AltArrowRightIcon } from "@solar-icons/react/outline/alt-arrow-right";
import { BellIcon } from "@solar-icons/react/outline/bell";
import { PaletteIcon } from "@solar-icons/react/outline/palette";
import { Tuning2Icon } from "@solar-icons/react/outline/tuning-2";
import { QuestionCircleIcon } from "@solar-icons/react/outline/question-circle";
import { LetterIcon } from "@solar-icons/react/outline/letter";
import { InfoCircleIcon } from "@solar-icons/react/outline/info-circle";
import { LogoutIcon } from "@solar-icons/react/outline/logout";
import { HeaderPage } from "../modules/ui/HeaderPage";
import { Subtitle } from "../modules/ui/Subtitle";
import { open } from "../modules/libs/bottom-sheet";
import { usePreferences, useText } from "../modules/stores/preferences.store";
import { SettingsSheet } from "../modules/components/settings/SettingsSheet";

const row = "group flex w-full items-center gap-3 pl-3.5 text-left active:bg-card-pressed";
const body =
  "flex min-h-14 flex-1 items-center justify-between gap-2 border-b border-hairline py-2.5 pr-3 group-last:border-0";
const base = "/profile/settings";

export function SettingsPage() {
  const t = useText();
  const { notifications, theme, language, diagnostics } = usePreferences();
  const count = [notifications.grades, notifications.news, notifications.schedule].filter(
    Boolean,
  ).length;
  const themes = {
    dark: t("Тёмная", "Dark"),
    light: t("Светлая", "Light"),
    system: t("Системная", "System"),
  };
  const update = useUpdateAvailable();
  const sections = [
    {
      key: "notifications",
      icon: BellIcon,
      title: t("Уведомления", "Notifications"),
      hint: count
        ? t(`Включено категорий: ${count} из 3`, `${count} of 3 enabled`)
        : t("Выключены", "Off"),
    },
    {
      key: "appearance",
      icon: PaletteIcon,
      title: t("Оформление", "Appearance"),
      hint: themes[theme] + " · " + (language === "ru" ? "Русский" : "English"),
    },
  ] as const;
  const links = [
    ...(diagnostics
      ? [{ path: "admin", icon: Tuning2Icon, title: t("Админ-панель", "Admin panel") }]
      : []),
    { path: "help", icon: QuestionCircleIcon, title: t("Помощь", "Help") },
    { path: "contact", icon: LetterIcon, title: t("Подготовить обращение", "Draft a message") },
    {
      path: "about",
      icon: InfoCircleIcon,
      title: update
        ? t("Доступно обновление", "Update available")
        : t("О приложении", "About the app"),
    },
  ];
  const logout = t("Выйти из аккаунта", "Sign out");

  return (
    <>
      <HeaderPage name={t("Настройки", "Settings")} backTo="/profile" />
      <div
        lang={language}
        className="flex flex-col gap-4 overflow-y-auto pb-24 text-foreground [scrollbar-width:none]"
      >
        <section className="shrink-0 overflow-hidden rounded-2xl bg-card">
          {sections.map(({ key, title, icon: Icon, hint }) => (
            <button
              key={key}
              type="button"
              className={row}
              aria-haspopup="dialog"
              onClick={() => open({ label: title, element: <SettingsSheet section={key} /> })}
            >
              <Icon size={22} />
              <span className={body}>
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">{title}</span>
                  <span className="text-sm text-secondary">{hint}</span>
                </span>
                <AltArrowRightIcon size={17} className="shrink-0 text-muted" />
              </span>
            </button>
          ))}
          <Link to="customize" state={{ from: base }} className={row}>
            <Tuning2Icon size={22} />
            <span className={body}>
              <span className="flex flex-col gap-0.5">
                <span className="font-medium">{t("Кастомизация", "Customization")}</span>
                <span className="text-sm text-secondary">
                  {t("Нижняя панель и вкладки", "Navigation bar and tabs")}
                </span>
              </span>
              <AltArrowRightIcon size={17} className="text-muted" />
            </span>
          </Link>
        </section>
        <section className="flex flex-col gap-2">
          <Subtitle name={t("Поддержка", "Support")} />
          <nav className="overflow-hidden rounded-2xl bg-card">
            {links.map(({ path, title, icon: Icon }) => (
              <Link key={path} to={path} state={{ from: base }} className={row}>
                <Icon size={22} />
                <span className={body}>
                  <span className="font-medium">{title}</span>
                  <AltArrowRightIcon size={17} className="shrink-0 text-muted" />
                </span>
              </Link>
            ))}
          </nav>
        </section>
        <button
          type="button"
          aria-haspopup="dialog"
          className="flex min-h-14 shrink-0 items-center gap-3 rounded-2xl bg-card px-3.5 font-medium text-danger active:bg-card-pressed"
          onClick={() => open({ label: logout, element: <SettingsSheet section="logout" /> })}
        >
          <LogoutIcon size={22} />
          {logout}
        </button>
      </div>
    </>
  );
}
