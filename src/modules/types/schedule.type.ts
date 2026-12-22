export interface ScheduleData {
  id: string;
  times: {
    start: string;
    end: string;
  };
  subject: string;
  typeSubject: string;
  principal: string;
  floor: string;
}

export interface GradeItem {
  id: string;
  title: string;
  subtitle: string;
  mark: string;
  markColor: "purple" | "blue" | "green" | "red" | "gray";
}

export interface SubjectDetails {
  id: string; // Связь с ScheduleData
  title: string;
  lessonType: string;
  time: {
    start: string;
    end: string;
  };
  building: string;
  room: string;
  topic: string;
  teacher: {
    name: string;
  };
  grades: GradeItem[];
}
