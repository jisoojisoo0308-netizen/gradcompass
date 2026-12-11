import type { Course } from "../types";

const normalizeName = (name: string) =>
  name.trim().replace(/\s+/g, "").toLowerCase();

export function checkRequiredCourses(
  courses: Course[],
  requiredNames: string[]
) {
  const completedNames = new Set(
    courses
      .filter(
        (course) =>
          course.status === "completed" &&
          course.grade !== undefined &&
          course.grade !== null &&
          String(course.grade).trim() !== "" &&
          !["F", "NP", "N", "U"].includes(
            String(course.grade).toUpperCase()
          )
      )
      .map((course) => normalizeName(course.name))
  );

  const names = Array.from(
    new Map(
      requiredNames
        .filter((name) => name.trim())
        .map((name) => [normalizeName(name), name])
    ).values()
  );

  const completed = names.filter((name) =>
    completedNames.has(normalizeName(name))
  );

  const missing = names.filter(
    (name) => !completedNames.has(normalizeName(name))
  );

  return {
    total: names.length,
    completedCount: completed.length,
    missingCount: missing.length,
    completed,
    missing,
    satisfied: missing.length === 0,
    progress:
      names.length === 0
        ? 100
        : Math.round(
            (completed.length / names.length) * 100
          ),
  };
}