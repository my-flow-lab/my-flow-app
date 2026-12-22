import { Buildings2Icon } from "@solar-icons/react/outline/buildings-2";

export const categories = { college: { title: "Колледж", icon: Buildings2Icon } };

export type Category = keyof typeof categories;

export type Post = {
  id: string;
  category: Category;
  author: string;
  time: string;
  publishedAt?: number;
  title: string;
  preview: string;
  body: string;
  cover?: string;
  alt?: string;
  images?: string[];
  url?: string;
};
