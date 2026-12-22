import type { Post } from "../types/news.type";
import { create } from "zustand";
import { persist } from "zustand/middleware";

type NewsState = {
  read: string[];
  saved: string[];
  bookmarks: Post[];
  markRead: (id: string) => void;
  toggleSaved: (post: Post) => void;
};

export const useNews = create<NewsState>()(
  persist(
    (set) => ({
      read: [],
      saved: [],
      bookmarks: [],
      markRead: (id) => set(({ read }) => (read.includes(id) ? {} : { read: [...read, id] })),
      toggleSaved: (post) =>
        set(({ saved, bookmarks }) => {
          const { id } = post;
          return {
            bookmarks: saved.includes(id)
              ? bookmarks.filter((p) => p.id !== id)
              : [post, ...bookmarks],
            saved: saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id],
          };
        }),
    }),
    {
      name: "college.news",
      version: 1,
      migrate: (state) => {
        const old = state as NewsState;
        const bookmarks = (old.bookmarks ?? []).filter((post) => post.id.startsWith("vk"));
        return {
          read: old.read ?? [],
          bookmarks,
          saved: bookmarks.map((post) => post.id),
        } as NewsState;
      },
    },
  ),
);
