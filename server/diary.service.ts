import { sessions, lifetime, Status, upstream, login } from "./diary-session.service";
import type { IncomingMessage, ServerResponse } from "node:http";
import { hasLessons, validLessonRange } from "../src/diary/domain/schedule/months.util";
import { routes } from "../src/diary/api/routes.util";

export async function diaryProxy(req: IncomingMessage, res: ServerResponse, next: () => void) {
  if (!req.url?.startsWith("/api/diary/")) return next();
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.removeHeader("Access-Control-Allow-Origin");
  const route = req.url.slice("/api/diary/".length);
  const token = req.headers.authorization?.replace(/^Bearer /, "") ?? "";
  try {
    if (
      req.headers["x-potok"] !== "1" ||
      (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
    )
      throw new Status(403);
    if (route === "login" && req.method === "POST")
      return res.end(JSON.stringify(await login(req)));
    if (route === "logout" && req.method === "POST") {
      sessions.delete(token);
      return res.end("{}");
    }
    const s = sessions.get(token);
    if (!s || s.expires <= Date.now()) throw new Status(401);
    if (req.method !== "GET") throw new Status(405);
    const requested = req.headers["x-potok-student"];
    const studentId = requested === undefined ? s.id : Number(requested);
    if (studentId !== s.id && !s.studentIds?.includes(studentId)) throw new Status(403);
    const paths = routes(studentId);
    let path: string;
    const dates = /^lessons\/(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})$/.exec(route);
    if (dates) {
      if (!validLessonRange(dates[1], dates[2])) throw new Status(400);
      path = paths.lessons + dates[1] + "/" + dates[2];
    } else if (Object.hasOwn(paths, route) && route !== "lessons")
      path = paths[route as keyof typeof paths];
    else throw new Status(404);
    s.expires = Date.now() + lifetime;
    const result = await upstream(s, path);
    if (route === "statement") {
      delete result.students;
      for (const field of ["subjects", "profModules", "courseWorks"])
        for (const row of result[field] ?? []) row.marks = { [studentId]: row.marks?.[studentId] };
    }
    res.end(JSON.stringify(dates && Array.isArray(result) ? result.filter(hasLessons) : result));
  } catch (e) {
    res.statusCode = e instanceof Status ? e.code : 502;
    if (res.statusCode === 401) sessions.delete(token);
    res.end("{}");
  }
}
