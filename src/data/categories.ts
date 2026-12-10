
import type { Category, Term } from "../types";

export const CHAPEL_CATEGORY_ID = "chapel";

export const DEFAULT_CATEGORIES: Category[] = [
  {
  id: "major-foundation",
  name: "전공기초",
  requiredCredits: 0,
},
  { id: "major-required", name: "전공필수", requiredCredits: 0 },
  { id: "major-elective", name: "전공선택", requiredCredits: 0 },
  { id: "general-required", name: "교양필수", requiredCredits: 0 },
  { id: "general", name: "교양선택", requiredCredits: 0 },
  { id: "free-elective", name: "일반선택", requiredCredits: 0 },
];

export const DOUBLE_MAJOR_CATEGORIES: Category[] = [
  {
    id: "double-major-required",
    name: "복수전공필수",
    requiredCredits: 0,
  },
  {
    id: "double-major-elective",
    name: "복수전공선택",
    requiredCredits: 0,
  },
];

export const MINOR_CATEGORIES: Category[] = [
  {
    id: "minor-required",
    name: "부전공필수",
    requiredCredits: 0,
  },
  {
    id: "minor-elective",
    name: "부전공선택",
    requiredCredits: 0,
  },
];

export const COURSE_CATEGORIES: Category[] = [
  ...DEFAULT_CATEGORIES,
  { id: CHAPEL_CATEGORY_ID, name: "채플", requiredCredits: 0 },
];

export function getGraduationCategories(
  majorType?: string
): Category[] {
  if (majorType === "double") {
    return [
      ...DEFAULT_CATEGORIES,
      ...DOUBLE_MAJOR_CATEGORIES,
    ];
  }

  if (majorType === "minor") {
    return [
      ...DEFAULT_CATEGORIES,
      ...MINOR_CATEGORIES,
    ];
  }

  return [...DEFAULT_CATEGORIES];
}

export function getCourseCategories(
  majorType?: string
): Category[] {
  return [
    ...getGraduationCategories(majorType),
    {
      id: CHAPEL_CATEGORY_ID,
      name: "채플",
      requiredCredits: 0,
    },
  ];
}

export const TERMS: Term[] = [
  "1학기",
  "2학기",
  "여름",
  "겨울",
];
