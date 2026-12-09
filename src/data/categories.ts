import type { Category, Term } from "../types";

// 이수 구분 기본 4개 (FR-06). 필요 학점은 졸업 요건 설정에서 입력함
export const DEFAULT_CATEGORIES: Category[] = [
  { id: "major-required", name: "전공필수", requiredCredits: 0 },
  { id: "major-elective", name: "전공선택", requiredCredits: 0 },
  { id: "general", name: "교양", requiredCredits: 0 },
  { id: "free-elective", name: "일반선택", requiredCredits: 0 },
];

// 학기 선택 목록
export const TERMS: Term[] = ["1학기", "2학기", "여름", "겨울"];