import { ClockCircleIcon } from "@solar-icons/react/outline/clock-circle";
import { UserRoundedIcon } from "@solar-icons/react/outline/user-rounded";

export const profileServices = [
  { title: "Расписание звонков", english: "Bell schedule", path: "bells", icon: ClockCircleIcon },
  { title: "Преподаватели", english: "Teachers", path: "teachers", icon: UserRoundedIcon },
] as const;
