
import type { Category, Term } from "../types";

export const CHAPEL_CATEGORY_ID = "chapel";

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "major-required", name: "전공필수", requiredCredits: 0 },
  { id: "major-elective", name: "전공선택", requiredCredits: 0 },
  { id: "general-required", name: "교양필수", requiredCredits: 0 },
  { id: "general", name: "교양선택", requiredCredits: 0 },
  { id: "free-elective", name: "일반선택", requiredCredits: 0 },
];

export const COURSE_CATEGORIES: Category[] = [
  ...DEFAULT_CATEGORIES,
  { id: CHAPEL_CATEGORY_ID, name: "채플", requiredCredits: 0 },
];

export const TERMS: Term[] = [
  "1학기",
  "2학기",
  "여름",
  "겨울",
];
