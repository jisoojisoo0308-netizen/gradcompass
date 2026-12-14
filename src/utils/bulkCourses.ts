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

export interface BulkDraft {
  line: number;
  name: string;
  credits: string;
  categoryName: string;
  year: string;
  term: string;
  grade: string;
}

interface BulkOptions {
  overrides?: Record<number, Partial<BulkDraft>>;
  year?: string;
  term?: string;
  profile?: UserProfile;
  defaultCategory?: string;
}

const normalize = (value: string) =>
  value.trim().replace(/\s+/g, "").toLowerCase();

const HEADER_ALIASES = {
  name: [
    "과목명", "교과목명", "교과목", "과목",
    "수강과목", "강좌명", "교과목한글명",
    "한글교과목명", "교과목명(한글)"
  ],
  credits: [
    "학점", "신청학점", "수강학점",
    "교과목학점", "학점수", "이수학점"
  ],
  category: [
    "이수구분", "이수영역", "교과구분",
    "과목구분", "이수구분명", "이수분류",
    "교과목구분", "영역구분"
  ],
  year: [
    "학년도", "년도", "연도", "수강년도",
    "수강연도", "이수년도", "이수학년도"
  ],
  term: [
    "학기", "수강학기", "이수학기"
  ],
  grade: [
    "성적", "등급", "평가등급",
    "성적등급", "평가", "취득등급",
    "취득성적", "최종성적", "평가결과"
  ]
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
        (alias) =>
          normalize(alias) ===
          normalize(column).replace(/[:：]$/, "")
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

  if (
    ["1", "1학기", "01", "제1학기", "첫학기", "전기"]
      .includes(term)
  ) {
    return "1학기";
  }

  if (
    ["2", "2학기", "02", "제2학기", "두번째학기", "후기"]
      .includes(term)
  ) {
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
  const drafts: BulkDraft[] = [];

  const lines = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .split("\n");

  let header: ReturnType<typeof detectHeader> = null;

  lines.forEach((line, index) => {
    if (!line.trim()) return;

    const columns = splitColumns(line);
    const firstColumn = normalize(columns[0] ?? "");

    if (
      [
        "합계",
        "총계",
        "소계",
        "평균",
        "평점평균",
        "총취득학점",
        "총신청학점",
        "총이수학점",
        "누계",
        "더입력하기",
        "초기화",
        "더입력하기초기화",
      ].includes(firstColumn)
    ) {
      return;
    }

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
      [
        name,
        credits,
        categoryName,
        rawGrade,
      ] = columns;
    } else if (columns.length === 3) {
      [name, credits, rawGrade] = columns;
    } else {
      errors.push(
        `${index + 1}행: 항목을 3개, 4개 또는 6개로 입력하거나 열 제목을 포함해 주세요.`
      );
      return;
    }

    const override = options.overrides?.[index + 1];

    if (override) {
      name = override.name ?? name;
      credits = override.credits ?? credits;
      categoryName = override.categoryName ?? categoryName;
      year = override.year ?? year;
      term = override.term ?? term;
      rawGrade = override.grade ?? rawGrade;
    }

    year = year
      .replace(/학년도|년도|년/g, "")
      .trim();

    term = normalizeTerm(term);

    credits = credits
      .replace(/학점/g, "")
      .replace(/\s+/g, "")
      .replace(/．/g, ".")
      .trim();

    const grade = rawGrade
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "")
      .replace(/＋/g, "+")
      .replace(/－|−|–/g, "-")
      .replace(/^([ABCD])O$/, "$10")
      .replace(/^([ABCD])$/, "$10")
      .replace(/^PASS$/, "P")
      .replace(/^NONPASS$/, "NP")
      .replace(/^N\/P$/, "NP");

    drafts.push({
      line: index + 1,
      name,
      credits,
      categoryName,
      year,
      term,
      grade,
    });

    let category = categories.find(
      (item) =>
        normalize(item.name) === normalize(categoryName) ||
        item.id === categoryName
    );

    // 기존 교육과정에서 이수 구분 자동 추천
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

      const matchedCategoryIds = [
        ...new Set(
          matched.map((course) => course.categoryId)
        ),
      ];

      if (matchedCategoryIds.length === 1) {
        category = categories.find(
          (item) => item.id === matchedCategoryIds[0]
        );

        if (category) {
          suggestions.push(
            `${name}: ${category.name} 추천`
          );
        }
      }
    }

    // 자동 추천되지 않은 과목에 공통 이수 구분 적용
    if (
      !category &&
      !categoryName &&
      options.defaultCategory
    ) {
      category = categories.find(
        (item) => item.id === options.defaultCategory
      );
    }

    // 추천된 이수 구분을 화면에도 반영
    if (category) {
      const currentDraft = drafts[drafts.length - 1];

      if (currentDraft) {
        currentDraft.categoryName = category.name;
      }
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

    const inProgress = [
      "수강중",
      "이수중",
      "진행중",
      "INPROGRESS",
    ].includes(grade);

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
      suggestions.push(
        `${name}: 이미 등록된 과목으로 제외했습니다.`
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

  return { courses, errors, suggestions, drafts };
}