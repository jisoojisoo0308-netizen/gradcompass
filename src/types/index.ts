export type GradeScale = 4.5 | 4.3 | "hannam";

export type Grade =
  | "A+"
  | "A0"
  | "A-"
  | "B+"
  | "B0"
  | "B-"
  | "C+"
  | "C0"
  | "C-"
  | "D+"
  | "D0"
  | "D-"
  | "F"
  | "P"
  | "NP";

export type Term = "1학기" | "2학기" | "여름" | "겨울";

export type CourseStatus = "completed" | "inProgress";

export interface Course {
  id: string;
  name: string;
  credits: number;
  categoryId: string;
  year: number;
  term: Term;
  status: CourseStatus;
  grade?: Grade;
  isRetake: boolean;
}

export interface Category {
  id: string;
  name: string;
  requiredCredits: number;
}

export interface ExtraCondition {
  id: string;
  name: string;
  done: boolean;
}

export interface Requirement {
  categories: Category[];
  totalCredits: number;
  minGpa?: number;
  requiredCertCount?: number;
  requiredChapelSemesters?: number;
  requiredCourseNames: string[];
  extraConditions: ExtraCondition[];
}

export interface Goal {
  targetGpa?: number;
  remainingCreditsOverride?: number;
}

export type CertStatus = "acquired" | "preparing";

export interface Certificate {
  id: string;
  name: string;
  status: CertStatus;
  acquiredDate?: string;
  examDate?: string;
}

export type ScheduleType = "assignment" | "exam";

export interface Schedule {
  id: string;
  title: string;
  type: ScheduleType;
  date: string;
  subject?: string;
  done: boolean;
}

export interface HolidayCache {
  year: number;
  items: {
    date: string;
    name: string;
  }[];
  fetchedAt: string;
}

export interface Settings {
  schemaVersion: number;
  gradeScale: GradeScale;
  onboardingDone: boolean;
  lastBackupAt?: string;
}