import { useInbox, gradeNoticeId } from "../../notifications/inbox.store";
import { useEffect, useState } from "react";
import { useDiary } from "../../state";
import { type GradeChange } from "../../domain/shared/changes.util";
import { GradeTile } from "../../../modules/ui/GradeTile";
import { HeaderPage } from "../../../modules/ui/HeaderPage";
import { addDays, toKey } from "../../../modules/helpers/calendar.util";

const kind = (c: GradeChange) => (!c.before ? 1 : !c.after ? 3 : 2);
const actions = ["", "Добавлена", "Изменена", "Удалена"];

export function GradeHistoryPage() {
  const [filter, setFilter] = useState(0);
  const history = useDiary((s) => s.gradeHistory);
  const owner = useDiary((s) => s.profile?.id);
  const loading = useDiary((s) => s.loading);
  useEffect(() => {
    if (!owner || !history?.length) return;
    const ids = history.filter((item) => item.after).map((item) => gradeNoticeId(owner, item.at));
    useInbox.setState((s) => ({ read: [...new Set([...s.read, ...ids])] }));
  }, [owner, history]);
  const groups = new Map<string, GradeChange[]>();
  const now = new Date();
  for (const item of history ?? []) {
    if (filter && kind(item) !== filter) continue;
    const key = toKey(new Date(item.at));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(item);
  }
  const date = (day: string) =>
    new Date(day + "T12:00:00").toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  return (
    <>
      <HeaderPage name="История оценок" backTo="/grades" />
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto">
        <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
          {["Все", "Добавлены", "Изменены", "Удалены"].map((label, i) => (
            <button
              key={i}
              aria-pressed={filter === i}
              onClick={() => setFilter(i)}
              className="min-h-10 flex-auto rounded-2xl bg-card px-2 text-xs font-semibold aria-pressed:bg-selected aria-pressed:text-on-selected"
            >
              {label}
            </button>
          ))}
        </div>
        {!groups.size && (
          <p className="rounded-2xl bg-card p-4 text-sm text-secondary">
            {loading
              ? "Обновляем оценки…"
              : history?.length
                ? "Таких изменений пока нет"
                : "Здесь появятся изменения текущих оценок после следующей синхронизации с дневником."}
          </p>
        )}
        {[...groups].map(([day, items]) => (
          <section key={day}>
            <h2 className="mb-2 font-semibold text-secondary">
              {day === toKey(now)
                ? "Сегодня"
                : day === toKey(addDays(now, -1))
                  ? "Вчера"
                  : date(day)}
            </h2>
            <div className="divide-y divide-hairline rounded-2xl bg-card px-3">
              {items.map((item, i) => (
                <div key={i} className="flex items-center gap-2 py-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">{item.name}</h3>
                    <p className="mt-1 text-xs text-secondary">
                      {actions[kind(item)]} ·{" "}
                      {new Date(item.at).toLocaleTimeString("ru-RU", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    <p className="text-xs text-secondary">За {date(item.day)}</p>
                  </div>
                  {item.before && (
                    <div className="w-9 shrink-0 opacity-70 line-through">
                      <GradeTile compact grade={item.before} />
                    </div>
                  )}
                  {item.before && item.after && <span aria-hidden>→</span>}
                  {item.after && (
                    <div className="w-9 shrink-0">
                      <GradeTile compact grade={item.after} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
        {!!history?.length && (
          <p className="text-xs text-secondary">
            Указано время обнаружения при синхронизации. Сохраняются последние 300 изменений на
            устройстве.
          </p>
        )}
      </div>
    </>
  );
}
