import type { Post } from "../types/news.type";

import { collegeTimeZone, groupUrl, wallOwner as owner } from "../config/college.constant";
export { groupUrl };
export const feedPath = "/api/vk/posts";
export const refreshMs = 5 * 60_000;

type Size = { width: number; url: string };

type Entry = {
  id: number;
  owner_id: number;
  date: number;
  marked_as_ads?: number;
  text?: string;
  attachments?: { photo?: { sizes?: Size[] }; video?: { image?: Size[] } }[];
  copy_history?: Entry[];
};

function toPost(entry: Entry): Post {
  const repost = entry.copy_history?.[0];
  const images = [...(entry.attachments ?? []), ...(repost?.attachments ?? [])].flatMap((item) => {
    const sizes = item.photo?.sizes ?? item.video?.image ?? [];
    const best = sizes
      .filter((s) => /^https:\/\//i.test(s.url))
      .sort((a, b) => b.width - a.width)[0];
    return best ? [best.url] : [];
  });
  const body = [entry.text, repost?.text]
    .filter(Boolean)
    .join("\n\n")
    .replace(/\[(?:club|id|public)\d+\|([^\]]+)\]/g, "$1")
    .trim();
  const summary = body.replace(/^(?:#\S+\s+)+/u, "").trim();
  const first = summary.split(/\n/)[0].trim();
  const title =
    first.length > 95
      ? Array.from(first)
          .slice(0, 92)
          .join("")
          .replace(/\s+\S*$/, "") + "…"
      : first || "Публикация колледжа";
  return {
    id: "vk" + owner + "_" + entry.id,
    url: "https://vk.ru/wall" + owner + "_" + entry.id,
    author: "Колледж · ВКонтакте",
    category: "college",
    publishedAt: entry.date * 1000,
    time: new Date(entry.date * 1000).toLocaleString("ru-RU", {
      timeZone: collegeTimeZone,
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    title,
    body,
    images,
    cover: images[0],
    alt: "",
    preview: summary.slice(first.length).trim().slice(0, 280),
  };
}

// Читаем только JSON с данными стены. Код страницы ВК запускать не требуется.
export function parseWall(html: string): Post[] {
  const json = html.match(
    /window\.cur\.apiPrefetchCache\s*=\s*(\[[\s\S]*?\]);\s*window\.apiPrefetchReadyResolve/,
  )?.[1];
  if (!json) throw new Error("Missing VK data");
  const items: Entry[] = JSON.parse(json).find((x: { method: string }) => x.method === "wall.get")
    ?.response?.items;
  if (!Array.isArray(items)) throw new Error("Missing VK wall");
  if (!owner) throw new Error("Missing VK owner");
  const posts = items
    .filter(
      (p) =>
        p.owner_id === owner &&
        Number.isSafeInteger(p.id) &&
        p.id > 0 &&
        Number.isFinite(p.date) &&
        !p.marked_as_ads,
    )
    .sort((a, b) => b.date - a.date || b.id - a.id);
  if (items.length && !posts.length) throw new Error("Unexpected VK wall");
  return posts
    .filter((post, i) => posts.findIndex((p) => p.id === post.id) === i)
    .slice(0, 5)
    .map(toPost);
}
