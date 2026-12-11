import { getResearchCreditSuggestions } from "./researchRequirements";
import { isSupportedUniversity } from "./supportedUniversities";

export function getFocusedCreditSuggestions(
  university: string
) {
  if (!isSupportedUniversity(university)) {
    return [];
  }

  return getResearchCreditSuggestions(university);
}