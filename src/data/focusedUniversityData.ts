import researchIndex from "./universityResearchIndex.json";
import { isSupportedUniversity } from "./supportedUniversities";

export const FOCUSED_UNIVERSITY_DATA =
  researchIndex.universities.filter(
    (university) =>
      isSupportedUniversity(university.name)
  );

export function getFocusedUniversityData(
  universityName: string
) {
  const normalize = (name: string) =>
    name.replace(/\s+/g, "").replace(/^국립/, "");

  return FOCUSED_UNIVERSITY_DATA.find(
    (university) =>
      normalize(university.name) ===
      normalize(universityName)
  );
}