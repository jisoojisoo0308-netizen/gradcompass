import type {
  Course,
  Category,
  GradeScale,
  UserProfile,
} from "../types";
import { GRADE_OPTIONS } from "../data/grades";
import { TERMS } from "../data/categories";
import { searchCatalogCourses } from "../data/courseCatalog";
import { validateCourse } from "./validate";
import type { CourseInput } from "./validate";

interface BulkOptions {
  year?: string;
  term?: string;
  profile?: UserProfile;
  defaultCategory?: string;
}

const normalize = (value: string) =>
  value.trim().replace(/\s+/g, "").toLowerCase();

export function parseBulkCourses(
  text: string,
  categories: Category[],
  scale: GradeScale,
  existing: Course[],
  options: BulkOptions = {}
) {
  const courses: Course[] = [];
  const errors: string[] = [];
  const suggestions: string[] = [];

  const lines = text.trim().split(/\r?\n/);

  lines.forEach((line, index) => {
    if (!line.trim()) return;

    const columns = line
      .split(line.includes("\t") ? "\t" : ",")
      .map((value) => value.trim());

    if (
      ["과목명", "교과목명"].includes(columns[0])
    ) return;

    let name = "";
    let credits = "";
    let categoryName = "";
    let year = options.year ?? "";
    let term = options.term ?? "";
    let rawGrade = "";

    if (columns.length === 6) {
      [
        name,
        credits,
        categoryName,
        year,
        term,
        rawGrade,
      ] = columns;
    } else if (columns.length === 4) {
      [name, credits, categoryName, rawGrade] =
        columns;
    } else if (columns.length === 3) {
      [name, credits, rawGrade] = columns;
    } else {
      errors.push(
        `${index + 1}행: 항목을 3개, 4개 또는 6개로 입력해 주세요.`
      );
      return;
    }

    const grade = rawGrade
      .toUpperCase()
      .replace(/^([ABCD])0?$/, "$10");

    let category = categories.find(
      (item) =>
        normalize(item.name) === normalize(categoryName) ||
        item.id === categoryName
    );

    if (!category && !categoryName && options.profile) {
      const profile = options.profile;

      const matched = searchCatalogCourses(
        profile.university,
        profile.department,
        name,
        profile.admissionYear
      ).filter(
        (course) =>
          normalize(course.name) === normalize(name)
      );

      if (matched.length === 1) {
        category = categories.find(
          (item) =>
            item.id === matched[0].categoryId
        );

        if (category) {
          suggestions.push(
            `${name}: ${category.name} 추천`
          );
        }
      }
    }

    if (!category && !categoryName && options.defaultCategory) {
      category = categories.find(
        (item) => item.id === options.defaultCategory
      );
    }

    if (!category) {
      errors.push(
        `${index + 1}행 (${name}): 이수 구분을 입력하거나 확인해 주세요.`
      );
      return;
    }

    if (!TERMS.some((item) => item === term)) {
      errors.push(
        `${index + 1}행: 학기를 확인해 주세요.`
      );
      return;
    }

    const inProgress =
      grade === "수강중" || grade === "수강 중";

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
        `${index + 1}행 (${name}): 중복 과목입니다.`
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

  return { courses, errors, suggestions };
}