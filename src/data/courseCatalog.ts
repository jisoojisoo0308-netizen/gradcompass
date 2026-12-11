import hannamMisCourses from "./hannamMisCourses.json";

export interface CatalogCourse {
  code: string;
  name: string;
  credits: number;
  categoryId: string;
  year: number;
  term: string;
}

const normalize = (value: string) =>
  value.trim().replace(/\s+/g, "").toLowerCase();

export function searchCatalogCourses(
  university: string,
  department: string,
  query: string,
  admissionYear?: number
): CatalogCourse[] {
  if (
    normalize(university) !==
      normalize(hannamMisCourses.university) ||
    normalize(department) !==
      normalize(hannamMisCourses.department)
  ) {
    return [];
  }

  if (
    admissionYear !== hannamMisCourses.curriculumYear
  ) {
    return [];
  }

  const keyword = normalize(query);

  if (!keyword) return [];

  return hannamMisCourses.courses
    .filter(
      (course) =>
        normalize(course.name).includes(keyword) ||
        course.code.includes(keyword)
    )
    .slice(0, 10);
}