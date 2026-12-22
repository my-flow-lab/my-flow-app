import { AltArrowDownIcon } from "@solar-icons/react/outline/alt-arrow-down";
import { CheckCircleIcon } from "@solar-icons/react/outline/check-circle";
import { open, close } from "../../../libs/bottom-sheet";
import { cn } from "../../../libs/clsx.util";

type Option = { course: number; semester: number; year?: number; current: boolean };

type Props = { value: number; onChange: (semester: number) => void; options: Option[] };

const id = (option: Option) =>
  option.year ? option.course * 2 - 2 + option.semester : option.semester;

function SemesterSheet({ value, onChange, options }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="mb-1.5 text-lg font-semibold">Выбор семестра</h2>
      {[...new Set(options.map((o) => o.course))].map((course) => (
        <div
          key={course}
          role="group"
          aria-label={`${course} курс`}
          className="grid grid-cols-[4.25rem_1fr_1fr] items-center gap-1.5"
        >
          <span className="text-sm font-semibold">
            {course} курс
            {options
              .filter((o) => o.course === course && o.semester === 1 && o.year)
              .map((o) => (
                <span key={o.year} className="block text-xs font-normal text-secondary">
                  {o.year}/{String(o.year! + 1).slice(-2)}
                </span>
              ))}
          </span>
          {options
            .filter((o) => o.course === course)
            .map((option) => (
              <button
                key={id(option)}
                type="button"
                aria-pressed={id(option) === value}
                onClick={() => {
                  onChange(id(option));
                  close();
                }}
                className={cn(
                  "flex min-h-11 items-center justify-center gap-1 rounded-xl text-[13px] font-semibold transition-colors",
                  id(option) === value
                    ? "bg-selected text-on-selected"
                    : "bg-sheet-card active:bg-card-pressed",
                )}
              >
                <span className="leading-4">
                  {option.semester} семестр
                  {option.current && (
                    <span className="block text-[11px] font-medium opacity-70">Текущий</span>
                  )}
                </span>
                {id(option) === value && <CheckCircleIcon size={16} />}
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}

export function SemesterPicker({ value, onChange, options }: Props) {
  const label = options?.find((o) => id(o) === value)?.semester ?? value;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`Выбрать семестр. ${Math.ceil(value / 2)} курс, ${label} семестр`}
      onClick={() =>
        open({
          label: "Выбор семестра",
          element: <SemesterSheet options={options} value={value} onChange={onChange} />,
          sizes: ["auto"],
        })
      }
      className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl bg-card px-3 text-sm font-medium active:bg-card-pressed"
    >
      <span className="flex flex-col items-start leading-4 @min-[370px]:flex-row @min-[370px]:items-center @min-[370px]:gap-1">
        <span className="text-xs text-secondary @min-[370px]:text-sm">
          {Math.ceil(value / 2)} курс<span className="hidden @min-[370px]:inline"> ·</span>
        </span>
        {label} семестр
      </span>
      <AltArrowDownIcon size={16} className="text-secondary" />
    </button>
  );
}
