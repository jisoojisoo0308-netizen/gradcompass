import type {
  Course,
  Category,
  GradeScale,
} from "../types";
import { GRADE_OPTIONS } from "../data/grades";
import { TERMS } from "../data/categories";
import { validateCourse } from "./validate";
import type { CourseInput } from "./validate";

export function parseBulkCourses(
  text: string,
  categories: Category[],
  scale: GradeScale,
  existing: Course[]
) {
  const courses: Course[] = [];
  const errors: string[] = [];

  const lines = text.trim().split(/\r?\n/);

  lines.forEach((line, index) => {
    if (!line.trim()) return;

    const columns = line
      .split(line.includes("\t") ? "\t" : ",")
      .map((value) => value.trim());

    if (columns[0] === "과목명") return;

    if (columns.length !== 6) {
      errors.push(
        `${index + 1}행: 항목 6개가 필요합니다.`
      );
      return;
    }

    const [
      name,
      credits,
      categoryName,
      year,
      term,
      rawGrade,
    ] = columns;

    const grade = rawGrade
      .toUpperCase()
      .replace(/^([ABCD])0?$/, "$10");

    const category = categories.find(
      (item) =>
        item.name === categoryName ||
        item.id === categoryName
    );

    if (!category) {
      errors.push(
        `${index + 1}행: 이수 구분을 확인해 주세요.`
      );
      return;
    }

    if (!TERMS.some((item) => item === term)) {
      errors.push(
        `${index + 1}행: 학기를 확인해 주세요.`
      );
      return;
    }

    const inProgress = grade === "수강중" ||
      grade === "수강 중";

    const allowedGrades =
      category.id === "chapel"
        ? ["P", "NP"]
        : GRADE_OPTIONS[scale];

    if (
      !inProgress &&
      !allowedGrades.some((item) => item === grade)
    ) {
      errors.push(
        `${index + 1}행: 성적을 확인해 주세요.`
      );
      return;
    }

    const input: CourseInput = {
      name,
      credits,
      categoryId: category.id,
      year,
      term: term as Course["term"],
      status: inProgress ? "inProgress" : "completed",
      grade: inProgress ? "" : grade,
      isRetake: false,
    };

    const validation = validateCourse(
      input,
      [...existing, ...courses]
    );

    if (Object.keys(validation.errors).length > 0) {
      errors.push(
        `${index + 1}행: ${Object.values(
          validation.errors
        ).join(", ")}`
      );
      return;
    }

    if (validation.duplicateWarning) {
      errors.push(
        `${index + 1}행: 중복 과목입니다.`
      );
      return;
    }

    courses.push({
      id: crypto.randomUUID(),
      name,
      credits: Number(credits),
      categoryId: category.id,
      year: Number(year),
      term: term as Course["term"],
      status: input.status,
      grade: inProgress
        ? undefined
        : (grade as Course["grade"]),
      isRetake: false,
    });
  });

  return { courses, errors };
}