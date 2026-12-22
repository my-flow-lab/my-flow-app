import type { GradeHistory } from "../../../types/grade-history.type";
import { useState } from "react";
import { MaximizeIcon } from "@solar-icons/react/outline/maximize";
import { open } from "../../../libs/bottom-sheet";
import { ScorePanel, createSelection } from "./chart/ScorePanel";

const title = "Динамика балла";

export const GeneralStat = ({ history, archive }: { history: GradeHistory; archive?: boolean }) => {
  // Карточка и панель в BottomSheetHost используют один выбор на экземпляр графика.
  const [selection] = useState(createSelection);

  function expand() {
    open({
      label: title,
      sizes: ["auto"],
      element: (
        <div className="flex flex-col gap-5">
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          <ScorePanel archive={archive} history={history} selection={selection} expanded />
        </div>
      ),
    });
  }

  return (
    <section className="flex flex-col gap-2">
      <ScorePanel
        archive={archive}
        history={history}
        selection={selection}
        expand={
          <button
            type="button"
            aria-label="Развернуть график"
            aria-haspopup="dialog"
            onClick={expand}
            className="grid size-11 shrink-0 place-items-center rounded-2xl bg-card active:bg-card-pressed"
          >
            <MaximizeIcon size={20} />
          </button>
        }
      />
    </section>
  );
};
