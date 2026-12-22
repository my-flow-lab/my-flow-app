import { create } from "zustand";
import { dismiss } from "../../modules/libs/notices";

export const unlockTaps = 10;
export const testId = "potok-notification-test";

export const examples = [
  {
    kind: "grade",
    type: "grades",
    route: "/grades/history",
    name: ["Новая оценка", "New grade"],
    body: ["Математика · 5", "Math · 5"],
  },
  {
    kind: "correction",
    type: "grades",
    route: "/grades/history",
    name: ["Исправление оценки", "Grade correction"],
    body: ["История · 3 → 4", "History · 3 → 4"],
  },
  {
    kind: "room",
    type: "schedule",
    route: "/schedule",
    name: ["Смена кабинета", "Room change"],
    body: ["Информатика · 204 → 312", "Computer science · 204 → 312"],
  },
  {
    kind: "cancel",
    type: "schedule",
    route: "/schedule",
    name: ["Отмена пары", "Class cancelled"],
    body: ["Английский язык · 12:00", "English · 12:00"],
  },
  {
    kind: "news",
    type: "news",
    route: "/news",
    name: ["Объявление колледжа", "College announcement"],
    body: ["Открыта запись на олимпиаду", "Olympiad registration is open"],
  },
] as const;

export type TestKind = (typeof examples)[number]["kind"];

type Sample = Pick<(typeof examples)[number], "type" | "route"> & {
  title: string;
  time: string;
  owner: number;
};

export const useTestInbox = create<{ item?: Sample }>(() => ({}));

export function clearLocalTests() {
  dismiss(testId);
  useTestInbox.setState({ item: undefined });
}
