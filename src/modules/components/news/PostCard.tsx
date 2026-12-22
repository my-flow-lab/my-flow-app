import { ArrowRightUpIcon } from "@solar-icons/react/outline/arrow-right-up";
import { BookmarkIcon } from "@solar-icons/react/outline/bookmark";
import { BookmarkIcon as SavedIcon } from "@solar-icons/react/bold/bookmark";
import { open } from "../../libs/bottom-sheet";
import { type Post } from "../../types/news.type";
import { useNews } from "../../stores/news.store";

function SaveButton({ post }: { post: Post }) {
  const saved = useNews((s) => s.saved.includes(post.id));
  const Icon = saved ? SavedIcon : BookmarkIcon;
  return (
    <button
      type="button"
      aria-label={saved ? "Убрать из сохранённых" : "Сохранить пост"}
      aria-pressed={saved}
      onClick={() => useNews.getState().toggleSaved(post)}
      className="grid size-11 shrink-0 place-items-center rounded-xl text-secondary active:bg-card-pressed aria-pressed:text-foreground"
    >
      <Icon size={20} />
    </button>
  );
}

export function PostDetails({ post }: { post: Post }) {
  return (
    <article className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-semibold">{post.author}</div>
          <div className="text-sm text-secondary">{post.time}</div>
        </div>
        {post.url && <SaveButton post={post} />}
      </div>
      {post.url ? (
        <>
          {!!post.images?.length && (
            <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto [scrollbar-width:none]">
              {post.images.map((url, i) => (
                <img
                  loading="lazy"
                  decoding="async"
                  key={i}
                  src={url}
                  alt={"Вложение " + (i + 1)}
                  className="max-h-[50dvh] w-full shrink-0 snap-center rounded-2xl object-contain"
                />
              ))}
            </div>
          )}
          <p className="select-text whitespace-pre-wrap text-[16px] leading-[1.6] [overflow-wrap:anywhere]">
            {post.body || post.title}
          </p>
          <a
            href={post.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl bg-sheet-card py-3 font-medium"
          >
            Открыть во ВКонтакте <ArrowRightUpIcon size={18} />
          </a>
        </>
      ) : (
        <>
          {post.cover && (
            <img
              loading="lazy"
              decoding="async"
              className="w-full rounded-2xl"
              src={post.cover}
              alt={post.alt}
            />
          )}
          <h2 className="text-xl font-bold">{post.title}</h2>
          {!post.id.startsWith("diary-") && <p className="leading-6">{post.preview}</p>}
          <p className="leading-6">{post.body}</p>
        </>
      )}
    </article>
  );
}

export function PostCard({ post }: { post: Post }) {
  const { title, preview } = postExcerpt(post);
  const unread = useNews((s) => !s.read.includes(post.id));
  function showPost() {
    useNews.getState().markRead(post.id);
    open({ label: post.title, element: <PostDetails post={post} /> });
  }

  const photos = post.images?.length ? post.images : post.cover ? [post.cover] : [];
  return (
    <article className="relative rounded-2xl bg-card px-4 pb-4 [overflow-wrap:anywhere]">
      <div className="-mr-2 flex min-h-12 items-center gap-2 text-[13px] text-secondary">
        {unread && <span className="size-2 shrink-0 rounded-full bg-grade-2" aria-label="Новое" />}
        <span className="flex-1">{post.time}</span>
        <div className="relative z-10">
          <SaveButton post={post} />
        </div>
      </div>
      <h3 className="text-[17px] font-semibold leading-[1.35] tracking-[-.015em]">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={showPost}
          className="text-left after:absolute after:inset-0 after:rounded-2xl active:after:bg-foreground/5 focus-visible:after:bg-foreground/10"
        >
          {title}
        </button>
      </h3>
      {preview && (
        <p className="mt-2 line-clamp-3 text-[15px] leading-[1.5] text-foreground/75">{preview}</p>
      )}
      {!!photos.length && (
        <div className="mt-3 flex gap-1.5 overflow-hidden rounded-xl">
          {photos.slice(0, 2).map((src, i) => (
            <img
              key={i}
              loading="lazy"
              decoding="async"
              src={src}
              alt={i === 0 ? post.alt : ""}
              className={
                photos.length === 1
                  ? "max-h-[min(60dvh,360px)] w-full bg-foreground/5 object-contain"
                  : "aspect-square min-w-0 flex-1 object-cover"
              }
            />
          ))}
        </div>
      )}
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="font-medium">Читать полностью</span>
        {photos.length > 1 && <span className="text-secondary">Фото · {photos.length}</span>}
      </div>
    </article>
  );
}

// Older saved posts can have a truncated title and a preview starting at paragraph two.
export function postExcerpt(post: Post) {
  const clean = (line: string) =>
    line.replace(/^(?:(?:#\S+|\p{Extended_Pictographic})[\s\uFE0F]*)+/u, "").trim();
  const lines = post.url
    ? post.body
        ?.split(/\n+/)
        .map((line) => clean(line.trim()))
        .filter(Boolean)
    : [];
  const lead = lines?.shift() || clean(post.title) || "Публикация колледжа";
  const first = lead.match(/^.{25,155}?[.!?](?=\s|$)/u)?.[0];
  const title = first || (lead.length > 165 ? lead.slice(0, 165).replace(/\s+\S*$/u, "") : lead);
  const rest = [lead.slice(title.length).trim(), ...(lines ?? [])].filter(Boolean).join(" ");
  const preview = rest || clean(post.preview || "");
  return { title, preview: preview === title ? "" : preview };
}
