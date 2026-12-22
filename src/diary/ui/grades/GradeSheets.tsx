import { toKey } from "../../../modules/helpers/calendar.util";
import type { RealLesson } from "../../domain";
import { GradeTile } from "../../../modules/ui/GradeTile";

const descriptions: Record<string, string> = {
  "5": "Отлично",
  "4": "Хорошо",
  "3": "Удовлетворительно",
  "2": "Неудовлетворительно",
  Зч: "Зачтено",
  Нз: "Не зачтено",
};

export function TermGradeSheet({
  subject,
  period,
  mark,
}: {
  subject: string;
  period: string;
  mark: string | number | null;
}) {
  return (
    <section>
      <h2 className="text-xl font-bold leading-6 [overflow-wrap:anywhere]">{subject}</h2>
      <p className="mt-1.5 text-sm text-secondary">{period}</p>
      <div className="mt-5 flex items-center gap-3 rounded-2xl bg-sheet-card p-3.5">
        {mark !== null && (
          <div className="w-14 shrink-0">
            <GradeTile grade={mark} />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-[13px] text-secondary">Оценка за семестр</p>
          <p className="mt-0.5 font-semibold leading-5 [overflow-wrap:anywhere]">
            {mark === null
              ? "Оценка не выставлена"
              : (descriptions[mark] ?? "Результат за семестр")}
          </p>
        </div>
      </div>
    </section>
  );
}

type Row = { day: string; name: string; reason?: string; time?: string };

type Group = { name: string; reason?: string; times: string[]; count: number };

function byDay(entries: Row[]) {
  const days = new Map<string, Map<string, Group>>();
  const ordered = [...entries].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
  for (const { day, name, reason, time } of ordered) {
    const date = toKey(new Date(day + "T12:00:00")) === day ? day : "";
    const rows = days.get(date) ?? new Map<string, Group>();
    days.set(date, rows);
    const id = JSON.stringify([name, reason]);
    const row = rows.get(id) ?? { name, reason, times: [], count: 0 };
    row.count++;
    if (time) row.times.push(time);
    rows.set(id, row);
  }
  return [...days].sort(([a], [b]) => b.localeCompare(a));
}

function History({ entries }: { entries: Row[] }) {
  const year = new Date().getFullYear();
  return (
    <div className="space-y-4">
      {byDay(entries).map(([day, rows]) => {
        const date = new Date(day + "T12:00:00");
        return (
          <section key={day}>
            <h3 className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 px-1 text-sm font-semibold">
              {day ? (
                <>
                  <time dateTime={day}>
                    {date.toLocaleDateString("ru-RU", {
                      day: "numeric",
                      month: "long",
                      year: date.getFullYear() === year ? undefined : "numeric",
                    })}
                  </time>
                  <span className="font-normal text-secondary">
                    {date.toLocaleDateString("ru-RU", { weekday: "long" })}
                  </span>
                </>
              ) : (
                "Дата не указана"
              )}
            </h3>
            <ul className="divide-y divide-hairline rounded-2xl bg-sheet-card px-3.5">
              {[...rows].map(([id, row]) => (
                <li key={id} className="py-3">
                  <div className="flex items-start justify-between gap-2 text-[15px] font-semibold leading-5">
                    <span className="[overflow-wrap:anywhere]">{row.name}</span>
                    {!row.times.length && row.count > 1 && (
                      <span className="text-secondary">×{row.count}</span>
                    )}
                  </div>
                  {row.reason && <p className="mt-0.5 text-[13px] text-secondary">{row.reason}</p>}
                  {!!row.times.length && (
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[13px] font-medium tabular-nums">
                      {row.times.map((time, i) => (
                        <span key={i} className="rounded-lg bg-hairline px-2 py-1">
                          {time}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function TwosSheet({ marks }: { marks: Row[] }) {
  return (
    <div className="space-y-5">
      <h2 className="flex items-baseline justify-between gap-2 text-xl font-bold">
        Двойки за период <span className="text-secondary">{marks.length}</span>
      </h2>
      {marks.length ? <History entries={marks} /> : <p className="text-secondary">Двоек нет</p>}
    </div>
  );
}

type AttendanceProps = {
  missed: Pick<RealLesson, "date" | "subject" | "absence" | "times" | "uncertainTime">[];
  total: number;
  period: string;
};

export function AttendanceSheet({ missed, total, period }: AttendanceProps) {
  const attended = total - missed.length;
  const percent = total ? Math.round((100 * attended) / total) : 0;
  const entries = missed.map(({ date, subject, absence, times, uncertainTime }) => ({
    day: toKey(date),
    name: subject,
    reason: absence ?? undefined,
    time: uncertainTime || times.start === "—" ? undefined : times.start + "–" + times.end,
  }));
  return (
    <div className="space-y-5">
      <div>
        <h2 className="flex flex-wrap items-baseline justify-between gap-x-2 text-xl font-bold">
          Посещаемость {total > 0 && <span className="tabular-nums">{percent}%</span>}
        </h2>
        <p className="mt-1 text-sm text-secondary">
          {period}
          {total > 0 && (
            <>
              {" "}
              · Посещено {attended} из {total}
            </>
          )}
        </p>
        {total > 0 && (
          <div
            className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-foreground/10"
            aria-hidden="true"
          >
            <div
              className="rounded-full bg-grade-5"
              style={{ width: (100 * attended) / total + "%" }}
            />
          </div>
        )}
      </div>
      {entries.length ? (
        <>
          <h3 className="text-base font-bold">
            Пропуски <span className="ml-1 text-secondary">{entries.length}</span>
          </h3>
          <History entries={entries} />
        </>
      ) : (
        <p className="text-secondary">{total ? "Пропусков нет" : "За этот период занятий нет"}</p>
      )}
    </div>
  );
}
