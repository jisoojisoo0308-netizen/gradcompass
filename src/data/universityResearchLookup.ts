
import researchIndex from "./universityResearchIndex.json";

type ResearchRecord = Record<string, unknown>;

function isRecord(value: unknown): value is ResearchRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

export interface UniversityResearchEntry {
  round: number;
  sourceFile: string;
  university: string;
  data: ResearchRecord;
  format?: string;
  autoApply?: boolean;
}

const entries: UniversityResearchEntry[] = [];

for (const university of researchIndex.universities) {
  for (const record of university.records) {
    const raw: unknown =
      "data" in record ? record.data : null;

    entries.push({
      round: record.round,
      sourceFile: record.sourceFile,
      university: university.name,
      format: record.format,
      autoApply: false,
      data: isRecord(raw) ? raw : {},
    });
  }
}

export const UNIVERSITY_RESEARCH = entries;

function normalizeName(name: string): string {
  return name.replace(/\s/g, "").toLowerCase();
}

const researchMap = new Map<
  string,
  UniversityResearchEntry[]
>();

for (const entry of UNIVERSITY_RESEARCH) {
  const key = normalizeName(entry.university);
  const previous = researchMap.get(key) ?? [];

  researchMap.set(key, [...previous, entry]);
}

export function findUniversityResearch(
  university: string
): UniversityResearchEntry[] {
  return researchMap.get(normalizeName(university)) ?? [];
}

export function hasUniversityResearch(
  university: string
): boolean {
  return findUniversityResearch(university).length > 0;
}

export function hasStructuredResearch(
  university: string
): boolean {
  return findUniversityResearch(university).some(
    (entry) =>
      entry.format === "structured" &&
      Object.keys(entry.data).length > 0
  );
}

export const RESEARCH_UNIVERSITY_NAMES = Array.from(
  new Set(
    UNIVERSITY_RESEARCH.map(
      (entry) => entry.university
    )
  )
).sort((a, b) => a.localeCompare(b, "ko"));

export const RESEARCH_UNIVERSITY_COUNT =
  RESEARCH_UNIVERSITY_NAMES.length;

export const STRUCTURED_RESEARCH_UNIVERSITY_COUNT =
  RESEARCH_UNIVERSITY_NAMES.filter(
    hasStructuredResearch
  ).length;
