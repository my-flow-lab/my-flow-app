export const storageKey = "potok.update-channel";

export type Channel = "stable" | "beta";

// Сохраняем выбор отдельно от версии сборки. Запрет localStorage не должен блокировать настройки.
export function readChannel(): Channel {
  try {
    return localStorage.getItem(storageKey) === "beta" ? "beta" : "stable";
  } catch {
    return "stable";
  }
}
