
import type { Course, CourseStatus } from "../types";
import { CHAPEL_CATEGORY_ID } from "../data/categories";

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
  Record<
    "name" | "credits" | "categoryId" | "year" | "term" | "grade",
    string
  >
>;

export function validateCourse(
  input: CourseInput,
  existing: Course[],
  editingId?: string
): { errors: CourseErrors; duplicateWarning?: string } {
  const errors: CourseErrors = {};
  const name = input.name.trim();
  const isChapel = input.categoryId === CHAPEL_CATEGORY_ID;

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
    } else if (isChapel && credits !== 0) {
      errors.credits = "채플은 0학점이어야 합니다";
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

  if (input.status === "completed") {
    if (input.grade === "") {
      errors.grade = "성적을 선택해 주세요";
    } else if (
      isChapel &&
      !["P", "NP"].includes(input.grade)
    ) {
      errors.grade = "채플 성적은 P 또는 NP만 가능합니다";
    }
  }

  let duplicateWarning: string | undefined;

  if (!errors.name && !errors.year && !errors.term) {
    const dup = existing.some(
      (c) =>
        c.id !== editingId &&
        c.year === year &&
        c.term === input.term &&
        (
          isChapel
            ? c.categoryId === CHAPEL_CATEGORY_ID
            : c.name.trim() === name
        )
    );

    if (dup) {
      duplicateWarning = isChapel
        ? "같은 학기에 채플이 이미 등록되어 있습니다. 그래도 저장할까요?"
        : "같은 학기에 같은 과목이 이미 있습니다. 그래도 추가할까요?";
    }
  }

  return { errors, duplicateWarning };
}
