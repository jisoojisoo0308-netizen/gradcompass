
import type {
  Course,
  Requirement,
  Certificate,
  GradeScale,
  CertificationData,
  UserProfile,
} from "../types";

import { CHAPEL_CATEGORY_ID } from "../data/categories";
import { sumEarnedCredits, calcGpa } from "./calc";
import { calcCertification } from "./certification";
import { getTransferCredits } from "./transferCredits";

export interface GraduationResult {
  status: "eligible" | "ineligible" | "unknown";
  unmet: string[];
}

// 채플 이수 학기 수 계산
export function countChapelSemesters(
  courses: Course[]
): number {
  const semesters = new Set<string>();

  for (const course of courses) {
    if (
      course.categoryId === CHAPEL_CATEGORY_ID &&
      course.status === "completed" &&
      course.grade === "P" &&
      course.credits === 0
    ) {
      semesters.add(`${course.year}-${course.term}`);
    }
  }

  return semesters.size;
}

// 졸업 가능 여부 판정
export function evaluateGraduation(
  courses: Course[],
  requirement: Requirement | null,
  certificates: Certificate[],
  scale: GradeScale,
  certification?: CertificationData,
  profile?: UserProfile
): GraduationResult {
  if (!requirement || requirement.totalCredits <= 0) {
    return {
      status: "unknown",
      unmet: ["졸업 요건이 설정되지 않았습니다."],
    };
  }

  const unmet: string[] = [];

  // 1. 총 졸업 학점 및 편입 인정 학점
  const recognizedCredits = getTransferCredits(profile);

  const earned =
    sumEarnedCredits(courses) + recognizedCredits;

  if (earned < requirement.totalCredits) {
    unmet.push(
      `총 졸업 학점 ${requirement.totalCredits - earned}학점 부족`
    );
  }

  // 2. 이수 구분별 학점
  for (const category of requirement.categories) {
    const categoryEarned = sumEarnedCredits(
      courses,
      category.id
    );

    if (categoryEarned < category.requiredCredits) {
      unmet.push(
        `${category.name} ${
          category.requiredCredits - categoryEarned
        }학점 부족`
      );
    }
  }

  // 3. 최저 평균 평점
  if (requirement.minGpa !== undefined) {
    const gpa = calcGpa(courses, scale);

    if (gpa === null) {
      unmet.push("평균 평점을 계산할 수 없습니다.");
    } else if (gpa < requirement.minGpa) {
      unmet.push(
        `최저 평균 평점 미충족 (현재 ${gpa.toFixed(2)} / 필요 ${requirement.minGpa.toFixed(2)})`
      );
    }
  }

  // 4. 필수 자격증 개수
  const requiredCertCount =
    requirement.requiredCertCount ?? 0;

  const acquiredCount = certificates.filter(
    (certificate) => certificate.status === "acquired"
  ).length;

  if (acquiredCount < requiredCertCount) {
    unmet.push(
      `필수 자격증 ${
        requiredCertCount - acquiredCount
      }개 부족`
    );
  }

  // 5. 채플 이수 학기
  const requiredChapel =
    requirement.requiredChapelSemesters ?? 0;

  const completedChapel = countChapelSemesters(courses);

  if (completedChapel < requiredChapel) {
    unmet.push(
      `채플 ${requiredChapel - completedChapel}학기 부족`
    );
  }

  // 6. 필수 이수 과목
  for (const name of requirement.requiredCourseNames ?? []) {
    const completed = courses.some(
      (course) =>
        course.name.trim() === name.trim() &&
        course.status === "completed" &&
        course.grade !== undefined &&
        course.grade !== "F" &&
        course.grade !== "NP"
    );

    if (!completed) {
      unmet.push(`필수 과목 미이수: ${name}`);
    }
  }

  // 7. 기타 졸업 조건
  for (const condition of requirement.extraConditions ?? []) {
    if (!condition.done) {
      unmet.push(
        `추가 졸업 요건 미충족: ${condition.name}`
      );
    }
  }

  // 8. 졸업인증제 충족 여부
  if (certification?.requirement.enabled) {
    const result = calcCertification(certification);

    if (result.mandatoryShortage > 0) {
      unmet.push(
        `졸업인증제 필수 영역 ${result.mandatoryShortage}점 부족`
      );
    }

    if (result.optionalShortage > 0) {
      unmet.push(
        `졸업인증제 선택 영역 ${result.optionalShortage}점 부족`
      );
    }
  }

  // 편입 인정 학점의 세부 이수 구분 확인
if (recognizedCredits > 0) {
  return {
    status: "unknown",
    unmet: [
      ...unmet,
      `편입 인정 학점 ${recognizedCredits}학점이 총 졸업학점에 반영되었습니다.`,
      "전공·교양별 인정 범위 및 필수 과목 대체 여부는 추가 확인이 필요합니다.",
    ],
  };
}

  // 설정된 요건 충족 시 공식 확인 안내
 if (unmet.length === 0) {
  return {
    status: "unknown",
    unmet: [
      "현재 등록된 졸업요건을 모두 충족했습니다.",
      "미등록 필수 과목, 졸업인증 및 학과별 추가 요건이 있는지 확인해 주세요.",
      "최종 졸업 가능 여부는 대학의 공식 졸업사정 결과를 기준으로 판단해야 합니다.",
    ],
  };
}

  return {
    status: "ineligible",
    unmet,
  };
}
