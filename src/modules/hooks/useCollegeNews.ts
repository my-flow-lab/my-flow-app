import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { useEffect, useState } from "react";
import { feedPath, groupUrl, parseWall, refreshMs } from "../helpers/vk.util";
import type { Post } from "../types/news.type";

type Feed = { posts: Post[]; stale?: boolean };

const cacheKey = "potok.college.public:" + (import.meta.env.PUBLIC_VK_API_URL || groupUrl);

function savedFeed(): Feed | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey) ?? "null");
    if (Array.isArray(saved?.posts)) return { posts: saved.posts, stale: true };
  } catch {
    /* Storage can be disabled. */
  }
}

let cached: Feed | undefined = savedFeed();
let expires = 0;
let pending: Promise<Feed> | undefined;

async function requestFeed(): Promise<Feed> {
  const endpoint = import.meta.env.PUBLIC_VK_API_URL;
  if (!endpoint && !groupUrl) return { posts: [] };
  if (Capacitor.isNativePlatform() && !endpoint) {
    const response = await CapacitorHttp.get({
      url: groupUrl,
      responseType: "text",
      connectTimeout: 8000,
      readTimeout: 12000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
    });
    return { posts: parseWall(response.data) };
  }
  const response = await fetch(endpoint || feedPath, {
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Feed unavailable");
  const feed = await response.json();
  if (!Array.isArray(feed.posts)) throw new Error("Invalid feed");
  return feed;
}

export function useCollegeNews() {
  const [feed, setFeed] = useState(cached);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    async function refresh() {
      if (document.hidden || Date.now() < expires) return;
      // Multiple mounted readers share one request instead of fetching the same public feed.
      pending ??= requestFeed().finally(() => {
        pending = undefined;
      });
      try {
        cached = await pending;
        if (cached.posts.length) {
          try {
            localStorage.setItem(cacheKey, JSON.stringify({ posts: cached.posts.slice(0, 5) }));
          } catch {
            /* The public feed can still be displayed in memory. */
          }
        }
        expires = Date.now() + (cached.stale ? 30000 : refreshMs);
        if (active) setFeed(cached);
      } catch {
        if (active) setFeed({ posts: cached?.posts ?? [], stale: true });
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [attempt]);
  return {
    feed,
    reload: () => {
      expires = 0;
      setFeed(undefined);
      retry((n) => n + 1);
    },
  };
}
