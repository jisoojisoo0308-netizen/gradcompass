
import { findUniversityResearch } from "./universityResearchLookup";

type ResearchObject = Record<string, unknown>;

function asRecord(value: unknown): ResearchObject {
  return typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
    ? (value as ResearchObject)
    : {};
}

function isCredit(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0
  );
}

export interface ResearchCreditSuggestion {
  credits: number;
  status: string;
  scope: string;
  details: string;
  sourceFile: string;
  sources: {
    title: string;
    url: string;
  }[];
}

export interface ResearchRequirementSection {
  title: string;
  details: string;
  sourceFile: string;
  sources: {
    title: string;
    url: string;
  }[];
}

function getSources(data: ResearchObject) {
  return Array.isArray(data.sources)
    ? data.sources
        .map(asRecord)
        .filter(
          (source) =>
            typeof source.url === "string" &&
            /^https?:\/\//.test(source.url)
        )
        .map((source) => ({
          title: String(
            source.title ?? source.type ?? "공식 자료"
          ),
          url: String(source.url),
        }))
    : [];
}

const GENERAL_CREDIT_KEYS: Record<string, string> = {
  general: "일반 졸업학점",
  university_wide: "대학 공통 기준",
  general_reference: "일반 참고 기준",
  general_example: "일반 학과 사례",
  general_rule: "일반 기준",
  general_many_departments: "다수 학과 기준",
  general_many_colleges: "다수 단과대 기준",
  four_year_general: "일반 4년제 기준",
  common_example: "공통 기준 사례",
  common_example_2020_plus: "2020학번 이후 참고 기준",
  general_2013_plus: "2013학번 이후 일반 기준",
  "2014_plus_general_reference": "2014학번 이후 참고 기준",
  "2025_general": "2025학번 일반 기준",
  "2025_general_many_departments": "2025학번 다수 학과 기준",
  "2020": "2020학번",
  "2021_2024": "2021~2024학번",
  "2025_onward": "2025학번 이후",
  published_current_page: "공식 안내 페이지 기준",
};

export function getResearchCreditSuggestions(
  university: string
): ResearchCreditSuggestion[] {
  const entries = findUniversityResearch(university);
  const results: ResearchCreditSuggestion[] = [];

  for (const entry of entries) {
    const data = entry.data;
    const sources = getSources(data);

    if (sources.length === 0) continue;

    const academic = asRecord(data.academic_requirements);

    const rawGraduation =
      academic.graduation_credits ??
      data.graduation_credits;

    const graduation = asRecord(rawGraduation);

    const status = String(
      graduation.status ??
        graduation.verification_status ??
        data.verification_status ??
        ""
    );

    function add(
      credits: unknown,
      scope: string,
      suggestionStatus: string
    ) {
      if (!isCredit(credits)) return;

      const exists = results.some(
        (item) =>
          item.credits === credits &&
          item.scope === scope
      );

      if (exists) return;

      results.push({
        credits,
        status: suggestionStatus,
        scope,
        details: JSON.stringify(rawGraduation, null, 2),
        sourceFile: entry.sourceFile,
        sources,
      });
    }

    // 기존 2차 조사 구조 유지
    if (/^verified(?:_|$)/.test(status)) {
      add(
        graduation.value,
        String(
          graduation.applies_to ??
            "세부 적용 대상 확인 필요"
        ),
        status
      );
    }

    // 3~5차 조사: 일반 기준 및 학번별 참고값
    for (const [key, label] of Object.entries(
      GENERAL_CREDIT_KEYS
    )) {
      add(
        graduation[key],
        `${label} · 학과별 예외 확인 필요`,
        "reference_only"
      );
    }

    // 5차 조사: 적용 대상별 배열 구조
    if (Array.isArray(rawGraduation)) {
      for (const item of rawGraduation) {
        const rule = asRecord(item);

        if (typeof rule.scope !== "string") continue;

        add(
          rule.credits,
          `${rule.scope} · 적용 대상 확인 필요`,
          "reference_only"
        );
      }
    }
  }

  return results;
}

export function getResearchRequirementSections(
  university: string
): ResearchRequirementSection[] {
  const entries = findUniversityResearch(university);
  const results: ResearchRequirementSection[] = [];

  const fields = [
    ["graduation_credits", "총 졸업학점"],
    ["major", "전공 이수 요건"],
    ["major_introductory", "전공 기초 요건"],
    ["general_education", "교양 이수 요건"],
    ["minimum_gpa", "최저 평균 평점"],
    ["minimum_semesters", "최소 이수 학기"],
    ["required_courses", "필수 이수 과목"],
    ["non_credit_requirements", "기타 졸업 요건"],
    ["certification_activities", "졸업인증 활동"],
    ["certification_rules", "졸업인증 기준"],
    ["academic_status_changes", "학적 변동 기준"],
    ["academic_changes", "편입·전과·다전공 기준"],
    ["exceptions", "예외 사항"],
    ["conflicting_rules", "상충하는 규정"],
  ];

  for (const entry of entries) {
    const data = entry.data;
    const academic = asRecord(data.academic_requirements);
    const sources = getSources(data);

    if (sources.length === 0) continue;

    for (const [key, title] of fields) {
      const value = academic[key] ?? data[key];

      if (value === null || value === undefined) continue;

      if (Array.isArray(value) && value.length === 0) {
        continue;
      }

      if (
        typeof value === "object" &&
        !Array.isArray(value) &&
        Object.keys(asRecord(value)).length === 0
      ) {
        continue;
      }

      results.push({
        title,
        details:
          typeof value === "string"
            ? value
            : JSON.stringify(value, null, 2),
        sourceFile: entry.sourceFile,
        sources,
      });
    }
  }

  return results;
}
