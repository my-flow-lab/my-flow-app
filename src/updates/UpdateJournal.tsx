import { useText } from "../modules/stores/preferences.store";
import { clearUpdateJournal, useUpdateJournal } from "./update-journal.store";
import { isUpdateEventCode, updateEventLabels } from "./update-journal.util";

export function UpdateJournal() {
  const t = useText();
  const events = useUpdateJournal((state) => state.events);
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-secondary">
          {t("Журнал обновлений", "Update log")}
        </h2>
        {events.length > 0 && (
          <button
            type="button"
            className="min-h-11 px-2 text-sm text-secondary"
            onClick={clearUpdateJournal}
          >
            {t("Очистить", "Clear")}
          </button>
        )}
      </div>
      <div className="select-text divide-y divide-hairline rounded-2xl bg-card px-4">
        {events.length === 0 && (
          <p className="py-4 text-sm text-secondary">{t("Пока нет событий", "No events yet")}</p>
        )}
        {events.map((event, index) => {
          if (!isUpdateEventCode(event.code)) return null;
          const labels = updateEventLabels[event.code];
          return (
            <div key={`${event.time}-${index}`} className="space-y-1 py-3 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <p className="font-medium">{t(labels[0], labels[1])}</p>
                <time className="text-xs tabular-nums text-secondary">
                  {new Date(event.time).toLocaleString(t("ru-RU", "en-US"))}
                </time>
              </div>
              <p className="break-all font-mono text-xs text-secondary">
                {event.code} · {event.current}
                {event.target ? ` → ${event.target}` : ""}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
