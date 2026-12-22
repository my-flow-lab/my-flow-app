import { ClockCircle } from "@solar-icons/react-perf/category/time/Outline/ClockCircle";
import { SubjectDetails } from "../../types/schedule.type";
import { BookIcon } from "@solar-icons/react/outline/book";
import { MapIcon } from "@solar-icons/react/outline/map";
import { UserIcon } from "@solar-icons/react/outline/user";
import { lessonTypeColors } from "../../helpers/lesson-type-colors.constant";
import { cn } from "../../libs/clsx.util";
import { GradeTile } from "../../ui/GradeTile";

export const SubjectDetailsView = ({ details }: { details: SubjectDetails }) => {
  return (
    <div className="flex flex-col gap-4 text-foreground">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold mb-1">{details.title}</h2>
        <div className="w-full">
          <span
            className={cn(
              "rounded-lg px-2 py-0.5 bg-lesson-fallback text-sm",
              lessonTypeColors[details.lessonType],
            )}
          >
            {details.lessonType}
          </span>
        </div>
      </div>

      <div className="flex gap-3">
        {/* Время */}
        <div className="flex-1 bg-sheet-card rounded-xl p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-secondary text-xs">
            <ClockCircle />
            <span>Время</span>
          </div>
          <span className="font-semibold text-lg">
            {details.time.start}–{details.time.end}
          </span>
        </div>

        <div className="flex-1 bg-sheet-card rounded-xl p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-secondary text-xs">
            <MapIcon />
            <span>{details.building}</span>
          </div>
          <span className="font-semibold text-lg">{details.room}</span>
        </div>
      </div>

      {(details.topic !== "—" || details.teacher.name !== "—") && (
        <div className="bg-sheet-card rounded-xl p-4 flex flex-col gap-3">
          {details.topic !== "—" && (
            <div className="flex items-start gap-3">
              <BookIcon />
              <div className="flex flex-col">
                <span className="text-secondary text-xs mb-0.5">Тема пары</span>
                <span className="text-sm">{details.topic}</span>
              </div>
            </div>
          )}
          {details.teacher.name !== "—" && (
            <div className="flex items-start gap-3">
              <UserIcon />
              <div className="flex flex-col">
                <span className="text-secondary text-xs mb-0.5">Преподаватель</span>
                <span className="text-sm">{details.teacher.name}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {details.grades.length > 0 && (
        <div className="mt-2">
          <h3 className="text-base font-bold mb-3">Успеваемость</h3>
          <div className="flex flex-col gap-2">
            {details.grades.map((grade) => (
              <div
                key={grade.id}
                className="bg-sheet-card rounded-xl p-4 flex justify-between items-center"
              >
                <div className="flex flex-col">
                  <span className="text-sm">{grade.title}</span>
                  {grade.subtitle && (
                    <span className="text-secondary text-xs mt-1">{grade.subtitle}</span>
                  )}
                </div>
                <div className="w-9 shrink-0">
                  <GradeTile compact grade={grade.mark} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
