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
  value.replace(/\s+/g, "").toLowerCase();

export function searchCatalogCourses(
  university: string,
  department: string,
  query: string
): CatalogCourse[] {
  if (
    normalize(university) !== "한남대학교" ||
    normalize(department) !== "경영정보학과"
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
