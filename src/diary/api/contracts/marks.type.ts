import type {
  AbsenceTypesDescriptionKeys,
  AbsenceTypesKeys,
  AdditionalMarks,
  LessonTypeKeys,
  LessonWorkTypeKeys,
} from "./keys.type.ts";

export const LessonWorkType: Record<LessonWorkTypeKeys, string> = {
  Lesson: "Ответ на занятии",
  Control: "Контрольная работа",
  Independent: "Самостоятельная работа",
  Laboratory: "Лабораторная работа",
  Slice: "Срезовая работа",
  Home: "Домашнее задание",
  Test: "Тест",
  Review: "Реферат",
  Report: "Доклад",
  Colloquium: "Коллоквиум",
  SportStandarts: "Сдача спортивных нармативов",
  PracticalWork: "Практическая работа",
  "": "Не указано",
};

export type MarkKeys = "Five" | "Four" | "Three" | "Two" | "Success" | "";

export const Grade: Record<MarkKeys, AdditionalMarks | number> = {
  Five: 5,
  Four: 4,
  Three: 3,
  Two: 2,
  Success: "Зч",
  "": "Д", // Empty grade as 'Д'
} as const;

export const LessonType: Record<LessonTypeKeys, string> = {
  Lecture: "Лекция",
  Lesson: "Урок",
  PracticalWork: "Практ. работа",
  PracticalTraining: "Практ. занятие",
  Seminar: "Семинар",
  Practice: "Практика",
  Laboratory: "Лаб. занятие",
  Self: "Сам. работа",
  Consultation: "Консультация",
  Excursion: "Экскурсия",
  Examination: "Контр. работа",
  Composition: "Сочинение",
  BusinessGame: "Деловая игра",
  SportStandarts: "Сдача спорт. нормативов",
  "": "Не указан",
};

export const AbsenceTypes: Record<AbsenceTypesKeys, AbsenceTypesDescriptionKeys> = {
  IsAbsent: "Н",
  IsLate: "О",
  IsAbsentByNotValidReason: "НП",
  SickLeave: "Б",
  IsAbsentByValidReason: "УП",
};

export const AbsenceTypesColors: Record<AbsenceTypesKeys, ColorKeys> = {
  IsAbsent: "red",
  IsLate: "yellow",
  IsAbsentByNotValidReason: "red",
  SickLeave: "blue",
  IsAbsentByValidReason: "blue",
};

export type ColorKeys = "red" | "yellow" | "blue";

export const AbsenceTypesDescription: Record<AbsenceTypesDescriptionKeys, string> = {
  Н: "Отсутствие",
  О: "Опоздание",
  НП: "Неуважительная причина",
  УП: "Уважительная причина",
  Б: "Пропуск по болезни",
};

export type TMark = MarkKeys;

export type TLesson = keyof typeof LessonWorkType;

export type LessonTypes = keyof typeof LessonType;

export type AbsenceType = keyof typeof AbsenceTypes;
