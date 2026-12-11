export const SUPPORTED_UNIVERSITIES = [
  "한남대학교",
  "충남대학교",
  "충북대학교",
  "국립한밭대학교",
  "국립공주대학교",
  "우송대학교",
  "목원대학교",
  "가천대학교",
  "가톨릭대학교",
  "경기대학교",
  "단국대학교",
  "아주대학교",
  "인하대학교",
  "건국대학교",
  "국민대학교",
  "숭실대학교",
  "세종대학교",
  "부산대학교",
  "경북대학교",
  "전남대학교",
] as const;

function normalize(name: string): string {
  return name
    .replace(/\s+/g, "")
    .replace(/^국립/, "")
    .trim();
}

export function isSupportedUniversity(
  name: string
): boolean {
  return SUPPORTED_UNIVERSITIES.some(
    (university) =>
      normalize(university) === normalize(name)
  );
}