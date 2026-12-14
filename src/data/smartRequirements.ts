import { HANNAM_MIS_2026 } from "./hannamVerifiedRequirements";
import researchIndex from "./universityResearchIndex.json";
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

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, "");
}

function matchesCohort(
  value: unknown,
  year: number
): boolean {
  if (Array.isArray(value)) {
    return value.some((item) =>
      matchesCohort(item, year)
    );
  }

  if (typeof value === "number") {
    return value === year;
  }

  if (typeof value !== "string") return false;

  const text = value.trim().replace(/\s+/g, "");

  if (text === String(year)) return true;

  const range = text.match(
    /^(\d{4})[-~–〜](\d{4})(?:학번)?$/
  );

  if (range) {
    return (
      year >= Number(range[1]) &&
      year <= Number(range[2])
    );
  }

  return text === `${year}학번`;
}

function isVerified(value: unknown): boolean {
  return (
    typeof value === "string" &&
    /^verified(?:_|$)/.test(value)
  );
}

function hasExceptions(data: ResearchObject): boolean {
  const exceptions = data.exceptions;

  return (
    (exceptions !== undefined &&
      exceptions !== null &&
      (!Array.isArray(exceptions) ||
        exceptions.length > 0)) ||
    Boolean(data.historical_difference)
  );
}

