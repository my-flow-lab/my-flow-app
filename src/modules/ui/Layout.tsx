import { RecapHost } from "../../diary/ui/recap/RecapStories";
import { useDiaryRefresh } from "../../diary/hooks/useDiaryRefresh";
import { useDiary } from "../../diary/state/diary.store";
import { useScheduleNotices } from "../../diary/ui/schedule/ScheduleChanges";
import { Navigate, Outlet } from "react-router";
import { Navbar } from "../components/Navbar";
import { NoticeHost } from "../libs/notices";

export const Layout = () => {
  useDiaryRefresh();
  useScheduleNotices();
  const live = useDiary((s) => s.profile);
  if (!live) {
    return <Navigate to="/login" replace />;
  }
  return (
    <div className="notice-frame mx-auto flex h-dvh w-full max-w-[620px] flex-col">
      <NoticeHost />
      <RecapHost key={live.id} />
      <div className="app-layout flex min-h-0 flex-1 flex-col bg-canvas">
        <div className="[scrollbar-width:none] flex min-h-0 flex-1 flex-col gap-3">
          <Outlet />
        </div>
      </div>
      <Navbar />
    </div>
  );
};
