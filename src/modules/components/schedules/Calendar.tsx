import { AltArrowLeftIcon } from "@solar-icons/react/outline/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/outline/alt-arrow-right";
import { CalendarIcon } from "@solar-icons/react/outline/calendar";
import { open } from "../../libs/bottom-sheet";
import type { CalendarState } from "../../hooks/useCalendar";
import { toKey } from "../../helpers/calendar.util";
import { Subtitle } from "../../ui/Subtitle";
import { CalendarModal } from "./CalendarModal";

export function Calendar({ cal }: { cal: CalendarState }) {
  return (
    <div className="flex flex-col gap-2">
      <Subtitle
        name="Расписание"
        rightContent={
          toKey(cal.now) !== toKey(cal.selected) && (
            <button className="px-2 py-1 text-sm font-medium" onClick={() => cal.select(cal.now)}>
              Сегодня
            </button>
          )
        }
      />
      <div className="grid grid-cols-[44px_1fr_44px] gap-2">
        <button
          aria-label="Предыдущая неделя"
          className="grid h-11 place-items-center rounded-2xl bg-card active:bg-card-pressed"
          onClick={() => cal.shift(-1)}
        >
          <AltArrowLeftIcon size={20} />
        </button>
        <button
          aria-label="Открыть календарь"
          className="flex items-center justify-center gap-2 rounded-2xl bg-card text-sm font-semibold active:bg-card-pressed"
          onClick={() => open({ label: "Календарь", element: <CalendarModal {...cal} /> })}
        >
          <CalendarIcon size={18} />
          {cal.label}
        </button>
        <button
          aria-label="Следующая неделя"
          className="grid h-11 place-items-center rounded-2xl bg-card active:bg-card-pressed"
          onClick={() => cal.shift(1)}
        >
          <AltArrowRightIcon size={20} />
        </button>
      </div>
    </div>
  );
}
