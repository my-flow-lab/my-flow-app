import { GraphUpIcon } from "@solar-icons/react/outline/graph-up";
import { AltArrowRightIcon } from "@solar-icons/react/outline/alt-arrow-right";

export const GraphicGrades = () => {
  return (
    <div className="w-full">
      <div
        className="flex w-full gap-2 justify-between rounded-[16px] border-[0.5px] px-4 py-2.5 border-transparent font-medium
      [background:linear-gradient(0deg,#1E1E22,#2A2A2E_50)_padding-box,linear-gradient(20deg,var(--color-chart-frame),var(--color-chart-frame))_border-box]"
      >
        <div className="flex item-cetner gap-2">
          <GraphUpIcon />
          <span>График успеваемости</span>
        </div>
        <div>
          <AltArrowRightIcon />
        </div>
      </div>
    </div>
  );
};
