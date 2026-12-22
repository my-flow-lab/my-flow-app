// Во всех карточках и в калькуляторе показываем одинаковую точность. Пустое среднее отлично от нуля.
export const score = (n: number | null) => (n === null ? "—" : n.toFixed(2).replace(".", ","));

export const tileWidth = 40;
export const gap = 6;

// Когда все оценки не помещаются, оставляем последнюю ячейку под счётчик +N.
export function gradePreview(count: number, width: number) {
  const capacity = Math.max(1, Math.floor((width + gap) / (tileWidth + gap)));
  const visible = count <= capacity ? count : capacity - 1;
  return { visible, hidden: count - visible };
}
