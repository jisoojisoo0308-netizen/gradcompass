export interface UniversityPolicyUpdate {
  id: string;
  university: string;
  admissionYears: number[];
  title: string;
  publishedAt: string;
  checkedAt: string;
  sourceUrl: string;
  previousRule: string;
  currentRule: string;
  notes: string[];
}

export const UNIVERSITY_POLICY_UPDATES:
  UniversityPolicyUpdate[] = [
  {
    id: "hannam-2026-general-education",
    university: "한남대학교",
    admissionYears: [2023, 2024, 2025, 2026],

    title: "균형교양 이수원칙 변경",

    publishedAt: "2026-11-26",
    checkedAt: "2026-12-10",

    sourceUrl:
      "https://hnu.kr/kor/guide/guide_02.html?isGongjiPostList=N&pPageNo=1&pPostNo=203512&pRowCount=30",

    previousRule:
      "균형교양 9개 영역 중 5개 이상 영역에서 한 과목 이상 선택하여 16학점 이상 필수 이수",

    currentRule:
      "균형교양 5개 이상 영역 및 16학점 이상 이수를 권장 사항으로 변경",

    notes: [
      "균형교양 이수기준 미충족을 사유로 졸업을 제한하지 않음",
      "기업가정신 교과목은 기존과 동일하게 필수 이수",
      "기타 졸업 요건은 기존과 동일하게 적용",
    ],
  },
];