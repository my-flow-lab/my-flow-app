const sets = [
  [
    "animals",
    "Зверята",
    "Animals",
    "Утёнок|Лисёнок|Зайка|Лягушка|Котёнок",
    "Duck|Fox|Bunny|Frog|Kitten",
  ],
  [
    "scenery",
    "Пейзажи",
    "Scenery",
    "Розовое море|Закат|Снежная вершина|Лунный лес|Сумерки",
    "Pink sea|Sunset|Snowy peak|Moonlight|Dusk",
  ],
  [
    "pixel",
    "Пиксели",
    "Pixel art",
    "Призрак|Сердце|Слайм|Гриб|Рыцарь",
    "Ghost|Heart|Slime|Mushroom|Knight",
  ],
  [
    "space",
    "Космос",
    "Space",
    "Космонавт|Пришелец|Сатурн|Робот|Ракета",
    "Astronaut|Alien|Saturn|Robot|Rocket",
  ],
  [
    "snacks",
    "Перекус",
    "Snacks",
    "Клубничное молоко|Онигири|Круассан|Матча|Пончик",
    "Strawberry milk|Onigiri|Croissant|Matcha|Donut",
  ],
] as const;

export const collections = sets.map(([key, ru, en, names, english]) => ({
  key,
  ru,
  en,
  items: names.split("|").map((title, i) => ({
    id: key + "-" + (i + 1),
    title,
    english: english.split("|")[i],
    src: "/avatars/sets/" + key + "-" + (i + 1) + ".jpg",
  })),
}));

export const gallerySources = new Map(
  collections.flatMap((set) => set.items.map((item) => [item.id, item.src] as const)),
);
