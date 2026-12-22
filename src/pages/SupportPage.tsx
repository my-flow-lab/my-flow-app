import { About } from "../modules/components/settings/About";
import {
  panel,
  row,
  rule,
  caption,
  PlaceholderRows,
} from "../modules/components/settings/PlaceholderRows";
import { useRef, useState } from "react";
import { AddIcon } from "@solar-icons/react/outline/add";
import { HeaderPage } from "../modules/ui/HeaderPage";
import { useText } from "../modules/stores/preferences.store";

function Contact() {
  const t = useText();
  const input = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text.trim());
      setStatus(t("Обращение скопировано", "Message copied"));
    } catch {
      input.current?.select();
      setStatus(t("Скопируйте выделенный текст вручную", "Copy the selected text manually"));
    }
  }
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor="request">{t("Опишите проблему", "Describe the issue")}</label>
      <textarea
        id="request"
        ref={input}
        rows={6}
        value={text}
        className="resize-none rounded-2xl bg-card p-3"
        onChange={(e) => {
          setText(e.target.value);
          setStatus("");
        }}
      />
      <p className="text-sm text-secondary">
        {t(
          "Скопируйте текст и отправьте его в поддержку колледжа самостоятельно.",
          "Copy the message and send it to college support yourself.",
        )}
      </p>
      <button
        type="button"
        disabled={!text.trim()}
        onClick={copy}
        className="rounded-2xl bg-selected py-3 font-semibold text-on-selected disabled:opacity-40"
      >
        {t("Скопировать обращение", "Copy message")}
      </button>
      <p role="status">{status}</p>
    </div>
  );
}

function Help() {
  const t = useText();
  const questions = [
    [
      t("Где посмотреть расписание?", "Where is my schedule?"),
      t(
        "Откройте «Журнал» и выберите нужный день в календаре. Нажмите на пару, чтобы увидеть подробности.",
        "Open Journal and select a day on the calendar. Tap a class to see its details.",
      ),
    ],
    [
      t("Где найти оценки за прошлый семестр?", "Where are last semester’s grades?"),
      t(
        "В разделе «Успеваемость» откройте итоговые оценки и выберите семестр.",
        "Open final grades in the Grades section and select the semester.",
      ),
    ],
    [
      t("Как изменить тему?", "How do I change the theme?"),
      t(
        "В настройках откройте «Оформление» и выберите тему.",
        "Go to Settings, then Appearance and choose a theme.",
      ),
    ],
  ];
  return (
    <>
      <section className="flex flex-col gap-2" aria-labelledby="help-faq">
        <h2 id="help-faq" className={caption}>
          {t("Частые вопросы", "Frequently asked questions")}
        </h2>
        <div className={panel + " " + rule}>
          {questions.map(([question, answer]) => (
            <details key={question} name="potok-faq" className="group">
              <summary
                className={
                  row +
                  " cursor-pointer list-none rounded-lg font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden"
                }
              >
                <span>{question}</span>
                <AddIcon
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-secondary transition-transform group-open:rotate-45 motion-reduce:transition-none"
                />
              </summary>
              <p className="px-4 pb-4 text-sm leading-relaxed text-secondary">{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-2" aria-labelledby="help-links">
        <h2 id="help-links" className={caption}>
          {t("Контакты", "Contacts")}
        </h2>
        <PlaceholderRows
          labels={[
            t("Сайт проекта", "Project website"),
            t("Канал в Telegram", "Telegram channel"),
            t("Бот в Telegram", "Telegram bot"),
            t("GitHub проекта", "Project GitHub"),
          ]}
        />
        <p className="px-1 text-xs text-muted">
          {t("Ссылки пока не подключены.", "Links are not available yet.")}
        </p>
      </section>
    </>
  );
}

export function SupportPage({ page }: { page: "help" | "contact" | "about" }) {
  const t = useText();
  const titles = {
    help: t("Помощь", "Help"),
    contact: t("Подготовить обращение", "Draft a message"),
    about: t("О приложении", "About the app"),
  };
  return (
    <>
      <HeaderPage name={titles[page]} backTo="/profile/settings" />
      <div className="flex flex-col gap-4 overflow-auto pb-24">
        {page === "contact" && <Contact />}
        {page === "help" && <Help />}
        {page === "about" && <About />}
      </div>
    </>
  );
}
