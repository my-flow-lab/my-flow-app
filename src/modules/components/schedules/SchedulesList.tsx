import { open } from "../../libs/bottom-sheet";
import { formatDayLabel, toKey } from "../../helpers/calendar.util";
import {
  clock,
  daily,
  minutes,
  nextSession,
  shortDate,
  type Session,
} from "../../helpers/timetable.util";
import { SubjectDetailsView } from "../bottom-sheets/SubjectDetailsView";
import { bells, pairLabel } from "../../helpers/bells.util";

function PairBadge({ start }: { start: string }) {
  const label = pairLabel(start);
  return (
    label && (
      <span className="shrink-0 rounded-lg bg-foreground/10 px-2 py-1 text-xs font-semibold leading-4 text-foreground">
        {label}
      </span>
    )
  );
}

export function showLesson(l: Session) {
  open({
    label: l.subject,
    element: (
      <div className="space-y-3">
        <p className="flex items-center gap-2 text-sm text-secondary">
          <PairBadge start={l.times.start} />
          {formatDayLabel(l.date)}
        </p>
        {l.cancelled && <p className="text-danger">Пара отменена</p>}
        {l.previous && (
          <p className="text-sm">
            Перенос из {l.previous} в {l.floor}
          </p>
        )}
        <SubjectDetailsView details={l.details} />
      </div>
    ),
  });
}

function timetableRows(list: Session[]) {
  const slots = new Map<string, { number: number | null; items: Session[] }>();
  const lastStart = list.reduce((last, l) => (l.times.start > last ? l.times.start : last), "");
  for (const [i, bell] of bells.entries()) {
    if (bell.start > lastStart) break;
    slots.set(bell.start, { number: i + 1, items: [] });
  }
  for (const lesson of list) {
    const time = lesson.times.start;
    const row = slots.get(time) ?? { number: null, items: [] };
    row.items.push(lesson);
    slots.set(time, row);
  }
  return [...slots].sort(([a], [b]) => a.localeCompare(b));
}

export function SchedulesList({ date, now }: { date: Date; now: Date }) {
  const list = daily(date);
  const today = toKey(now) === toKey(date);
  const next = nextSession(now);
  return (
    <div key={toKey(date)} className="journal-lessons flex flex-col gap-2">
      {!list.length && !(today && next) && (
        <p className="rounded-2xl bg-card p-6 text-center font-medium">На этот день пар нет</p>
      )}
      {today && next && toKey(next.date) !== toKey(date) && (
        <button
          onClick={() => showLesson(next)}
          className="rounded-2xl bg-sheet-card p-3 text-left"
        >
          <span className="flex flex-wrap items-center gap-2 text-sm text-secondary">
            <PairBadge start={next.times.start} />
            <span>
              {list.length ? "Пары закончились" : "Следующая пара"} · {shortDate(next.date)} в{" "}
              {next.times.start}
            </span>
          </span>
          <p className="font-semibold">{next.subject}</p>
        </button>
      )}
      {list.length > 0 && (
        <ol className="flex flex-col gap-2" aria-label="Расписание по парам">
          {timetableRows(list).map(([time, { number, items }]) => {
            const active =
              today &&
              items.some(
                (l) =>
                  !l.cancelled && clock(now) >= minutes(time) && clock(now) < minutes(l.times.end),
              );
            return (
              <li key={time} className="flex items-start gap-2">
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums ${items.length ? "mt-2" : ""} ${active ? "bg-grade-5-soft text-grade-5" : "text-secondary"}`}
                >
                  <span aria-hidden>{number ?? "·"}</span>
                  <span className="sr-only">
                    {number ? number + "-я пара" : "Вне сетки звонков"}
                  </span>
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  {!items.length && (
                    <span className="pl-3 text-sm leading-7 text-secondary">Нет пары</span>
                  )}
                  {items.map((l) => (
                    <LessonCell key={l.id} lesson={l} now={now} today={today} next={next} />
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function LessonCell({
  lesson: l,
  now,
  today,
  next,
}: {
  lesson: Session;
  now: Date;
  today: boolean;
  next: ReturnType<typeof nextSession>;
}) {
  const start = minutes(l.times.start),
    end = minutes(l.times.end);
  const current = today && !l.cancelled && clock(now) >= start && clock(now) < end;
  const upcoming = today && next?.id === l.id && !current;
  return (
    <button
      onClick={() => showLesson(l)}
      aria-haspopup="dialog"
      className="flex w-full flex-col gap-1 rounded-2xl bg-card p-3 text-left motion-safe:transition-colors active:bg-card-pressed"
    >
      {(current || upcoming) && (
        <div className="w-full text-sm font-semibold">
          {current
            ? "Сейчас · осталось " + (end - clock(now))
            : "Начало через " + (start - clock(now))}{" "}
          мин
          {current && (
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-foreground/10">
              <div
                className="h-full origin-left bg-grade-5 motion-safe:transition-transform motion-safe:duration-500"
                style={{ transform: "scaleX(" + (clock(now) - start) / (end - start) + ")" }}
              />
            </div>
          )}
        </div>
      )}
      <div className="flex w-full flex-wrap items-center gap-x-2 gap-y-1 text-sm text-secondary">
        <span className="whitespace-nowrap tabular-nums">
          {l.times.start}–{l.times.end}
        </span>
        <span className="ml-auto">
          {l.previous && <del className="mr-2">{l.previous}</del>}
          {l.floor}
        </span>
      </div>
      <div className={l.cancelled ? "text-secondary line-through" : "font-semibold leading-5"}>
        {l.subject}
      </div>
      {l.cancelled ? (
        <span className="text-sm text-danger">Отменена</span>
      ) : (
        <span className="text-[13px] leading-5 text-secondary">
          {[l.typeSubject, l.principal].filter((v) => v && v !== "—").join(" · ")}
        </span>
      )}
    </button>
  );
}
