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