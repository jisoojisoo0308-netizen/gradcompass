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



export type ScheduleType =
  | "assignment"
  | "exam"
  | "other";

export interface Schedule {
  id: string;
  title: string;
  type: ScheduleType;
  date: string;
  endDate?: string;
  allDay?: boolean;
  startTime?: string;
  endTime?: string;
  subject?: string;
  location?: string;
  memo?: string;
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

  profile?: UserProfile;
  features?: FeatureSettings;
}

// 졸업인증제 관련 타입

export type CertificationArea =
  | "mandatory"
  | "optional";

export type CertificationActivityType =
  | "misDay"
  | "counseling"
  | "language"
  | "certificate"
  | "competition"
  | "studentCouncil"
  | "club"
  | "education"
  | "employment"
  | "custom";

export type CertificationPreset =
  | "hannam-mis"
  | "custom";

export type LanguageExam =
  | "TOEIC"
  | "TOEFL"
  | "TEPS"
  | "OPIc"
  | "TOEIC Speaking";

export interface CertificationActivity {
  ruleYear?: 2025 | 2026;
competitionScope?: "internal" | "external";
  id: string;
  name: string;
  type: CertificationActivityType;
  area: CertificationArea;
  points: number;
  date?: string;
  memo?: string;
  year?: number;
  semester?: "1학기" | "2학기";
  languageExam?: LanguageExam;
  languageScore?: string;
}

export interface CertificationRequirement {
  enabled: boolean;
  preset: CertificationPreset;
  mandatoryPoints: number;
  optionalPoints: number;
}

export interface CertificationData {
  requirement: CertificationRequirement;
  activities: CertificationActivity[];
}
// 사용자 맞춤형 프로필 관련 타입

export type AcademicStatus =
  | "enrolled"
  | "leave"
  | "completed";

export type MajorType =
  | "single"
  | "double"
  | "minor";

export interface UserProfile {
  university: string;
  campus?: string;
  college?: string;
  department: string;
  admissionYear: number;
  currentGrade: number;
  academicStatus: AcademicStatus;
  majorType: MajorType;
  additionalMajor?: string;

  admissionType?: "freshman" | "transfer";
  previousDepartment?: string;
  recognizedCredits?: number;
  recognizedMajorCredits?: number;
  recognizedGeneralCredits?: number;
  includeRecognizedCredits?: boolean;
}

export interface FeatureSettings {
  chapel: boolean;
  certification: boolean;
  certificates: boolean;
  calendar: boolean;
}
// 대학별 졸업 요건 및 공식 자료 관련 타입

export type RequirementVerification =
  | "verified"
  | "partial"
  | "unverified";

export interface RequirementSource {
  title: string;
  url: string;
  publishedAt?: string;
  updatedAt?: string;
  checkedAt?: string;
  verification: RequirementVerification;
  notes?: string;
}

export interface UniversityRequirementPreset {
  id: string;
  university: string;
  department: string;
  admissionYear: number;
  majorType: MajorType;
  gradeScale?: GradeScale;
  requirement: Requirement;
  certification?: CertificationRequirement;
  sources: RequirementSource[];
  notes?: string[];
}