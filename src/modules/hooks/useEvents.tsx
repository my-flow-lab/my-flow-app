import { useDiary } from "../../diary/state";
import { useNavigate } from "react-router";
import type { GradeChange } from "../../diary/domain/shared/changes.util";
import { useNews } from "../stores/news.store";
import { PostDetails } from "../components/news/PostCard";
import { open } from "../libs/bottom-sheet";
import { showScheduleChanges } from "../../diary/ui/schedule/ScheduleChanges";
import { useInbox, gradeNotices } from "../../diary/notifications/inbox.store";
import { testId, useTestInbox } from "../../diary/notifications/notification-tests.store";

export const labels = { schedule: "Расписание", grades: "Оценки", news: "Объявления" };

type Notice = {
  id: string;
  type: keyof typeof labels;
  title: string;
  time: string;
  show: () => void;
  at?: number;
  rows?: GradeChange[];
  detail?: string;
  image?: string;
};

function events(navigate: ReturnType<typeof useNavigate>): Notice[] {
  const events: Notice[] = [];
  const diary = useDiary.getState();
  if (diary.profile) {
    for (const { at, items } of diary.scheduleHistory ?? []) {
      const first = items[0],
        field = first?.fields[0];
      if (!field) continue;
      events.push({
        id: "schedule-" + diary.profile.id + "-" + at,
        type: "schedule",
        at,
        title: first.name + (items.length > 1 ? " и ещё " + (items.length - 1) : ""),
        detail: [field.label, [field.before, field.after].filter(Boolean).join(" → ")]
          .filter(Boolean)
          .join(" · "),
        time: new Date(at).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" }),
        show: () => showScheduleChanges(items),
      });
    }
    for (const item of gradeNotices(diary.profile.id, diary.gradeHistory ?? [])) {
      events.push({ ...item, show: () => navigate("/grades/history") });
    }
  }
  for (const post of diary.posts) {
    events.push({
      id: post.id,
      type: "news",
      time: post.time,
      title: post.title,
      at: post.publishedAt,
      image: post.images?.[0] || post.cover,
      detail: post.preview !== post.title ? post.preview : undefined,
      show: () => open({ label: post.title, element: <PostDetails post={post} /> }),
    });
  }
  return events;
}

export function useEvents() {
  const { profile } = useDiary();
  const sample = useTestInbox((s) => s.item);
  const navigate = useNavigate();
  const read = useInbox((s) => s.read);
  const news = useNews((s) => s.read);
  const items = events(navigate).map((e) => ({
    ...e,
    unread: !(e.type === "news" ? news : read).includes(e.id),
  }));
  items.sort((a, b) => (b.at || 0) - (a.at || 0));
  if (sample && sample.owner === profile?.id)
    items.unshift({ ...sample, id: testId, unread: true, show: () => navigate(sample.route) });
  return items;
}

export function markRead(items: Notice[]) {
  if (items.some((item) => item.id === testId)) {
    useTestInbox.setState({ item: undefined });
    items = items.filter((item) => item.id !== testId);
    if (!items.length) return;
  }
  const ids = items.filter((e) => e.type !== "news").map((e) => e.id);
  useInbox.setState((s) => ({ read: [...new Set([...s.read, ...ids])] }));
  for (const item of items) if (item.type === "news") useNews.getState().markRead(item.id);
}
