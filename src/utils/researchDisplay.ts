const LABELS: Record<string, string> = {
  general: "일반 기준",
  graduation_credits: "총 졸업학점",
  total_credits: "총 학점",
  value: "기준값",
  major: "전공",
  major_introductory: "전공기초",
  general_education: "교양",
  required: "필수",
  elective: "선택",
  minimum_total: "최소 이수 학점",
  basic_major_required: "전공기초필수",
  professional_major_general: "일반 전문전공",
  special_physical_education_from_2009:
    "특수체육교육과(2009학번부터)",
  military_science: "군사학과",
  required_from_2021: "교양필수(2021학번부터)",
  elective_2025_minimum: "교양선택 최소(2025학번)",
  elective_areas_minimum: "최소 이수 영역 수",
  total_areas: "전체 영역 수",
  minimum_gpa: "최저 평균 평점",
  minimum_semesters: "최소 이수 학기",
  required_courses: "필수 과목",
  non_credit_requirements: "비학점 요건",
  chapel: "채플",
  required_semesters: "필수 이수 학기",
  volunteer: "봉사활동",
  volunteer_hours: "봉사시간",
  certification: "졸업인증제",
  credits: "학점",
  hours: "시간",
  points: "점수",
  name: "명칭",
  course: "과목",
  requirement: "요건",
  mandatory: "필수 여부",
  department: "학과",
  department_example: "학과별 사례",
  cohort: "입학 연도",
  campus: "캠퍼스",
  university_common: "대학 공통 기준",
  applies_to: "적용 대상",
  exceptions: "예외 사항",
  verification_status: "검증 상태",
  status: "검증 상태",
  notes: "참고 사항",
  source: "출처",
  sources: "출처",
  unverified: "미확인 항목",
  autoApply: "자동 적용 여부",
  autoApplyEligible: "자동 적용 가능 여부",
};

const VALUES: Record<string, string> = {
  verified: "검증 자료",
  verified_official: "공식 자료 기반",
  verified_common: "대학 공통 검증 자료",
  verified_department: "학과별 검증 자료",
  partial: "부분 확인",
  partially_verified: "부분 확인",
  unknown: "미확인",
  unverified: "미검증",
  requires_review: "추가 검토 필요",
  not_found: "자료 미확인",
  true: "예",
  false: "아니요",
};

export function formatResearchStatus(value: unknown): string {
  if (typeof value !== "string") return "추가 확인 필요";
  return VALUES[value] ?? value;
}

export function formatResearchValue(
  value: unknown,
  depth = 0
): string {
  if (value === null || value === undefined) {
    return "미확인";
  }

  if (typeof value === "boolean") {
    return value ? "예" : "아니요";
  }

  if (typeof value === "string") {
    return VALUES[value] ?? (value.trim() || "미확인");
  }

  if (typeof value === "number") {
    return String(value);
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return "등록된 자료 없음";

    return value
      .map((item) => `• ${formatResearchValue(item, depth + 1)}`)
      .join("\n");
  }

  if (typeof value === "object") {
    const entries = Object.entries(value);

    if (entries.length === 0) return "등록된 자료 없음";

    return entries
      .map(([key, item]) => {
        const label = LABELS[key] ?? key.replace(/_/g, " ");
        const formatted = formatResearchValue(item, depth + 1);

        if (item !== null && typeof item === "object") {
          return `${label}\n${formatted
            .split("\n")
            .map((line) => `  ${line}`)
            .join("\n")}`;
        }

        return `${label}: ${formatted}`;
      })
      .join("\n");
  }

  return String(value);
}