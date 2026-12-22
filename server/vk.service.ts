import { Elysia } from "elysia";
import type { IncomingMessage, ServerResponse } from "node:http";
import { feedPath, groupUrl, parseWall, refreshMs } from "../src/modules/helpers/vk.util";

type Feed = { posts: ReturnType<typeof parseWall>; updated: number };

let cache: Feed | undefined;
let pending: Promise<Feed> | undefined;
let retryAt = 0;

async function update() {
  if (!groupUrl) return { posts: [], updated: Date.now() };
  const response = await fetch(groupUrl, {
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("VK unavailable");
  cache = { posts: parseWall(await response.text()), updated: Date.now() };
  return cache;
}

export const vkApi = new Elysia().get(feedPath, async ({ set }) => {
  set.headers["access-control-allow-origin"] = "*";
  if (cache && Date.now() - cache.updated < refreshMs) return cache;
  if (Date.now() >= retryAt) {
    pending ??= update().finally(() => {
      pending = undefined;
    });
    try {
      return await pending;
    } catch {
      retryAt = Date.now() + 30000;
    }
  }
  if (cache) return { ...cache, stale: true };
  set.status = 502;
  return { error: "Не удалось загрузить публикации ВКонтакте" };
});

export function serveVk(req: IncomingMessage, res: ServerResponse) {
  if (req.url?.split("?")[0] !== feedPath) return false;
  void vkApi
    .handle(new Request("http://localhost" + feedPath, { method: req.method }))
    .then(async (response) => {
      const data = await response.text();
      res.writeHead(response.status, Object.fromEntries(response.headers)).end(data);
    })
    .catch(() => res.writeHead(500).end());
  return true;
}