function mergeSuggestions(
  items: SmartRequirementItem[]
): SmartRequirementItem[] {
  const grouped = new Map<
    string,
    SmartRequirementItem[]
  >();

  for (const item of items) {
    grouped.set(item.key, [
      ...(grouped.get(item.key) ?? []),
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

function getUniversitySuggestions(
  profile: UserProfile
): SmartRequirementItem[] {
  const university = researchIndex.universities.find(
    (item) =>
      normalize(item.name).replace(/^국립/, "") ===
      normalize(profile.university).replace(/^국립/, "")
  );

  if (!university) return [];

  if (
    profile.admissionType === "transfer" ||
    profile.majorType !== "single"
  ) {
    return [];
  }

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

    if (
      data.verification_status === "requires_review"
    ) {
      continue;
    }

    const cohorts =
      data.verified_cohorts ??
      data.priority_cohorts ??
      data.cohort_scope;

    if (
      !matchesCohort(cohorts, profile.admissionYear)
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

    if (scope.university_common !== true) {
      continue;
    }

    // 총 졸업학점
    if (
      typeof credits.value === "number" &&
      credits.value > 0 &&
      isVerified(credits.status)
    ) {
      if (
        hasExceptions(credits) ||
        String(credits.status).includes("department")
      ) {
        items.push({
          key: "totalCredits",
          label: "총 졸업학점",
          value: null,
          status: "unknown",
          note:
            `조사 기준은 ${credits.value}학점이나 학과별 예외 또는 교육과정 차이가 있어 직접 확인이 필요합니다.`,
        });
      } else {
        add(
          "totalCredits",
          "총 졸업학점",
          credits.value,
          credits.status,
          "대학 공통 조사 기준입니다. 적용 학번과 학과 기준을 확인해 주세요."
        );
      }
    }

    // 최저 평균 평점
    const gpa = asObject(
      academic.minimum_gpa
    );

    if (
      gpa.status === "verified_common" &&
      !hasExceptions(gpa)
    ) {
      add(
        "minGpa",
        "최저 평균 평점",
        gpa.value,
        gpa.status
      );
    }

    const major = asObject(
      academic.major
    );

    const foundation = asObject(
      academic.major_introductory
    );

    const general = asObject(
      academic.general_education
    );

    // 전공필수 및 전공선택
    if (
      major.status === "verified_common" &&
      !hasExceptions(major)
    ) {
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

    // 전공기초
    if (
      foundation.status === "verified_common" &&
      !hasExceptions(foundation)
    ) {
      add(
        "major-foundation",
        "전공기초",
        foundation.credits,
        foundation.status
      );
    }

    // 교양필수 및 교양선택
    if (
      general.status === "verified_common" &&
      !hasExceptions(general)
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

    // 채플
    const nonCredit = asObject(
      data.non_credit_requirements
    );

    const chapel = asObject(
      nonCredit.chapel
    );

    if (
      chapel.status === "verified_common" &&
      !hasExceptions(chapel)
    ) {
      add(
        "requiredChapelSemesters",
        "채플 이수 학기",
        chapel.required_semesters,
        chapel.status
      );
    }
  }

  return mergeSuggestions(items);
}

export function getSmartRequirements(
  profile?: UserProfile
): SmartRequirementItem[] {
  if (!profile) return [];

  // 한남대학교 경영정보학과
  // 2025학번 단일전공 기준
  if (
    normalize(profile.university) ===
      "한남대학교" &&
    normalize(profile.department) ===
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
        note:
          "기존 2025학년도 조사 기준입니다. 공식 교육과정 확인 후 적용해 주세요.",
      },
      {
        key: "major-foundation",
        label: "전공기초",
        value: 6,
        status: "partial",
        note:
          "기존 조사 기준이며 공식 최소 이수학점 확인이 필요합니다.",
      },
      {
        key: "major-required",
        label: "전공필수",
        value: null,
        status: "unknown",
        note:
          "기존 조사값은 15학점이나 편성학점과 최소 이수학점의 구분이 필요합니다.",
      },
      {
        key: "major-elective",
        label: "전공선택",
        value: null,
        status: "unknown",
        note:
          "최소 이수학점 확인 필요",
      },
      {
        key: "general-required",
        label: "교양필수",
        value: null,
        status: "unknown",
        note:
          "기존 조사값은 13학점이나 추가 조사 결과와 충돌하여 확인이 필요합니다.",
      },
      {
        key: "general",
        label: "교양선택",
        value: null,
        status: "unknown",
        note:
          "기존 조사값은 17학점이나 추가 조사 결과와 충돌하여 확인이 필요합니다.",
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
        value: 4,
        status: "partial",
        note:
          "한남대학교 채플 이수 참고 기준입니다. 학번별 적용 규정을 확인해 주세요.",
      },
    ];
  }

  // 한남대학교 경영정보학과
  // 2026학번 단일전공 기준
  if (
    normalize(profile.university) === "한남대학교" &&
    normalize(profile.department) === "경영정보학과" &&
    profile.admissionYear === 2026 &&
    profile.admissionType !== "transfer" &&
    profile.majorType === "single"
  ) {
    const suggestions = getUniversitySuggestions(profile);

    const data = HANNAM_MIS_2026;

    const requiredItems: SmartRequirementItem[] = [
      {
        key: "totalCredits",
        label: "총 졸업학점",
        value: data.referenceTotalCredits,
        status: "partial",
        note:
          "2026학년도 교육과정 편람 참고값입니다. 최종 졸업 기준 확인이 필요합니다.",
      },
      {
        key: "major-foundation",
        label: "전공기초",
        value: data.majorFoundationCredits,
        status: "partial",
        note:
          "2026학년도 경영정보학과 교육과정 편람 기준",
      },
      {
        key: "major-required",
        label: "전공필수",
        value: null,
        status: "unknown",
        note:
          "편성학점 15학점. 최소 이수 기준 확인 필요",
      },
      {
        key: "major-elective",
        label: "전공선택",
        value: null,
        status: "unknown",
        note:
          "편성학점 96학점. 최소 이수 기준 확인 필요",
      },
      {
        key: "general-required",
        label: "교양필수",
        value: null,
        status: "unknown",
        note:
          "공통교양 13학점, 선택필수 교양 17학점. 이수 구분 확인 필요",
      },
      {
        key: "general",
        label: "교양선택",
        value: null,
        status: "unknown",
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
        value: 4,
        status: "partial",
        note:
          "한남대학교 채플 이수 참고 기준입니다. 학번별 적용 규정을 확인해 주세요.",
      },
    ];

    return [
      ...suggestions,
      ...requiredItems.filter(
        (item) =>
          !suggestions.some(
            (suggestion) =>
              suggestion.key === item.key
          )
      ),
    ];
  }

  return getUniversitySuggestions(profile);
}