import {
  HANNAM_CERTIFICATION_RULES,
} from "../data/hannamCertificationRules";
import type {
  CertificationData,
  CertificationActivityType,
  CertificationActivity,
} from "../types";

export const DEFAULT_CERTIFICATION: CertificationData = {
  requirement: {
    enabled: false,
    preset: "custom",
    mandatoryPoints: 0,
    optionalPoints: 0,
  },
  activities: [],
};

export const HANNAM_MIS_REQUIREMENT = {
  enabled: true,
  preset: "hannam-mis" as const,
  mandatoryPoints: 200,
  optionalPoints: 1000,
};

export const ACTIVITY_LABELS: Record<
  CertificationActivityType,
  string
> = {
  misDay: "MIS-DAY 출석",
  counseling: "교수 상담",
  language: "어학 성적",
  certificate: "자격증",
  competition: "공모전 입상",
  studentCouncil: "학생회 활동",
  club: "학술 동아리",
  education: "취·창업 교육",
  employment: "취업·창업·대학원 진학",
  custom: "기타 인증 활동",
};

// 활동별 최대 인정 점수
export const HANNAM_ACTIVITY_LIMITS: Partial<
  Record<CertificationActivityType, number>
> = {
  counseling: 60,
  studentCouncil: 200,
  club: 160,
  employment: 1000,
};

// 활동별 기본 인정 점수
export const HANNAM_ACTIVITY_POINTS: Partial<
  Record<CertificationActivityType, number>
> = {
  misDay: 15,
  counseling: 10,
  studentCouncil: 50,
  club: 40,
  education: 100,
  employment: 1000,
};

// 활동명 비교를 위한 정리
export function getHannamActivityPoints(
  type: CertificationActivityType,
  year: 2025 | 2026,
  scope?: "internal" | "external"
): number | undefined {
  const rules = HANNAM_CERTIFICATION_RULES[year];

  switch (type) {
    case "misDay":
      return rules.misDay;
    case "counseling":
      return rules.counseling;
    case "studentCouncil":
      return rules.studentCouncil;
    case "club":
      return rules.club;
    case "education":
      return rules.employmentEducation;
    case "employment":
      return rules.employment;
    case "competition":
      return scope === "internal"
        ? rules.internalCompetition
        : scope === "external"
          ? rules.externalCompetition
          : undefined;
    default:
      return undefined;
  }
}
function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, "").toLowerCase();
}

// 동일 활동 중복 확인
export function isDuplicateActivity(
  activity: CertificationActivity,
  activities: CertificationActivity[]
): boolean {
  return activities.some(
    (item) =>
      item.id !== activity.id &&
      item.type === activity.type &&
      normalizeName(item.name) ===
        normalizeName(activity.name) &&
      (item.date ?? "") === (activity.date ?? "")
  );
}

// 인정 점수 계산
export function getRecognizedActivities(
  data: CertificationData
) {
  const isHannam =
    data.requirement.preset === "hannam-mis";

  const usedPoints: Partial<
    Record<CertificationActivityType, number>
  > = {};

  const seen = new Set<string>();

  let employmentUsed = false;

  return data.activities.map((activity) => {
    let recognizedPoints = Math.max(0, activity.points);

    if (isHannam) {
      const key = [
        activity.type,
        normalizeName(activity.name),
        activity.date ?? "",
      ].join("|");

      if (seen.has(key)) {
        recognizedPoints = 0;
      }

      seen.add(key);

      // 활동별 기본 배점 제한
    const fixedPoints = activity.ruleYear
  ? getHannamActivityPoints(
      activity.type,
      activity.ruleYear,
      activity.competitionScope
    )
  : HANNAM_ACTIVITY_POINTS[activity.type];
      if (fixedPoints !== undefined) {
        recognizedPoints = Math.min(
          recognizedPoints,
          fixedPoints
        );
      }

      // 취업·창업·진학 중 한 항목만 인정
      if (activity.type === "employment") {
        if (employmentUsed) {
          recognizedPoints = 0;
        }

        if (recognizedPoints > 0) {
          employmentUsed = true;
        }
      }

      // 활동별 최대 인정 점수 제한
      const limit =
        HANNAM_ACTIVITY_LIMITS[activity.type];

      if (limit !== undefined) {
        const used = usedPoints[activity.type] ?? 0;

        recognizedPoints = Math.min(
          recognizedPoints,
          Math.max(0, limit - used)
        );
      }

      usedPoints[activity.type] =
        (usedPoints[activity.type] ?? 0) +
        recognizedPoints;
    }

    return {
      ...activity,
      recognizedPoints,
    };
  });
}

