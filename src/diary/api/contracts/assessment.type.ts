import type { Person } from "./base.type.ts";
import type { ExaminationKeys, TermSubjectExaminationKeys } from "./keys.type.ts";
import type { AbsenceType, MarkKeys, TMark } from "./marks.type.ts";
import type { Teacher } from "./schedule.type.ts";

export interface DayWithMarks {
  day: Date;
  absenceType?: AbsenceType;
  markValues: MarkKeys[];
}

export interface DayWithMarksForSubject {
  subjectName: string;
  daysWithMarks?: DayWithMarks[];
  averageMark: TMark;
}

export interface MonthsWithDays {
  month: {
    num: number;
    name: string;
  };
  daysWithLessons: Date[];
}

export interface PerformanceCurrent {
  daysWithMarksForSubject: DayWithMarksForSubject[];
  monthsWithDays: MonthsWithDays[];
}

export const Examinations: Record<ExaminationKeys, string> = {
  DifferentiatedTest: "Дифф. зачёт",
  Test: "Зачёт",
  Exam: "Экзамен",
  Other: "Др. форма контроля",
};

export const TermSubjectExaminations: Record<TermSubjectExaminationKeys, string> = {
  profModules: "Квалиф. экзамены по ПМ",
  subjects: "Зачёты",
  courseWorks: "Курсовые работы",
};

// export type ExaminationType = keyof typeof Examinations
export type TermType = "Semester";

export interface Subject {
  teacher?: Omit<Teacher, "id">;
  examinationType?: ExaminationKeys;
  marks: Record<string, number | string | { value: MarkKeys }>;
  name: string;
  id: number;
}

export interface AttestationResponse {
  termType: TermType;
  termNumber: number;
  year?: number;
  students?: Person[];
  subjects: Subject[];
  profModules?: Subject[];
  courseWorks?: Subject[];
  departmentName: string;
}

export interface AttestationMark {
  value?: MarkKeys;
}

export type AttestationTerm = {
  isActive: boolean;
  number: number;
  id: number;
};

export interface AttestationSubject extends Omit<Subject, "marks"> {
  finalMark: AttestationMark;
  marks: Record<number, { value?: MarkKeys }>;
}

export interface AcademicYear {
  id: number;
  termType: TermType;
  terms: AttestationTerm[];
  number: number;
  marks?: AttestationMark;
}

/** Ответ от database/students/<id>/attestation **/
export interface AcademicRecord {
  academicYears: AcademicYear[];
  subjects: AttestationSubject[];
}
