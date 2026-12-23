import { replayWelcome } from "../modules/components/WelcomeSplash";
import { DiagnosticsStatus } from "../modules/components/settings/DiagnosticsStatus";
import { useDiagnostics } from "../modules/hooks/useDiagnostics";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { BellIcon } from "@solar-icons/react/outline/bell";
import { HeaderPage } from "../modules/ui/HeaderPage";
import { PreviewControls } from "../updates/PreviewControls";
import { UpdateJournal } from "../updates/UpdateJournal";
import { usePreferences, useText } from "../modules/stores/preferences.store";
import { notify } from "../modules/libs/notices";
import { useDiary } from "../diary/state";
import { checks } from "../diary/integrations/grade-checks.service";
import {
  clearLocalTests,
  examples,
  testId,
  useTestInbox,
} from "../diary/notifications/notification-tests.store";

const base = "/profile/settings";
const secondary = "min-h-11 rounded-xl bg-sheet-card px-3 text-sm font-medium active:opacity-70";

type Delivery = "banner" | "inbox" | "android";

export function AdminPage() {
  const enabled = usePreferences((s) => s.diagnostics);
  return enabled ? <Diagnostics /> : <Navigate to={base} replace />;
}

function Diagnostics() {
  const t = useText();
  const navigate = useNavigate();
  const { rows, format, android, available, refresh } = useDiagnostics();

  const owner = useDiary((s) => s.profile?.id);

  const [delivery, setDelivery] = useState<Delivery>("banner");
  const [example, select] = useState<(typeof examples)[number]>(examples[0]);

  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  const title = t("Тест · ", "Test · ") + t(example.name[0], example.name[1]);
  const body = t(example.body[0], example.body[1]);
  const destination =
    example.type === "grades"
      ? t("История оценок", "Grade history")
      : example.type === "schedule"
        ? t("Расписание", "Schedule")
        : t("Объявления", "News");
  const channels: Record<Delivery, string> = {
    banner: t("Баннер", "Banner"),
    inbox: t("Бейдж", "Badge"),
    android: "Android",
  };
  async function send() {
    if (!owner || pending) return;
    setPending(true);
    try {
      if (delivery === "android") {
        const { sent } = await checks.test({ kind: example.kind, title, body });
        setMessage(
          sent
            ? t("Отправлено в шторку Android", "Sent to Android")
            : t(
                "Уведомления отключены. Проверь разрешение и канал в Android.",
                "Check notification permissions and channels in Android.",
              ),
        );
        await refresh();
      } else if (delivery === "banner") {
        notify({ id: testId, text: title + " · " + body, onOpen: () => navigate(example.route) });
        setMessage(
          t("Нажми на баннер для проверки перехода.", "Tap the banner to check its destination."),
        );
      } else {
        useTestInbox.setState({
          item: {
            owner,
            title: title + " · " + body,
            type: example.type,
            route: example.route,
            time: format(Date.now()),
          },
        });
        setMessage(
          t(
            "Бейдж появился на колокольчике в журнале.",
            "The bell in the journal now has a badge.",
          ),
        );
      }
    } catch {
      setMessage(
        t(
          "Не удалось отправить тест. Проверь версию приложения и разрешения.",
          "Check the installed app version and permissions.",
        ),
      );
    } finally {
      setPending(false);
    }
  }
  async function clear(hide = false) {
    clearLocalTests();
    if (available) {
      try {
        await checks.clearTest();
      } catch {
        setMessage(
          t("Не удалось убрать уведомление Android.", "Could not clear the Android notification."),
        );
        if (!hide) return;
      }
    }
    if (hide) {
      usePreferences.setState({ diagnostics: false });
      navigate(base, { replace: true });
    } else setMessage(t("Тестовые уведомления удалены", "Test notifications cleared"));
  }

  return (
    <>
      <HeaderPage name={t("Админ-панель", "Admin panel")} backTo={base} />
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto pb-24">
        <PreviewControls />
        <UpdateJournal />
        <button
          type="button"
          className="min-h-12 rounded-2xl bg-sheet-card px-4 text-sm font-medium"
          onClick={replayWelcome}
        >
          {t(
            "\u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u044c \u0437\u0430\u0441\u0442\u0430\u0432\u043a\u0443",
            "Replay splash",
          )}
        </button>
        <fieldset disabled={pending} className="space-y-3">
          <legend className="text-sm font-semibold text-secondary">
            {t("Тестовые уведомления", "Test notifications")}
          </legend>
          <div className="divide-y divide-hairline rounded-2xl bg-card">
            {examples.map((item) => (
              <label
                key={item.kind}
                className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 py-2"
              >
                {t(item.name[0], item.name[1])}
                <input
                  type="radio"
                  name="example"
                  checked={example === item}
                  className="size-5 accent-foreground"
                  onChange={() => {
                    select(item);
                    setMessage("");
                  }}
                />
              </label>
            ))}
          </div>
          <div
            className="flex gap-1 rounded-2xl bg-card p-1"
            role="group"
            aria-label={t("Способ доставки", "Delivery")}
          >
            {(Object.keys(channels) as Delivery[]).map((key) => (
              <button
                key={key}
                aria-pressed={key === delivery}
                onClick={() => {
                  setDelivery(key);
                  setMessage("");
                }}
                className="min-h-11 flex-1 rounded-xl text-sm font-medium text-secondary aria-pressed:bg-selected aria-pressed:text-on-selected"
              >
                {channels[key]}
              </button>
            ))}
          </div>
          <div className="space-y-3 rounded-2xl bg-card p-4">
            <div className="flex items-start gap-3">
              <BellIcon size={21} className="mt-0.5 shrink-0" />
              <div className="min-w-0">
                <b className="font-semibold">{title}</b>
                <p className="text-sm">{body}</p>
                <p className="mt-1 text-xs text-secondary">
                  {t("Откроется", "Opens")} · {destination}
                </p>
              </div>
            </div>
            {delivery === "android" && !available ? (
              <p className="text-sm text-secondary">
                {t(
                  "Нужна Android-сборка с поддержкой тестов.",
                  "Requires an Android build with test support.",
                )}
              </p>
            ) : (
              <button
                onClick={send}
                className="min-h-12 w-full rounded-2xl bg-selected font-semibold text-on-selected active:opacity-80"
              >
                {t("Отправить тест", "Send test")}
              </button>
            )}
            {message && (
              <p role="status" className="text-sm text-secondary">
                {message}
              </p>
            )}
            {delivery === "inbox" && (
              <Link className="block py-2 text-center text-sm font-semibold" to="/notifications">
                {t("Открыть уведомления", "Open inbox")}
              </Link>
            )}
          </div>
        </fieldset>
        <DiagnosticsStatus
          rows={rows}
          android={android}
          refresh={refresh}
          setMessage={setMessage}
        />
        <button disabled={pending} onClick={() => clear()} className={secondary}>
          {t("Убрать тестовые уведомления", "Clear test notifications")}
        </button>
        <button
          disabled={pending}
          className="min-h-12 rounded-2xl bg-card text-sm font-medium text-danger"
          onClick={() => clear(true)}
        >
          {t("Скрыть админ-панель", "Hide admin panel")}
        </button>
      </div>
    </>
  );
}
