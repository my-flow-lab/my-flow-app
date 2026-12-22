import { gallerySources } from "../config/avatars.constant";
import art from "../mocks/art.json";
// Уменьшаем фото до записи в хранилище, чтобы не сохранять многомегабайтный оригинал.
export async function preparePhoto(file: File) {
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const w = image.naturalWidth;
    const h = image.naturalHeight;
    const side = Math.min(w, h);
    if (!side) throw new Error("Empty image");
    const canvas = document.createElement("canvas");
    const size = Math.min(side, 512);
    // A square, bounded canvas preserves the crop and avoids oversized stored images.
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.drawImage(image, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", 0.87);
  } finally {
    // Release the temporary browser URL even if image decoding fails.
    URL.revokeObjectURL(url);
  }
}

export const palette = [
  ["#ffffff", "Белый", "White"],
  ["#ff94b3", "Розовый", "Pink"],
  ["#ffb48c", "Персиковый", "Peach"],
  ["#ffdb75", "Лимонный", "Lemon"],
  ["#77e4b7", "Мятный", "Mint"],
  ["#86c7ff", "Голубой", "Sky"],
  ["#b59aff", "Сиреневый", "Lilac"],
] as const;

export type Kind = keyof typeof art;

export const moods = [
  ["Радостная звезда", "Joyful star"],
  ["Улыбка", "Smile"],
  ["Подмигивание", "Wink"],
  ["Соня", "Sleepy"],
  ["Хохот", "Laugh"],
  ["Удивление", "Surprise"],
  ["Смущение", "Blush"],
  ["Сердитый плюс", "Grumpy plus"],
  ["Цветок", "Flower"],
  ["Ромб в очках", "Cool diamond"],
  ["Любопытство", "Curiosity"],
  ["Облачко", "Cloud"],
  ["Месяц", "Moon"],
  ["Дразнилка", "Tease"],
  ["Молния", "Lightning"],
  ["Влюблённая звезда", "Love star"],
  ["Котёнок", "Kitten"],
  ["Привидение", "Ghost"],
  ["Зайчонок", "Bunny"],
  ["Капля", "Raindrop"],
  ["Медвежонок", "Bear"],
  ["Печенька", "Cookie"],
  ["Робот", "Robot"],
  ["Тюльпан", "Tulip"],
  ["Облачко чата", "Chat bubble"],
  ["Сердечко", "Heart"],
  ["Крабик", "Crab"],
  ["Пламя", "Flame"],
  ["Хлебушек", "Toast"],
  ["Кит", "Whale"],
  ["Сатурн", "Saturn"],
  ["Росток", "Sprout"],
];

export function source(kind: Kind, id: string) {
  if (kind === "avatars" && gallerySources.has(id)) return gallerySources.get(id);
  const file = art[kind].find((item) => item.id === id)?.file;
  return file ? "/" + file : kind === "icons" ? "/potok.svg" : undefined;
}

export { mascotColors } from "./mascot-paint.util";
