
import { getFocusedUniversityData } from "./focusedUniversityData";
import { isSupportedUniversity } from "./supportedUniversities";
import type { UserProfile } from "../types";

export interface SmartRequirementItem {
  key: string;
  label: string;
  value: number | null;
  status: "verified" | "partial" | "unknown";
  note?: string;
}

type ResearchObject = Record<string, unknown>;

function asObject(value: unknown): ResearchObject {
  return value &&
    typeof value === "object" &&
    !Array.isArray(value)
    ? (value as ResearchObject)
    : {};
}

function isVerified(value: unknown): boolean {
  return (
    typeof value === "string" &&
    [
      "verified",
      "verified_official",
      "verified_common",
      "verified_current_rule",
      "verified_department",
    ].includes(value)
  );
}

function getUniversitySuggestions(
  profile: UserProfile
): SmartRequirementItem[] {
  const university = getFocusedUniversityData(
    profile.university
  );

  if (!university) return [];

  const items: SmartRequirementItem[] = [];

  function add(
    key: string,
    label: string,
    value: unknown,
    status: unknown,
    note?: string
  ) {
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < 0 ||
      !isVerified(status)
    ) {
      return;
    }

    items.push({
      key,
      label,
      value,
      status: "partial",
      note:
        note ??
        "공식 조사 자료입니다. 본인의 교육과정 적용 여부를 확인해 주세요.",
    });
  }

  for (const record of university.records) {
    if (!("data" in record)) continue;

    const data = asObject(record.data);

    const cohorts = data.priority_cohorts;

    if (
      !Array.isArray(cohorts) ||
      !cohorts.map(String).includes(
        String(profile.admissionYear)
      )
    ) {
      continue;
    }

    const scope = asObject(data.scope);

    const academic = asObject(
      data.academic_requirements
    );

    const credits = asObject(
      academic.graduation_credits
    );

    // 기존 총 졸업학점 추천 기능 유지
    if (
      typeof credits.value === "number" &&
      credits.value > 0 &&
      typeof credits.status === "string" &&
      credits.status.startsWith("verified")
    ) {
      items.push({
        key: "totalCredits",
        label: "총 졸업학점",
        value: credits.value,
        status: "partial",
        note:
          "조사 기준 학점입니다. 학과별 예외와 적용 학번을 확인한 후 적용해 주세요.",
      });
    }

    // 편입 및 다전공 학생에게 일반 전공 기준 적용 방지
    if (
      profile.admissionType === "transfer" ||
      profile.majorType !== "single"
    ) {
      continue;
    }

    // 대학 공통 기준만 추천
    if (scope.university_common !== true) {
      continue;
    }

    const gpa = asObject(
      academic.minimum_gpa
    );

    add(
      "minGpa",
      "최저 평균 평점",
      gpa.value,
      gpa.status
    );

    const major = asObject(
      academic.major
    );

    const foundation = asObject(
      academic.major_introductory
    );

    const general = asObject(
      academic.general_education
    );

    if (major.status === "verified_common") {
      add(
        "major-required",
        "전공필수",
        major.required,
        major.status
      );

      add(
        "major-elective",
        "전공선택",
        major.elective,
        major.status
      );
    }

    if (
      foundation.status === "verified_common"
    ) {
      add(
        "major-foundation",
        "전공기초",
        foundation.credits,
        foundation.status
      );
    }

    if (
      general.status === "verified_common"
    ) {
      add(
        "general-required",
        "교양필수",
        general.required,
        general.status
      );

      add(
        "general",
        "교양선택",
        general.elective,
        general.status
      );
    }

    const nonCredit = asObject(
      data.non_credit_requirements
    );

    const chapel = asObject(
      nonCredit.chapel
    );

    if (
      chapel.status === "verified_common"
    ) {
      add(
        "requiredChapelSemesters",
        "채플 이수 학기",
        chapel.required_semesters,
        chapel.status
      );
    }
  }

  // 동일 항목 중복 제거 및 상충 데이터 처리
  const grouped = new Map<
    string,
    SmartRequirementItem[]
  >();

  for (const item of items) {
    const existing =
      grouped.get(item.key) ?? [];

    grouped.set(item.key, [
      ...existing,
      item,
    ]);
  }

  return Array.from(grouped.values()).map(
    (group) => {
      const values = new Set(
        group.map((item) => item.value)
      );

      if (values.size > 1) {
        return {
          ...group[0],
          value: null,
          status: "unknown" as const,
          note:
            "조사 자료 간 기준이 다릅니다. 공식 교육과정 확인이 필요합니다.",
        };
      }

      return group[0];
    }
  );
}

export function getSmartRequirements(
  profile?: UserProfile
): SmartRequirementItem[] {
  if (!profile) return [];

  if (
    !isSupportedUniversity(
      profile.university
    )
  ) {
    return [];
  }

  // 한남대학교 경영정보학과 기존 데이터 유지
  if (
    profile.university.trim() ===
      "한남대학교" &&
    profile.department.trim() ===
      "경영정보학과" &&
    profile.admissionYear === 2025 &&
    profile.admissionType !== "transfer" &&
    profile.majorType === "single"
  ) {
    return [
      {
        key: "totalCredits",
        label: "총 졸업학점",
        value: 126,
        status: "partial",
        note: "2025학년도 교육과정 조사 자료",
      },
      {
        key: "major-foundation",
        label: "전공기초",
        value: 6,
        status: "partial",
      },
      {
        key: "major-required",
        label: "전공필수",
        value: 15,
        status: "partial",
        note: "편성학점과 최소 이수학점 확인 필요",
      },
      {
        key: "major-elective",
        label: "전공선택",
        value: null,
        status: "unknown",
      },
      {
        key: "general-required",
        label: "교양필수",
        value: 13,
        status: "partial",
      },
      {
        key: "general",
        label: "교양선택",
        value: 17,
        status: "partial",
      },
      {
        key: "minGpa",
        label: "최저 평균 평점",
        value: null,
        status: "unknown",
      },
      {
        key: "requiredChapelSemesters",
        label: "채플 이수 학기",
        value: null,
        status: "unknown",
      },
    ];
  }

  return getUniversitySuggestions(profile);
}
