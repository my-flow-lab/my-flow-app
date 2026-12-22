export type ScorePoint = { label: string; value: number; day?: number };

export type Period = "all" | "week";

export type GradeHistory = Record<Period, ScorePoint[]>;
