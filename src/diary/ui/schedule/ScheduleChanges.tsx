import { useEffect } from "react";
import { useDiary } from "../../state";
import type { ScheduleChange } from "../../domain/shared/changes.util";
import { close, open } from "../../../modules/libs/bottom-sheet";
import { notify, dismiss } from "../../../modules/libs/notices";
import { usePreferences } from "../../../modules/stores/preferences.store";

export function showScheduleChanges(items: ScheduleChange[]) {
  open({
    label: "Изменения расписания",
    element: (
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Изменения расписания</h2>
        {items.map(({ name, day, time, fields }, i) => (
          <article key={i} className="space-y-2 rounded-2xl bg-sheet-card p-3.5">
            <div>
              <p className="mb-1 text-sm text-secondary">
                {new Date(day + "T12:00:00").toLocaleDateString("ru-RU", {
                  weekday: "short",
                  day: "numeric",
                  month: "long",
                })}
                {fields.every((f) => f.before && f.after && f.label !== "Время") && " · " + time}
              </p>
              <h3 className="font-semibold">{name}</h3>
            </div>
            {fields.map(({ label, before, after }) => (
              <p key={label} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="text-secondary">{label}</span>
                {before && <del className="text-secondary">{before}</del>}
                {before && after && <span aria-hidden>→</span>}
                {after && <b className="font-semibold">{after}</b>}
              </p>
            ))}
          </article>
        ))}
        <button
          className="min-h-12 w-full rounded-2xl bg-selected font-semibold text-on-selected"
          onClick={close}
        >
          Понятно
        </button>
      </section>
    ),
  });
}

export function useScheduleNotices() {
  const enabled = usePreferences((s) => s.notifications.schedule);
  useEffect(() => {
    if (!enabled) return;
    let pending: ScheduleChange[] = [];
    let timer: ReturnType<typeof setTimeout>;
    const unsubscribe = useDiary.subscribe((state, previous) => {
      const batch = state.scheduleHistory?.[0];
      if (!state.profile || state.profile.id !== previous.profile?.id) {
        pending = [];
        clearTimeout(timer);
        dismiss("schedule-change");
        return;
      }
      if (!batch || batch === previous.scheduleHistory?.[0]) return;
      pending.push(...batch.items);
      clearTimeout(timer);
      timer = setTimeout(() => {
        const items = pending;
        pending = [];
        notify({
          id: "schedule-change",
          text: "Расписание изменилось · " + items.length,
          duration: 10000,
          onOpen: () => showScheduleChanges(items),
        });
      }, 500);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
      dismiss("schedule-change");
    };
  }, [enabled]);
}
