import { version } from "../../package.json";

export const installed = version;
const [major, minor] = installed.split(".");
export const target = major + "." + (Number(minor) + 1) + ".0";

export function releaseNotes(t: (ru: string, en: string) => string) {
  return [
    {
      version: target,
      title: t("Оценки и расписание", "Grades and schedule"),
      summary: t(
        "Сразу видно, какую оценку исправили и куда перенесли пару.",
        "See which grade changed and where your next class moved.",
      ),
      changes: [
        [
          t("История оценок", "Grade history"),
          t(
            "Старая и новая оценки стоят рядом. Нажми на предмет, чтобы посмотреть все оценки за семестр.",
            "Old and new grades appear together. Tap a subject to see the full semester.",
          ),
        ],
        [
          t("Смена кабинета", "Room changes"),
          t(
            "В расписании рядом с новым кабинетом виден предыдущий. В уведомлении сразу указаны оба номера.",
            "The schedule and notifications show both the previous and the new room.",
          ),
        ],
        [
          t("Без интернета", "Offline access"),
          t(
            "Последнее расписание остаётся на телефоне. Когда сеть вернётся, дневник проверит изменения.",
            "The last schedule stays on your phone. The diary checks for changes when you reconnect.",
          ),
        ],
      ],
    },
    {
      version: installed,
      title: t("Центр уведомлений", "Notification centre"),
      summary: t(
        "Оценки, замены и объявления собраны в одной ленте.",
        "Grades, schedule changes and news in one feed.",
      ),
      changes: [
        [
          t("Общая лента", "One feed"),
          t(
            "Свежие события идут первыми. Фильтр «Новые» оставляет только непрочитанные записи.",
            "Latest events appear first. The New filter shows only unread items.",
          ),
        ],
        [
          t("Иконка приложения", "App icon"),
          t(
            "При первой установке на рабочем столе появляется маскот на графитовом фоне.",
            "New installations use the mascot on a graphite background.",
          ),
        ],
      ],
    },
    {
      version: "1.1.0",
      title: t("Уведомления об оценках", "Grade alerts"),
      summary: t(
        "Проверка оценок при входе или в фоне на Android.",
        "Check grades on launch or in the background on Android.",
      ),
      changes: [
        [
          t("В фоновом режиме", "Background mode"),
          t(
            "Когда в журнале появляется оценка, Android показывает уведомление. Нажми на него, чтобы открыть историю.",
            "Android shows a notification for new grades. Tap it to open grade history.",
          ),
        ],
        [
          t("При входе", "On launch"),
          t(
            "Если фоновая проверка выключена, новые оценки отмечаются в центре уведомлений при входе.",
            "When background checks are off, new grades appear in the notification centre on launch.",
          ),
        ],
      ],
    },
    {
      version: "1.0.1",
      title: t("Успеваемость", "Academic progress"),
      summary: t("График за семестр и калькулятор оценок.", "Semester chart and grade calculator."),
      changes: [
        [
          t("График", "Chart"),
          t(
            "В прошлых семестрах виден весь период сразу.",
            "Past semesters show the entire term at once.",
          ),
        ],
        [
          t("Калькулятор", "Calculator"),
          t(
            "Открой предмет и добавь пробные оценки, чтобы посмотреть, как изменится средний балл.",
            "Open a subject and try adding grades to see your new average.",
          ),
        ],
      ],
    },
    {
      version: "1.0.0",
      title: t("Первый выпуск", "First release"),
      summary: t("Расписание, оценки и новости колледжа.", "Schedule, grades and college news."),
      changes: [
        [
          t("Дневник", "Diary"),
          t(
            "После входа в «Сетевой город» можно открыть расписание на неделю и посмотреть оценки.",
            "Sign in to see the weekly schedule and your grades.",
          ),
        ],
        [
          t("Объявления", "Announcements"),
          t(
            "Важные публикации можно сохранить в закладках.",
            "Bookmark important posts to find them later.",
          ),
        ],
      ],
    },
  ];
}

// The final 15% represents preparing and applying the simulated update.
export function previewProgress(ms: number) {
  const value = Math.max(0, ms);
  if (value < 3200) return Math.floor((85 * value) / 3200);
  return Math.min(100, 85 + Math.floor((15 * (value - 3200)) / 1400));
}
