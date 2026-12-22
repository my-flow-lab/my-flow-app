import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// После сборки условных классов оставляем один вариант каждой конфликтующей утилиты Tailwind.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
