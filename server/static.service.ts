import type { IncomingMessage, ServerResponse } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { resolve, extname, sep } from "node:path";

const root = resolve("dist");

const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

// Validate the local path before opening it; an HTTP URL must not read outside dist.
export function serveStatic(req: IncomingMessage, res: ServerResponse) {
  const path = (req.url ?? "/").split("?")[0];
  const file = resolve(root, path === "/" ? "index.html" : "." + path);
  if (
    req.method !== "GET" ||
    !file.startsWith(root + sep) ||
    !statSync(file, { throwIfNoEntry: false })?.isFile()
  ) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader("Content-Type", mime[extname(file)] || "application/octet-stream");
  createReadStream(file)
    .on("error", () => res.destroy())
    .pipe(res);
}
