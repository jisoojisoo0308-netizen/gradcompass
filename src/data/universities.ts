import { hasUniversityResearch } from "./universityResearchLookup";
import universityCatalog from "./universityCatalog.json";

import type {
  GradeScale,
  FeatureSettings,
} from "../types";

export interface UniversityOption {
  id: string;
  name: string;
  gradeScale?: GradeScale;
  departments: string[];
  recommendedFeatures?: FeatureSettings;
  hasResearch?: boolean;
}

export const UNIVERSITIES: UniversityOption[] = [
  {
    id: "hannam",
    name: "한남대학교",
    gradeScale: "hannam",

    departments: Array.from(
      new Set([
        "경영정보학과",
        "경영학과",
        "회계학과",
        "경제학과",
        "컴퓨터공학과",
        ...(universityCatalog.universities.find(
          (university) =>
            university.name === "한남대학교"
        )?.departments ?? []),
        "기타 학과",
      ])
    ).filter(
      (name) => name !== "기타(소속학과없음)"
    ),

    recommendedFeatures: {
      chapel: true,
      certification: false,
      certificates: true,
      calendar: true,
    },
  },

  ...universityCatalog.universities
    .filter(
      (university) =>
        university.name !== "한남대학교"
    )
    .map((university) => ({
      id: `univ-${university.name}`,
      name: university.name,
      departments: university.departments.filter(
        (name) => name !== "기타(소속학과없음)"
      ),
    })),

  {
    id: "other",
    name: "기타 대학교",
    departments: [],
  },
];

export const DEFAULT_FEATURES: FeatureSettings = {
  chapel: false,
  certification: false,
  certificates: true,
  calendar: true,
};

export const ADMISSION_YEARS = Array.from(
  { length: 20 },
  (_, index) =>
    new Date().getFullYear() + 1 - index
);

export const ACADEMIC_STATUS_OPTIONS = [
  {
    value: "enrolled",
    label: "재학",
  },
  {
    value: "leave",
    label: "휴학",
  },
  {
    value: "completed",
    label: "수료",
  },
] as const;

export const MAJOR_TYPE_OPTIONS = [
  {
    value: "single",
    label: "단일 전공",
  },
  {
    value: "double",
    label: "복수전공",
  },
  {
    value: "minor",
    label: "부전공",
  },
] as const;
export const UNIVERSITIES_WITH_RESEARCH = UNIVERSITIES.map(
  (university) => ({
    ...university,
    hasResearch: hasUniversityResearch(university.name),
  })
);