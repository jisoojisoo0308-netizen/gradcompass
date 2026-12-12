type ResearchData = Record<string, unknown>;

function extractNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const names = value.flatMap((item) => {
    if (typeof item === "string") {
      return [item.trim()];
    }

    if (!item || typeof item !== "object") {
      return [];
    }

    const data = item as ResearchData;

    if (
      data.mandatory === false ||
      data.status === "unverified" ||
      data.verification_status === "not_verified" ||
      data.verification_status === "unverified"
    ) {
      return [];
    }

    const name = data.course ?? data.name;

    return typeof name === "string"
      ? [name.trim()]
      : [];
  });

  return [...new Set(names.filter(Boolean))];
}

export function getResearchConditions(
  data: ResearchData
) {
  const academic =
    data.academic_requirements &&
    typeof data.academic_requirements === "object"
      ? (data.academic_requirements as ResearchData)
      : {};

  return {
    requiredCourses: extractNames(
      data.required_courses ?? academic.required_courses
    ),

    extraConditions: extractNames(
      data.non_credit_requirements
    ),
  };
}