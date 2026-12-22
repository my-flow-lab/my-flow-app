import { checks } from "../../../diary/integrations/grade-checks.service";
import { useText } from "../../stores/preferences.store";
import type { useDiagnostics } from "../../hooks/useDiagnostics";

const secondary = "min-h-11 rounded-xl bg-sheet-card px-3 text-sm font-medium active:opacity-70";

type StatusProps = Pick<ReturnType<typeof useDiagnostics>, "rows" | "android" | "refresh"> & {
  setMessage: (message: string) => void;
};

export function DiagnosticsStatus({ rows, android, refresh, setMessage }: StatusProps) {
  const t = useText();
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-secondary">
        {t("Диагностика · время колледжа", "Diagnostics · college time")}
      </h2>
      <dl className="divide-y divide-hairline rounded-2xl bg-card px-4">
        {rows.map(([name, value]) => (
          <div key={name} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm">
            <dt>{name}</dt>
            <dd className="text-right tabular-nums text-secondary">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <button className={secondary} onClick={refresh}>
          {t("Обновить статус", "Refresh status")}
        </button>
        {android && (
          <button
            className={secondary}
            onClick={() =>
              checks
                .settings()
                .catch(() => setMessage(t("Настройки недоступны", "Settings unavailable")))
            }
          >
            {t("Настройки Android", "Android settings")}
          </button>
        )}
      </div>
    </section>
  );
}
