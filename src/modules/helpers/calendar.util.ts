export const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"] as const;

// Ключ должен совпадать с датой в расписании. Перевод в UTC может сдвинуть её на сутки.
export const toKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;

// Воскресенье у Date имеет индекс 0, а в календаре это седьмой день.
export const startOfWeek = (date: Date) => {
  const d = new Date(date);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const addDays = (date: Date, days: number) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

// Шесть полных недель удерживают высоту календаря при перелистывании месяцев.
export const buildMonthGrid = (year: number, month: number) => {
  const start = startOfWeek(new Date(year, month, 1));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
};

export const buildWeek = (date: Date) => {
  const start = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
};

export const formatMonthLabel = (viewDate: Date) =>
  viewDate.toLocaleDateString("ru-RU", { month: "long", year: "numeric" });

export const formatWeekLabel = (weekDays: Date[]) =>
  `${weekDays[0].getDate()}–${weekDays[6].getDate()} ${weekDays[6].toLocaleDateString("ru-RU", {
    month: "short",
  })}`;

export const formatDayLabel = (date: Date) =>
  date.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    weekday: "long",
  });
