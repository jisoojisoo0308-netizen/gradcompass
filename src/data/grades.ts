
import type { Grade, GradeScale } from "../types";

// 성적 체계별 실제 만점
export const GRADE_MAX: Record<GradeScale, number> = {
  4.5: 4.5,
  4.3: 4.3,
  hannam: 4.5,
};

// 성적 체계 이름
export const GRADE_SCALE_LABELS: Record<GradeScale, string> = {
  4.5: "4.5점 만점 (일반형)",
  4.3: "4.3점 만점",
  hannam: "4.5점 만점 (한남대형)",
};

// 성적 점수표
export const GRADE_POINTS: Record<
  GradeScale,
  Partial<Record<Grade, number>>
> = {
  4.5: {
    "A+": 4.5, "A0": 4.0,
    "B+": 3.5, "B0": 3.0,
    "C+": 2.5, "C0": 2.0,
    "D+": 1.5, "D0": 1.0,
    "F": 0,
  },

  4.3: {
    "A+": 4.3, "A0": 4.0, "A-": 3.7,
    "B+": 3.3, "B0": 3.0, "B-": 2.7,
    "C+": 2.3, "C0": 2.0, "C-": 1.7,
    "D+": 1.3, "D0": 1.0, "D-": 0.7,
    "F": 0,
  },

  hannam: {
    "A+": 4.5, "A0": 4.3, "A-": 4.0,
    "B+": 3.5, "B0": 3.3, "B-": 3.0,
    "C+": 2.5, "C0": 2.3, "C-": 2.0,
    "D+": 1.5, "D0": 1.3, "D-": 1.0,
    "F": 0,
  },
};

// 성적 선택 목록
export const GRADE_OPTIONS: Record<GradeScale, Grade[]> = {
  4.5: [
    "A+", "A0",
    "B+", "B0",
    "C+", "C0",
    "D+", "D0",
    "F", "P", "NP",
  ],

  4.3: [
    "A+", "A0", "A-",
    "B+", "B0", "B-",
    "C+", "C0", "C-",
    "D+", "D0", "D-",
    "F", "P", "NP",
  ],

  hannam: [
    "A+", "A0", "A-",
    "B+", "B0", "B-",
    "C+", "C0", "C-",
    "D+", "D0", "D-",
    "F", "P", "NP",
  ],
};

// 학점 인정 여부 및 평점 계산 포함 여부
export const GRADE_RULES: Record<
  Grade,
  { earnsCredit: boolean; countsInGpa: boolean }
> = {
  "A+": { earnsCredit: true, countsInGpa: true },
  "A0": { earnsCredit: true, countsInGpa: true },
  "A-": { earnsCredit: true, countsInGpa: true },

  "B+": { earnsCredit: true, countsInGpa: true },
  "B0": { earnsCredit: true, countsInGpa: true },
  "B-": { earnsCredit: true, countsInGpa: true },

  "C+": { earnsCredit: true, countsInGpa: true },
  "C0": { earnsCredit: true, countsInGpa: true },
  "C-": { earnsCredit: true, countsInGpa: true },

  "D+": { earnsCredit: true, countsInGpa: true },
  "D0": { earnsCredit: true, countsInGpa: true },
  "D-": { earnsCredit: true, countsInGpa: true },

  "F": { earnsCredit: false, countsInGpa: true },
  "P": { earnsCredit: true, countsInGpa: false },
  "NP": { earnsCredit: false, countsInGpa: false },
};
