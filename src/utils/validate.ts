import type { Course, CourseStatus } from "../types";

// 폼에 입력된 값 (입력칸은 전부 글자로 들어옴)
export interface CourseInput {
  name: string;
  credits: string;
  categoryId: string;
  year: string;
  term: string;
  status: CourseStatus;
  grade: string;
  isRetake: boolean;
}

export type CourseErrors = Partial<
  Record<"name" | "credits" | "categoryId" | "year" | "term" | "grade", string>
>;

// 입력값 검사 (FR-03)
// - errors: 하나라도 있으면 저장하지 않고 입력칸 아래에 문구를 보여 줌
// - duplicateWarning: 같은 과목명+학기가 이미 있을 때의 경고 (저장은 가능)
export function validateCourse(
  input: CourseInput,
  existing: Course[],
  editingId?: string
): { errors: CourseErrors; duplicateWarning?: string } {
  const errors: CourseErrors = {};
  const name = input.name.trim();

  if (name === "") {
    errors.name = "과목명을 입력해 주세요";
  } else if (name.length > 30) {
    errors.name = "과목명은 30자 이내로 입력해 주세요";
  }

  const creditsText = input.credits.trim();
  if (creditsText === "") {
    errors.credits = "학점을 입력해 주세요";
  } else {
    const credits = Number(creditsText);
    if (!Number.isFinite(credits) || credits < 0 || credits > 6) {
      errors.credits = "학점은 0~6 사이로 입력해 주세요";
    } else if ((credits * 2) % 1 !== 0) {
      errors.credits = "0.5 단위로 입력해 주세요";
    }
  }

  if (input.categoryId === "") {
    errors.categoryId = "이수 구분을 선택해 주세요";
  }

  const year = Number(input.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    errors.year = "연도를 4자리로 입력해 주세요";
  }

  if (input.term === "") {
    errors.term = "학기를 선택해 주세요";
  }

  if (input.status === "completed" && input.grade === "") {
    errors.grade = "성적을 선택해 주세요";
  }

  let duplicateWarning: string | undefined;
  if (!errors.name && !errors.year && !errors.term) {
    const dup = existing.some(
      (c) =>
        c.id !== editingId &&
        c.name.trim() === name &&
        c.year === year &&
        c.term === input.term
    );
    if (dup) {
      duplicateWarning = "같은 학기에 같은 과목이 이미 있습니다. 그래도 추가할까요?";
    }
  }

  return { errors, duplicateWarning };
}