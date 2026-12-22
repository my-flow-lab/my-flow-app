import { useCollegeNews } from "../modules/hooks/useCollegeNews";
import { groupUrl } from "../modules/helpers/vk.util";
import { NewsSkeleton } from "../modules/ui/PageSkeleton";
import { Link, Navigate, useParams } from "react-router";
import { BellIcon } from "@solar-icons/react/outline/bell";
import { BookmarkIcon } from "@solar-icons/react/outline/bookmark";
import { PostCard } from "../modules/components/news/PostCard";
import { useNews } from "../modules/stores/news.store";
import { HeaderPage } from "../modules/ui/HeaderPage";

export function NewsPage() {
  const { feed: result, reload } = useCollegeNews();
  const posts = result?.posts ?? [];
  const { category } = useParams();
  const { read, bookmarks } = useNews();
  const unread = posts.filter((post) => !read.includes(post.id));
  const isSaved = category === "saved";
  const isUnread = category === "unread";
  if (category && !isSaved && !isUnread && category !== "college") {
    return <Navigate to="/news" replace />;
  }

  const title = isSaved
    ? "Сохранённые"
    : isUnread
      ? "Непрочитанные"
      : category
        ? "Колледж"
        : "Объявления";
  const feed = isSaved
    ? bookmarks.map((item) => posts.find((p) => p.id === item.id) ?? item)
    : isUnread
      ? unread
      : posts;

  return (
    <>
      <div className="shrink-0">
        <HeaderPage
          name={title}
          backTo={category ? "/news" : undefined}
          rightContent={
            !category && (
              <div className="flex shrink-0">
                <Link
                  to="saved"
                  state={{ from: "/news" }}
                  aria-label="Сохранённые"
                  className="grid size-11 place-items-center rounded-2xl active:bg-card-pressed"
                >
                  <BookmarkIcon size={21} />
                </Link>
                <Link
                  to="unread"
                  state={{ from: "/news" }}
                  aria-label={`Непрочитанные: ${unread.length}`}
                  className="relative grid size-11 place-items-center rounded-2xl bg-card active:bg-card-pressed"
                >
                  <BellIcon size={22} />
                  {!!unread.length && (
                    <span className="absolute right-2 top-2 size-2 rounded-full bg-grade-2 ring-2 ring-card" />
                  )}
                </Link>
              </div>
            )
          }
        />
      </div>
      <div
        key={category ?? "all"}
        className="flex min-h-0 flex-col gap-4 overflow-y-auto pb-[calc(6rem+env(safe-area-inset-bottom))] text-foreground [scrollbar-width:none]"
      >
        <section className="flex min-w-0 flex-col gap-3">
          {!isSaved && groupUrl && (
            <a
              href={groupUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between py-1"
            >
              <span className="text-sm font-medium text-secondary">Новости колледжа</span>
              <span className="shrink-0 text-sm text-secondary">ВКонтакте ↗</span>
            </a>
          )}
          {!isSaved && !result && <NewsSkeleton />}
          {!isSaved && result?.stale && (
            <button className="rounded-2xl bg-card p-4 text-sm" onClick={reload}>
              Не удалось обновить ленту · Повторить
            </button>
          )}
          {feed.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          {!feed.length && (isSaved || (result && !result.stale)) && (
            <p className="rounded-2xl bg-card p-4 text-sm text-secondary">
              {!isSaved && !isUnread
                ? "Нет объявлений"
                : isSaved
                  ? "Нажмите на закладку в посте, чтобы вернуться к нему позже."
                  : "Все публикации прочитаны."}
            </p>
          )}
        </section>
      </div>
    </>
  );
}
