import { chooseStudent } from "../diary/ui/StudentPicker";
import { signIn } from "../diary/state";
import { DiaryError } from "../diary/api/diary-client.service";
import { useState } from "react";
import { useNavigate } from "react-router";
import { open } from "../modules/libs/bottom-sheet";
import { diaryOrigin } from "../diary/api/routes.util";
import { EyeIcon } from "@solar-icons/react/outline/eye";
import { EyeClosedIcon } from "@solar-icons/react/outline/eye-closed";
import { LogoSVG } from "../assets/LogoSVG";
import { useText } from "../modules/stores/preferences.store";
import "./login.css";
import { NoticeHost } from "../modules/libs/notices";

function WelcomeMascot({ hideEyes }: { hideEyes: boolean }) {
  return (
    <div aria-hidden="true" className="welcome-mascot" data-private={hideEyes}>
      <LogoSVG size={52} />
    </div>
  );
}

export const LoginPage = () => {
  const navigate = useNavigate();
  const t = useText();
  const [visible, setVisible] = useState(false);
  const [typingPassword, setTypingPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    sessionStorage.getItem("potok.expired") ? "Сессия истекла. Войдите снова." : "",
  );
  const Eye = visible ? EyeClosedIcon : EyeIcon;
  const info = (label: string, text: string, portal = false) =>
    open({
      label,
      element: (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">{label}</h2>
          <p className="text-[15px] leading-6 text-secondary">{text}</p>
          {portal && diaryOrigin && (
            <a
              className="block rounded-2xl bg-selected p-3 text-center font-semibold text-on-selected"
              href={diaryOrigin}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("Открыть дневник", "Open diary")}
            </a>
          )}
        </section>
      ),
    });

  return (
    <div className="notice-frame flex min-h-dvh flex-col">
      <NoticeHost />
      <main className="login-page flex flex-1 flex-col text-foreground">
        <div className="m-auto w-full max-w-[360px]">
          <div className="flex flex-col items-center text-center">
            <WelcomeMascot hideEyes={typingPassword || visible} />
            <h1 className="mt-7 text-[clamp(23px,7.8vw,28px)] font-medium leading-9 tracking-tight">
              {t("Добро пожаловать!", "Welcome!")}
            </h1>
            <p className="mt-2 text-sm text-secondary">{t("Сетевой город", "Network City")}</p>
          </div>

          <form
            className="flex flex-col gap-3.5"
            onSubmit={async (event) => {
              event.preventDefault();
              if (busy) return;
              if (!diaryOrigin)
                return setError(t("Адрес дневника не настроен", "Diary address is not configured"));
              const fields = new FormData(event.currentTarget);
              const login = String(fields.get("login") ?? "").trim(),
                password = String(fields.get("password") ?? "");
              if (!login || !password) return setError("Введите логин и пароль");
              sessionStorage.removeItem("potok.expired");
              setBusy(true);
              setError("");
              try {
                if (!(await signIn(login, password, chooseStudent))) return;
                navigate("/schedule", { replace: true });
              } catch (e) {
                setError(
                  e instanceof DiaryError
                    ? e.status === 401
                      ? "Вход отклонён. Проверьте логин и пароль или способ входа в дневник."
                      : e.message
                    : "Не удалось подключиться к дневнику. Проверьте сеть и HTTPS.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="login-field pr-4">
              <input
                name="login"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                aria-label={t("Логин", "Username")}
                placeholder={t("Логин", "Username")}
              />
            </label>
            <div className="login-field">
              <input
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                autoCapitalize="none"
                spellCheck={false}
                aria-label={t("Пароль", "Password")}
                placeholder={t("Пароль", "Password")}
                onFocus={() => setTypingPassword(true)}
                onBlur={() => setTypingPassword(false)}
              />
              <button
                type="button"
                className="grid h-full w-[58px] place-items-center active:text-foreground"
                aria-label={
                  visible
                    ? t("Скрыть пароль", "Hide password")
                    : t("Показать пароль", "Show password")
                }
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setVisible((value) => !value)}
              >
                <Eye size={21} />
              </button>
            </div>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="login-submit font-bold text-on-selected active:opacity-80"
            >
              {busy ? t("Подключаемся…", "Signing in…") : t("Войти", "Sign in")}
            </button>
          </form>
          <div className="login-divider">{t("Или", "Or")}</div>
          <button
            type="button"
            className="login-portal"
            onClick={() =>
              info(
                t("Вход через Госуслуги", "Gosuslugi sign-in"),
                t(
                  "Откройте Сетевой город в браузере и выберите вход через Госуслуги, если он доступен. Этот вход действует только на сайте. Для входа в Поток нужны логин и пароль дневника.",
                  "Open Network City in your browser and choose Gosuslugi if available. This signs you in on the website only. Potok requires your diary username and password.",
                ),
                true,
              )
            }
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path stroke="#087ecb" d="M3 7 11 2.5Q13 1.5 15 2.8L20 6Q22 7 22 10V13M2 10H14" />
              <path stroke="#df3055" d="M21 17 13 21.5Q11 22.5 9 21.2L4 18M2 14H16" />
            </svg>
            {t("Войти через Госуслуги", "Sign in via Gosuslugi")}
          </button>
          <p className="login-note">
            {t("Перед входом ознакомьтесь с ", "Before signing in, read the ")}
            <button
              onClick={() =>
                info(
                  t("Правила использования", "Usage guidelines"),
                  t(
                    "Используйте свой аккаунт Сетевого города. Поток показывает данные дневника. Если в оценках или расписании есть ошибка, обратитесь в колледж.",
                    "Use your own Network City account. Potok displays diary data. Contact your college to correct grades or schedules.",
                  ),
                )
              }
            >
              {t("правилами использования", "usage guidelines")}
            </button>
            {t(" и узнайте, ", " and learn ")}
            <button
              onClick={() =>
                info(
                  t("Данные аккаунта", "Account data"),
                  t(
                    "Поток передаёт логин и хеш пароля в Сетевой город. В браузере запрос проходит через сервер Потока. Для повторного входа и работы без сети приложение сохраняет зашифрованную копию данных входа и дневника. Чтобы удалить её, выйдите из аккаунта.",
                    "Potok sends your username and password hash to Network City, through the Potok server on the web. An encrypted copy of your sign-in and diary data enables automatic sign-in and offline access. Sign out to remove it.",
                  ),
                )
              }
            >
              {t("как используются ваши данные", "how your data is used")}
            </button>
            .
          </p>
        </div>
      </main>
    </div>
  );
};
