import { type Recap } from "../domain/recap/recap.util";
import { create } from "zustand";
import { type Profile } from "../api/diary-client.service";
import type { summarize, RealLesson } from "../domain";
import { type GradeChange, type ScheduleBatch } from "../domain/shared/changes.util";
import type { AcademicRecord, AttestationResponse } from "../api/contracts";
import type { Post } from "../../modules/types/news.type";

export type Data = {
  recap?: Recap;
  gradeHistory?: GradeChange[];
  gradePeriod?: string;
  gradeCheckedAt?: number;
  scheduleHistory?: ScheduleBatch[];
  unavailable?: boolean;
  storageError?: boolean;
  synced?: number;
  selectedSemester?: number;
  profile: Profile | null;
  performance?: ReturnType<typeof summarize>;
  finals?: AcademicRecord;
  statement?: AttestationResponse;
  posts: Post[];
  days: Record<string, RealLesson[]>;
  archiveDays: Record<string, RealLesson[]>;
  loaded: Record<string, number>;
  errors: Record<string, string>;
  loading: boolean;
};

export const empty: Data = {
  profile: null,
  posts: [],
  days: {},
  archiveDays: {},
  loaded: {},
  errors: {},
  loading: false,
};
export const useDiary = create<Data>(() => empty);
