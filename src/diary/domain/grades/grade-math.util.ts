function fivesNeeded(count: number, gap: number, goal: number) {
  if (!count) return 1;
  if (gap <= 0) return 0;
  // Если есть хотя бы одна оценка ниже пяти, точное среднее 5,00 недостижимо.
  if (goal === 500) return null;
  return Math.ceil(gap / (500 - goal));
}

export function forecast(marks: (number | string)[], trials: number[], target: number) {
  const values = marks.filter((v): v is number => typeof v === "number" && v >= 2 && v <= 5);
  const sum = values.reduce((a, b) => a + b, 0);
  const count = values.length + trials.length;
  const total = trials.reduce((a, b) => a + b, sum);
  // Считаем в сотых, чтобы погрешность дробей не добавляла лишнюю пятёрку на границе цели.
  const goal = Math.round(target * 100);
  const gap = goal * count - total * 100;
  return {
    current: values.length ? sum / values.length : null,
    projected: count ? total / count : null,
    needed: fivesNeeded(count, gap, goal),
  };
}
