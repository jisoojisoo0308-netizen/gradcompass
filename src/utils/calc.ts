import type { Course, GradeScale } from "../types";
import { GRADE_POINTS, GRADE_RULES } from "../data/grades";

// 소수점 셋째 자리에서 반올림 (둘째 자리까지 표시)
export function roundTo2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// 이 과목이 학점으로 인정되는지 (이수 완료 + 성적이 학점 인정 대상)
function earnsCredit(course: Course): boolean {
  if (course.status !== "completed" || !course.grade) return false;
  return GRADE_RULES[course.grade].earnsCredit;
}

// 이수 학점 합계 (categoryId를 주면 그 구분만 합산)
export function sumEarnedCredits(courses: Course[], categoryId?: string): number {
  return courses
    .filter((c) => (categoryId ? c.categoryId === categoryId : true))
    .filter(earnsCredit)
    .reduce((sum, c) => sum + c.credits, 0);
}

// 평점 계산에 쓰는 재료: (학점 × 점수)의 합, 평점 반영 학점 합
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
    if (point === undefined) continue; // 이 성적 체계에 없는 성적은 건너뜀
    weightedSum += c.credits * point;
    credits += c.credits;
  }
  return { weightedSum, credits };
}

// 평균 평점. 계산할 과목이 없으면 null (화면에는 "평점 없음"으로 표시)
export function calcGpa(courses: Course[], scale: GradeScale): number | null {
  const { weightedSum, credits } = calcGpaParts(courses, scale);
  if (credits === 0) return null;
  return roundTo2(weightedSum / credits);
}

// 충족률·부족 학점. 필요 학점이 0 이하이면 "해당 없음"
export function calcProgress(
  earned: number,
  required: number
): { applicable: boolean; percent: number; shortage: number } {
  if (required <= 0) return { applicable: false, percent: 0, shortage: 0 };
  return {
    applicable: true,
    percent: Math.min(100, Math.round((earned / required) * 100)),
    shortage: Math.max(0, required - earned),
  };
}
// 남은 학점 기본값: 총 졸업 학점 - 이수 학점 (0보다 작아지지 않음)
export function defaultRemainingCredits(totalCredits: number, earned: number): number {
  return Math.max(0, totalCredits - earned);
}

export type RequiredGpaResult =
  | { type: "noRemaining" }               // 남은 학점이 없습니다
  | { type: "alreadyAchieved" }           // 이미 목표를 달성했습니다
  | { type: "impossible" }                // 목표 달성이 불가능합니다
  | { type: "needed"; value: number };   // 남은 학점 평균 value 이상 필요

// 목표 평점을 달성하려면 남은 학점에서 평균 몇 점이 필요한지 계산
export function calcRequiredGpa(
  courses: Course[],
  scale: GradeScale,
  targetGpa: number,
  remainingCredits: number
): RequiredGpaResult {
  if (remainingCredits <= 0) return { type: "noRemaining" };

  const { weightedSum, credits } = calcGpaParts(courses, scale);
  const raw = (targetGpa * (credits + remainingCredits) - weightedSum) / remainingCredits;

  if (raw <= 0) return { type: "alreadyAchieved" };
  if (raw > scale + 1e-9) return { type: "impossible" };

  // 목표에 모자라지 않도록 소수점 셋째 자리에서 올림
  return { type: "needed", value: Math.ceil(raw * 100 - 1e-9) / 100 };
}

// 학기별 평균 평점 계산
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
