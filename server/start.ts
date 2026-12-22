import { createServer } from "node:http";
import { diaryProxy } from "./diary.service";
import { serveStatic } from "./static.service";
import { serveVk } from "./vk.service";

const port = Number(process.env.PORT || 3000);

createServer((req, res) => {
  // API routes take precedence over static files.
  if (serveVk(req, res)) return;
  void diaryProxy(req, res, () => serveStatic(req, res));
}).listen(port, "127.0.0.1", () => console.log("Поток http://127.0.0.1:" + port));
