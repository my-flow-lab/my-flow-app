import { useDiary } from "../diary/state";
import { DiaryGrades } from "../diary/ui/grades/DiaryGrades";
import { HistoryIcon } from "@solar-icons/react/outline/history";
import { Link } from "react-router";
import { useState } from "react";
import { HeaderPage } from "../modules/ui/HeaderPage";
import { GradeChips, type GradeTab } from "../modules/components/grades/GradeChips";

export function GradesPage({ finalsOnly = false }: { finalsOnly?: boolean }) {
  const [tab, setTab] = useState<GradeTab>("Общее");
  const semester = useDiary((s) => s.selectedSemester);
  return (
    <>
      <HeaderPage
        name={finalsOnly ? "Итоговые оценки" : "Успеваемость"}
        rightContent={
          !finalsOnly && (
            <Link
              to="/grades/history"
              state={{ from: "/grades" }}
              aria-label="История оценок"
              className="grid size-11 shrink-0 place-items-center rounded-2xl bg-card active:bg-card-pressed"
            >
              <HistoryIcon size={22} />
            </Link>
          )
        }
      />
      <div
        key={tab + semester}
        className="@container flex min-h-0 flex-col gap-3 overflow-y-auto pb-24 [scrollbar-width:none]"
      >
        {!finalsOnly && <GradeChips active={tab} onChange={setTab} />}
        <div className="grade-stage flex min-w-0 flex-col gap-3">
          <DiaryGrades tab={finalsOnly ? "Итоговые" : tab} />
        </div>
      </div>
    </>
  );
}
