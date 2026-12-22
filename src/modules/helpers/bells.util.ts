// Номер задаётся временем звонка, даже если у группы есть окна.
export const bells = [
  { start: "08:30", end: "10:00" },
  { start: "10:10", end: "11:40" },
  { start: "12:20", end: "13:50" },
  { start: "14:10", end: "15:40" },
] as const;

export function pairLabel(start: string) {
  const index = bells.findIndex((bell) => bell.start === start);
  return index < 0 ? null : `${index + 1}-я пара`;
}
