
export const HANNAM_CERTIFICATION_RULES = {
  2025: {
    totalPoints: 1200,
    mandatoryPoints: 200,
    optionalPoints: 1000,
    misDay: 15,
    counseling: 10,
    counselingMax: 60,
    employment: 500,
    entrepreneurship: 500,
    graduateSchool: 500,
    externalCompetition: 200,
    internalCompetition: 100,
    employmentEducation: 50,
    studentCouncil: 50,
    studentCouncilMax: 200,
    club: 40,
    clubMax: 160,
  },

  2026: {
    totalPoints: 1200,
    mandatoryPoints: 200,
    optionalPoints: 1000,
    misDay: 15,
    counseling: 10,
    counselingMax: 60,
    employment: 1000,
    entrepreneurship: 1000,
    graduateSchool: 1000,
    externalCompetition: 300,
    internalCompetition: 200,
    employmentEducation: 100,
    studentCouncil: 50,
    studentCouncilMax: 200,
    club: 40,
    clubMax: 160,
  },
} as const;

export const HANNAM_CERTIFICATION_SOURCES = [
  {
    title: "2025년 졸업인증제 개정안",
    url: "https://mis.hannam.ac.kr/certification/",
  },
  {
    title: "2026학년도 졸업인증 자격증 기준 변경 안내",
    url: "https://mis.hannam.ac.kr/notice/?mod=document&pageid=7&uid=249",
  },
];

export type CertificationRuleYear =
  keyof typeof HANNAM_CERTIFICATION_RULES;

export function getHannamCertificationRules(
  year: CertificationRuleYear
) {
  return HANNAM_CERTIFICATION_RULES[year];
}
