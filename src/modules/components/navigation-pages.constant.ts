import { Home as HomeOutline } from "@solar-icons/react-perf/category/ui/Outline/Home";
import { CalendarMinimalistic as CalendarMinimalisticOutline } from "@solar-icons/react-perf/category/time/Outline/CalendarMinimalistic";
import { UserCircle as UserCircleOutline } from "@solar-icons/react-perf/category/users/Outline/UserCircle";
import { NotebookMinimalistic as NotebookMinimalisticBold } from "@solar-icons/react-perf/category/school/Bold/NotebookMinimalistic";
import { NotebookMinimalistic as NotebookMinimalisticOutline } from "@solar-icons/react-perf/category/school/Outline/NotebookMinimalistic";
import { Home as HomeBold } from "@solar-icons/react-perf/category/ui/Bold/Home";
import { CalendarMinimalistic as CalendarMinimalisticBold } from "@solar-icons/react-perf/category/time/Bold/CalendarMinimalistic";
import { UserCircle as UserCircleBold } from "@solar-icons/react-perf/category/users/Bold/UserCircle";
import { Sun2Icon } from "@solar-icons/react/outline/sun-2";
import { DiplomaIcon } from "@solar-icons/react/outline/diploma";
import { BellIcon } from "@solar-icons/react/outline/bell";
import { SettingsIcon } from "@solar-icons/react/outline/settings";
import { ClockCircleIcon } from "@solar-icons/react/outline/clock-circle";
import { UserRoundedIcon } from "@solar-icons/react/outline/user-rounded";

export const pages = {
  "/schedule": ["Журнал", "Journal", HomeOutline, HomeBold],
  "/grades": ["Оценки", "Grades", CalendarMinimalisticOutline, CalendarMinimalisticBold],
  "/news": ["Объявления", "News", NotebookMinimalisticOutline, NotebookMinimalisticBold],
  "/profile": ["Профиль", "Profile", UserCircleOutline, UserCircleBold],
  "/today": ["Сегодня", "Today", Sun2Icon, Sun2Icon],
  "/grades/finals": ["Итоги", "Finals", DiplomaIcon, DiplomaIcon],
  "/notifications": ["Уведомления", "Inbox", BellIcon, BellIcon],
  "/profile/bells": ["Звонки", "Bells", ClockCircleIcon, ClockCircleIcon],
  "/profile/teachers": ["Преподаватели", "Teachers", UserRoundedIcon, UserRoundedIcon],
  "/profile/settings": ["Настройки", "Settings", SettingsIcon, SettingsIcon],
} as const;
