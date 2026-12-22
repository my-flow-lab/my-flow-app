// Публичные преобразования данных дневника. Внутренние модули импортируют зависимости напрямую.
export { markOf, localDay } from "./shared/normalization.util";
export { attendanceForDay } from "./schedule/attendance.util";
export { lessons, trackRoomChanges, type RealLesson } from "./schedule/lessons.util";
export { summarize, summarizeGroups, type MarkGroup } from "./grades/performance.util";
export { news } from "./announcements/announcements.util";
