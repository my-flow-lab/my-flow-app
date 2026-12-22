import type { Report } from "../../domain/grades/performance.util";
import { RetryGrades } from "./RetryGrades";
import { useDiary, weekId } from "../../state";
import { addDays } from "../../../modules/helpers/calendar.util";
import { archiveReport } from "../../domain/grades/periods.util";
import { Overview } from "./GradeViews";
import { GeneralStat } from "../../../modules/components/grades/general/GeneralStat";
import { open } from "../../../modules/libs/bottom-sheet";
import { useClock } from "../../../modules/hooks/useCalendar";
import { records } from "../../../modules/helpers/timetable.util";
import { AttendanceSheet, TwosSheet } from "./GradeSheets";

export function Summary({
  performance,
  archive,
  incomplete = false,
  attendanceOnly = false,
}: {
  performance: Report;
  archive?: ReturnType<typeof archiveReport>;
  incomplete?: boolean;
  attendanceOnly?: boolean;
}) {
  const { loaded, errors } = useDiary();
  const now = useClock();
  if (!performance) return null;
  const keys = [0, -1, -2, -3].map((n) => weekId(addDays(now, 7 * n)));
  const complete = archive ? !incomplete : keys.every((key) => loaded[key] && !errors[key]);
  const list = archive?.list ?? records(now, 4);
  const missed = list.filter((l) => l.absence);
  const percent =
    complete && list.length
      ? Math.round((100 * (list.length - missed.length)) / list.length) + "%"
      : "—";
  const graph = performance.history.all.length > 0 && (
    <GeneralStat
      key={performance.history.all.length + "-" + performance.history.week.length}
      history={performance.history}
      archive={!!archive}
    />
  );
  const facts = (
    <div className="flex flex-col divide-y divide-hairline rounded-2xl bg-card px-4">
      <button
        className="flex min-h-14 items-center justify-between gap-2 text-left"
        disabled={!complete || !list.length}
        onClick={() =>
          open({
            label: "Посещаемость",
            element: (
              <AttendanceSheet
                missed={missed}
                total={list.length}
                period={archive ? "За семестр" : "За 4 недели"}
              />
            ),
          })
        }
      >
        <span className="text-sm">
          Посещаемость{" "}
          <span className="text-secondary">{archive ? "за семестр" : "за 4 недели"}</span>
        </span>
        <b className="tabular-nums">{percent}</b>
      </button>
      {!attendanceOnly && (
        <button
          className="flex min-h-12 items-center justify-between text-sm"
          onClick={() =>
            open({
              label: "Двойки",
              element: <TwosSheet marks={performance.twos} />,
            })
          }
        >
          Двойки <b className="text-base">{performance.twos.length}</b>
        </button>
      )}
    </div>
  );
  if (attendanceOnly) return facts;
  return (
    <>
      <Overview report={performance} />
      {graph}
      {facts}
      {!archive && keys.some((k) => errors[k]) && (
        <RetryGrades message={"Не все занятия загружены"} />
      )}
    </>
  );
}