// 전체 졸업인증점수 계산
export function calcCertification(
  data: CertificationData
) {
  const { requirement } = data;

  const activities = getRecognizedActivities(data);

  const mandatoryPoints = activities
    .filter((activity) => activity.area === "mandatory")
    .reduce(
      (sum, activity) =>
        sum + activity.recognizedPoints,
      0
    );

  const optionalPoints = activities
    .filter((activity) => activity.area === "optional")
    .reduce(
      (sum, activity) =>
        sum + activity.recognizedPoints,
      0
    );

  const mandatoryShortage = Math.max(
    0,
    requirement.mandatoryPoints - mandatoryPoints
  );

  const optionalShortage = Math.max(
    0,
    requirement.optionalPoints - optionalPoints
  );

  const mandatoryPercent =
    requirement.mandatoryPoints > 0
      ? Math.min(
          100,
          Math.round(
            (mandatoryPoints /
              requirement.mandatoryPoints) *
              100
          )
        )
      : 100;

  const optionalPercent =
    requirement.optionalPoints > 0
      ? Math.min(
          100,
          Math.round(
            (optionalPoints /
              requirement.optionalPoints) *
              100
          )
        )
      : 100;

  const totalPoints =
    mandatoryPoints + optionalPoints;

  const registeredPoints = data.activities.reduce(
    (sum, activity) => sum + activity.points,
    0
  );

  return {
    enabled: requirement.enabled,

    mandatoryPoints,
    optionalPoints,
    totalPoints,

    registeredPoints,

    excludedPoints: Math.max(
      0,
      registeredPoints - totalPoints
    ),

    requiredTotal:
      requirement.mandatoryPoints +
      requirement.optionalPoints,

    mandatoryShortage,
    optionalShortage,

    mandatoryPercent,
    optionalPercent,

    fulfilled:
      !requirement.enabled ||
      (mandatoryShortage === 0 &&
        optionalShortage === 0),
  };
}

// TOEIC 점수 환산
export function calcToeicPoints(score: number): number {
  if (
    !Number.isInteger(score) ||
    score < 10 ||
    score > 990 ||
    score % 5 !== 0
  ) {
    return 0;
  }

  if (score >= 800) return 800;
  if (score >= 700) return 700;
  if (score >= 600) return 600;

  return 0;
}

// TOEFL iBT 점수 환산 (120점 척도)
export function calcToeflPoints(score: number): number {
  if (
    !Number.isInteger(score) ||
    score < 0 ||
    score > 120
  ) {
    return 0;
  }

  if (score >= 90) return 800;
  if (score >= 80) return 700;
  if (score >= 70) return 600;

  return 0;
}

// New TEPS 점수 환산
export function calcTepsPoints(score: number): number {
  if (
    !Number.isInteger(score) ||
    score < 0 ||
    score > 600
  ) {
    return 0;
  }

  if (score >= 300) return 800;
  if (score >= 270) return 700;
  if (score >= 230) return 600;

  return 0;
}

// TOEIC Speaking 점수 환산
export function calcToeicSpeakingPoints(
  score: number
): number {
  if (
    !Number.isInteger(score) ||
    score < 0 ||
    score > 200 ||
    score % 10 !== 0
  ) {
    return 0;
  }

  if (score >= 150) return 800;
  if (score >= 140) return 700;

  return 0;
}

// OPIc 등급 환산
export function calcOpicPoints(grade: string): number {
  const normalized = grade.trim().toUpperCase();

  if (
    ["IM3", "IH", "AL"].includes(normalized)
  ) {
    return 800;
  }

  if (normalized === "IM2") {
    return 700;
  }

  return 0;
}