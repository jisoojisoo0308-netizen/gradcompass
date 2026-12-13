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

const HEADER_ALIASES = {
  name: ["과목명", "교과목명", "교과목", "과목"],
  credits: ["학점", "신청학점", "수강학점"],
  category: ["이수구분", "이수영역", "교과구분", "과목구분", "이수구분명"],
  year: ["학년도", "년도", "연도"],
  term: ["학기", "수강학기"],
  grade: ["성적", "등급", "평가등급", "성적등급", "평가"],
};

function splitColumns(line: string): string[] {
  if (line.includes("\t")) {
    return line.split("\t").map((v) => v.trim());
  }

  const result: string[] = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      result.push(value.trim());
      value = "";
    } else {
      value += char;
    }
  }

  result.push(value.trim());
  return result;
}

function detectHeader(columns: string[]) {
  const find = (aliases: string[]) =>
    columns.findIndex((column) =>
      aliases.some(
        (alias) => normalize(alias) === normalize(column)
      )
    );

  const header = {
    name: find(HEADER_ALIASES.name),
    credits: find(HEADER_ALIASES.credits),
    category: find(HEADER_ALIASES.category),
    year: find(HEADER_ALIASES.year),
    term: find(HEADER_ALIASES.term),
    grade: find(HEADER_ALIASES.grade),
  };

  return header.name >= 0 &&
    header.credits >= 0 &&
    header.grade >= 0
    ? header
    : null;
}

function normalizeTerm(value: string): string {
  const term = normalize(value);

  if (["1", "1학기", "01"].includes(term)) {
    return "1학기";
  }

  if (["2", "2학기", "02"].includes(term)) {
    return "2학기";
  }

  if (term.includes("여름") || term.includes("하계")) {
    return "여름학기";
  }

  if (term.includes("겨울") || term.includes("동계")) {
    return "겨울학기";
  }

  return value.trim();
}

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

  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/);

  let header: ReturnType<typeof detectHeader> = null;

  lines.forEach((line, index) => {
    if (!line.trim()) return;

    const columns = splitColumns(line);
    const detected = detectHeader(columns);

    if (detected) {
      header = detected;
      return;
    }

    let name = "";
    let credits = "";
    let categoryName = "";
    let year = options.year ?? "";
    let term = options.term ?? "";
    let rawGrade = "";

    if (header) {
      name = columns[header.name] ?? "";
      credits = columns[header.credits] ?? "";
      categoryName = columns[header.category] ?? "";
      year = columns[header.year] || year;
      term = columns[header.term] || term;
      rawGrade = columns[header.grade] ?? "";
       } else if (
      columns.length === 6 &&
      /^\d{4}(학년도|년도|년)?$/.test(columns[0]) &&
      TERMS.some(
        (item) => item === normalizeTerm(columns[1])
      )
    ) {
      [
        year,
        term,
        name,
        categoryName,
        credits,
        rawGrade,
      ] = columns;
    } else if (columns.length === 6) {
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
        `${index + 1}행: 항목을 3개, 4개 또는 6개로 입력하거나 열 제목을 포함해 주세요.`
      );
      return;
    }

    year = year
      .replace(/학년도|년도|년/g, "")
      .trim();

    term = normalizeTerm(term);

    credits = credits
      .replace(/학점/g, "")
      .trim();

    const grade = rawGrade
      .trim()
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

    if (
      !category &&
      !categoryName &&
      options.defaultCategory
    ) {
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
        `${index + 1}행 (${name}): 학기를 확인해 주세요.`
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
        `${index + 1}행 (${name}): 성적을 확인해 주세요.`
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
        `${index + 1}행 (${name}): ${Object.values(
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