import { labels, useEvents, markRead } from "../modules/hooks/useEvents";
import { RecapCard, useNewRecap } from "../diary/ui/recap/RecapStories";
import { useState } from "react";
import { Link } from "react-router";
import { BellIcon } from "@solar-icons/react/outline/bell";
import { BookIcon } from "@solar-icons/react/outline/book";
import { CalendarIcon } from "@solar-icons/react/outline/calendar";
import { SettingsIcon } from "@solar-icons/react/outline/settings";
import { HeaderPage } from "../modules/ui/HeaderPage";
import { GradeTile } from "../modules/ui/GradeTile";
import { usePreferences } from "../modules/stores/preferences.store";
import { SettingsSheet } from "../modules/components/settings/SettingsSheet";
import { open } from "../modules/libs/bottom-sheet";
import { testId } from "../diary/notifications/notification-tests.store";

const icons = { schedule: CalendarIcon, grades: BookIcon, news: BellIcon };

export function NotificationBell() {
  const preferences = usePreferences((s) => s.notifications);
  const unread =
    useEvents().filter((e) => e.unread && (e.id === testId || preferences[e.type])).length +
    Number(useNewRecap());
  return (
    <Link
      to="/notifications"
      state={{ from: "/schedule" }}
      aria-label={"Уведомления · " + unread}
      className="relative grid size-11 place-items-center rounded-2xl bg-card active:bg-card-pressed"
    >
      <BellIcon size={22} />
      {!!unread && <span className="absolute right-2 top-2 size-2 rounded-full bg-grade-2" />}
    </Link>
  );
}

export function NotificationsPage() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const items = useEvents();
  const unread = items.filter((e) => e.unread);
  const feed = unreadOnly ? unread : items;
  const fresh = useNewRecap();
  return (
    <>
      <HeaderPage
        name="Уведомления"
        backTo="/schedule"
        rightContent={
          <button
            className="grid size-11 place-items-center rounded-2xl bg-card"
            aria-label="Настроить уведомления"
            onClick={() =>
              open({ label: "Уведомления", element: <SettingsSheet section="notifications" /> })
            }
          >
            <SettingsIcon size={21} />
          </button>
        }
      />
      <div className="flex flex-col gap-3 overflow-y-auto pb-24 [scrollbar-width:none]">
        <RecapCard />
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {["Все", "Новые · " + (unread.length + Number(fresh))].map((title, i) => (
            <button
              key={i}
              aria-pressed={unreadOnly === !!i}
              onClick={() => setUnreadOnly(!!i)}
              className="h-10 rounded-2xl bg-card px-3 font-semibold aria-pressed:bg-selected aria-pressed:text-on-selected"
            >
              {title}
            </button>
          ))}
          {!!unread.length && (
            <button className="ml-auto min-h-10 text-secondary" onClick={() => markRead(unread)}>
              Прочитать все
            </button>
          )}
        </div>
        {!feed.length && !fresh && (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <BellIcon size={32} className="text-secondary" />
            <p className="font-semibold">{unreadOnly ? "Всё прочитано" : "Уведомлений пока нет"}</p>
            <p className="text-sm text-secondary">
              Здесь появятся оценки, изменения расписания и объявления.
            </p>
          </div>
        )}
        {feed.map((e) => {
          const Icon = icons[e.type];
          const stamp = e.at ? new Date(e.at) : null;
          const today = stamp?.toDateString() === new Date().toDateString();
          const time = stamp
            ? stamp.toLocaleString("ru-RU", {
                timeStyle: "short",
                dateStyle: today ? undefined : "short",
              })
            : e.time;
          const category =
            e.rows?.length === 1
              ? e.rows[0].before
                ? "Оценка изменена"
                : "Новая оценка"
              : labels[e.type];
          return (
            <button
              key={e.id}
              onClick={() => {
                markRead([e]);
                e.show();
              }}
              className="flex w-full shrink-0 flex-col gap-3 rounded-2xl bg-card p-4 text-left active:bg-card-pressed"
            >
              <span className="flex w-full flex-wrap items-center gap-2 text-xs font-medium text-secondary">
                <Icon size={17} aria-hidden="true" />
                {category}
                <span className="ml-auto tabular-nums">{time}</span>
                {e.unread && (
                  <span className="size-2 rounded-full bg-grade-4">
                    <span className="sr-only">Новое</span>
                  </span>
                )}
              </span>
              {e.rows ? (
                <>
                  {e.rows.slice(0, 3).map((row, i) => (
                    <span key={i} className="flex w-full items-center gap-2">
                      <span className="min-w-0 flex-1 text-[15px] font-semibold leading-5 [overflow-wrap:anywhere]">
                        {row.name}
                      </span>
                      {row.before && <span className="text-sm text-secondary">{row.before} →</span>}
                      <span className="min-w-10 shrink-0">
                        <GradeTile compact grade={row.after!} />
                      </span>
                    </span>
                  ))}
                  {e.rows.length > 3 && (
                    <span className="text-sm text-secondary">
                      Ещё в журнале · {e.rows.length - 3}
                    </span>
                  )}
                </>
              ) : (
                <span className="flex w-full items-start gap-3">
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    <span className="line-clamp-3 text-[15px] font-semibold leading-5">
                      {e.title}
                    </span>
                    {e.detail && (
                      <span className="mt-1 line-clamp-2 text-sm text-secondary">{e.detail}</span>
                    )}
                  </span>
                  {e.image && (
                    <img
                      src={e.image}
                      loading="lazy"
                      alt=""
                      className="size-16 shrink-0 rounded-xl object-cover"
                    />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
