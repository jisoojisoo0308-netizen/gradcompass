
import type { Course, GradeScale } from "../types";
import {
  GRADE_POINTS,
  GRADE_RULES,
  GRADE_MAX,
} from "../data/grades";

// 소수점 둘째 자리까지 반올림
export function roundTo2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// 학점 인정 여부
function earnsCredit(course: Course): boolean {
  if (course.status !== "completed" || !course.grade) {
    return false;
  }

  return GRADE_RULES[course.grade].earnsCredit;
}

// 이수 학점 합계
export function sumEarnedCredits(
  courses: Course[],
  categoryId?: string
): number {
  return courses
    .filter((c) =>
      categoryId ? c.categoryId === categoryId : true
    )
    .filter(earnsCredit)
    .reduce((sum, c) => sum + c.credits, 0);
}

// 평균 평점 계산에 필요한 값
export function calcGpaParts(
  courses: Course[],
  scale: GradeScale
): { weightedSum: number; credits: number } {
  let weightedSum = 0;
  let credits = 0;

  for (const c of courses) {
    if (c.status !== "completed" || !c.grade) continue;
    if (!GRADE_RULES[c.grade].countsInGpa) continue;

    const point = GRADE_POINTS[scale][c.grade];

    if (point === undefined) continue;

    weightedSum += c.credits * point;
    credits += c.credits;
  }

  return { weightedSum, credits };
}

// 평균 평점
export function calcGpa(
  courses: Course[],
  scale: GradeScale
): number | null {
  const { weightedSum, credits } = calcGpaParts(
    courses,
    scale
  );

  if (credits === 0) return null;

  return roundTo2(weightedSum / credits);
}

// 충족률 및 부족 학점
export function calcProgress(
  earned: number,
  required: number
): {
  applicable: boolean;
  percent: number;
  shortage: number;
} {
  if (required <= 0) {
    return {
      applicable: false,
      percent: 0,
      shortage: 0,
    };
  }

  return {
    applicable: true,
    percent: Math.min(
      100,
      Math.round((earned / required) * 100)
    ),
    shortage: Math.max(0, required - earned),
  };
}

// 남은 학점 기본값
export function defaultRemainingCredits(
  totalCredits: number,
  earned: number
): number {
  return Math.max(0, totalCredits - earned);
}

export type RequiredGpaResult =
  | { type: "noRemaining" }
  | { type: "alreadyAchieved" }
  | { type: "impossible" }
  | { type: "needed"; value: number };

// 목표 평점 달성에 필요한 평균 평점
export function calcRequiredGpa(
  courses: Course[],
  scale: GradeScale,
  targetGpa: number,
  remainingCredits: number
): RequiredGpaResult {
  if (remainingCredits <= 0) {
    return { type: "noRemaining" };
  }

  const { weightedSum, credits } = calcGpaParts(
    courses,
    scale
  );

  const maxGpa = GRADE_MAX[scale];

  const raw =
    (
      targetGpa * (credits + remainingCredits)
      - weightedSum
    ) / remainingCredits;

  if (raw <= 0) {
    return { type: "alreadyAchieved" };
  }

  if (raw > maxGpa + 1e-9) {
    return { type: "impossible" };
  }

  return {
    type: "needed",
    value: Math.ceil(raw * 100 - 1e-9) / 100,
  };
}

// 학기별 평균 평점
export function calcSemesterGpa(
  courses: Course[],
  scale: GradeScale,
  year: number,
  term: Course["term"]
): number | null {
  const semesterCourses = courses.filter(
    (c) => c.year === year && c.term === term
  );

  return calcGpa(semesterCourses, scale);
}
