import type { Person } from "./base.type.ts";
import type { AbsenceType, LessonTypes, MarkKeys, TLesson, TMark } from "./marks.type.ts";

export interface Task {
  attachments: [];
  id: number;
  isRequired: boolean;
  mark: MarkKeys;
  topic?: string;
  condition: string | null;
  type: TLesson;
}

export type Teacher = Person;

export interface Classroom {
  buildingName: string;
  buildingId?: number;
  id: number;
  name: string;
}

export interface Timetable {
  classroom: Classroom;
  teacher?: Teacher;
}

export interface Gradebook {
  id: number;
  lessonType: LessonTypes;
  tasks?: Task[];
  themes?: string[];
  absenceType?: AbsenceType;
}

export type Lesson =
  | {
      endTime: string;
      startTime: string;
    }
  | {
      endTime: string;
      startTime: string;
      lessonId?: string;
      tasks: Task[];
      name: string | null;
      timetable: Timetable;
      gradebook: Gradebook;
    };

export interface Day {
  date: Date | string;
  lessons: Lesson[] | null;
  isHoliday: boolean;
  isShort: boolean;
}

export interface IMark {
  subjects: {
    id: number;
    mark: TMark;
    name: string;
  };
}
