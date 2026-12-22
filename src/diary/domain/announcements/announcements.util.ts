import { type NotificationsResponse } from "../../api/contracts";
import type { Post } from "../../../modules/types/news.type";

export function news(items: NotificationsResponse[], owner: string): Post[] {
  return items
    .filter((p) => p.isForStudents !== false)
    .map((p) => {
      const body = String(p.text ?? "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]*>/g, "")
        .trim();
      return {
        id: "diary-" + p.id,
        category: "college",
        author: owner || "Колледж",
        publishedAt: new Date(p.date).getTime(),
        time: new Date(p.date).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" }),
        title: p.title || "Объявление",
        body,
        preview: body.slice(0, 145),
      };
    });
}
