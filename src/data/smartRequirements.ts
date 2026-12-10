import type { UserProfile } from "../types";

export interface SmartRequirementItem {
  key: string;
  label: string;
  value: number | null;
  status: "verified" | "partial" | "unknown";
  note?: string;
}

export function getSmartRequirements(
  profile?: UserProfile
): SmartRequirementItem[] {
  if (!profile) return [];

  if (
    profile.university.trim() !== "한남대학교" ||
    profile.department.trim() !== "경영정보학과" ||
    profile.admissionYear !== 2025 ||
    profile.admissionType === "transfer" ||
    profile.majorType !== "single"
  ) {
    return [];
  }

  return [
    {
      key: "totalCredits",
      label: "총 졸업학점",
      value: 126,
      status: "partial",
      note: "2025학년도 교육과정 조사 자료",
    },
    {
      key: "major-foundation",
      label: "전공기초",
      value: 6,
      status: "partial",
    },
    {
      key: "major-required",
      label: "전공필수",
      value: 15,
      status: "partial",
      note: "편성학점과 최소 이수학점 확인 필요",
    },
    {
      key: "major-elective",
      label: "전공선택",
      value: null,
      status: "unknown",
    },
    {
      key: "general-required",
      label: "교양필수",
      value: 13,
      status: "partial",
    },
    {
      key: "general",
      label: "교양선택",
      value: 17,
      status: "partial",
    },
    {
      key: "minGpa",
      label: "최저 평균 평점",
      value: null,
      status: "unknown",
    },
    {
      key: "requiredChapelSemesters",
      label: "채플 이수 학기",
      value: null,
      status: "unknown",
    },
  ];
}