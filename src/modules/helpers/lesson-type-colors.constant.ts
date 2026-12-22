// Tailwind ищет в исходниках полные имена классов. Сборка строки из цвета и префикса здесь не подходит.
export const lessonTypeColors: Record<string, string> = {
  Лекция: "bg-lesson-lecture/50",
  Практика: "bg-lesson-practice/50",
  "Практическое занятие": "bg-lesson-workshop/50",
  Лабораторная: "bg-lesson-lab/50",
  Семинар: "bg-lesson-seminar/50",
};
