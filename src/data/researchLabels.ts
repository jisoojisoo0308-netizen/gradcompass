
const LABELS: Record<string, string> = {
  value: "기준값",
  unit: "단위",
  status: "검증 상태",
  verification_status: "검증 상태",
  applies_to: "적용 대상",
  graduation_credits: "졸업학점",
  major: "전공",
  required: "필수",
  elective: "선택",
  minimum_total: "최소 이수 학점",
  general_education: "교양",
  major_introductory: "전공 기초",
  minimum_gpa: "최저 평균 평점",
  minimum_semesters: "최소 이수 학기",
  required_courses: "필수 과목",
  double_major: "복수전공",
  minor: "부전공",
  single_major: "단일 전공",
  credits: "학점",
  scope: "적용 범위",
  general: "일반 기준",
  university_wide: "대학 공통 기준",
  exceptions: "예외 사항",
  note: "참고 사항",
  notes: "참고 사항",
  rule: "적용 규정",
  name: "명칭",
  code: "과목 코드",
  verified: "검증됨",
  verified_department: "학과 기준 검증",
  verified_official: "공식 자료 확인",
  partial_verified: "일부 검증",
  not_verified: "미검증",
  reference_only: "참고 자료",
};

export function formatResearchDetails(
  details: string
): string {
  function format(
    value: unknown,
    depth = 0
  ): string {
    const indent = "  ".repeat(depth);

    if (value === null || value === undefined) {
      return "확인 필요";
    }

    if (Array.isArray(value)) {
      return value
        .map((item) => format(item, depth + 1))
        .join("\n");
    }

    if (typeof value === "object") {
      return Object.entries(value)
        .map(([key, item]) => {
          const label = LABELS[key] ?? key;

          if (item !== null && typeof item === "object") {
            return `${indent}${label}\n${format(item, depth + 1)}`;
          }

          return `${indent}${label}: ${format(item)}`;
        })
        .join("\n");
    }

    if (typeof value === "boolean") {
      return value ? "예" : "아니요";
    }

    return LABELS[String(value)] ?? String(value);
  }

  try {
    return format(JSON.parse(details));
  } catch {
    return details;
  }
}
