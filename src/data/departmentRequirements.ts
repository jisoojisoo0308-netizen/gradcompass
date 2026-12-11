import type { UserProfile } from "../types";
import { UNIVERSITY_BASIC_REQUIREMENTS } from "./universityBasicRequirements";
import { HANNAM_MIS_2025 } from "./hannamVerifiedRequirements";
import { isSupportedUniversity } from "./supportedUniversities";

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, "");
}

export function getDepartmentRequirements(
  profile?: UserProfile
) {
  if (!profile) return [];

  if (!isSupportedUniversity(profile.university)) {
    return [];
  }

  const university = normalize(profile.university);
  const department = normalize(profile.department);

  return UNIVERSITY_BASIC_REQUIREMENTS.filter(
    (item) => {
      if (normalize(item.university) !== university) {
        return false;
      }

      if (
        item.admissionYears &&
        !item.admissionYears.includes(
          profile.admissionYear
        )
      ) {
        return false;
      }

      if (
        item.admissionType &&
        item.admissionType !== "all" &&
        item.admissionType !== profile.admissionType
      ) {
        return false;
      }

      if (
        item.excludedDepartments?.some(
          (name) => normalize(name) === department
        )
      ) {
        return false;
      }

      // 캠퍼스와 단과대학은 정확한 매칭 전까지 제외
      if (
  item.campus &&
  normalize(item.campus) !==
    normalize(profile.campus ?? "")
) {
  return false;
}

if (
  item.applicableFields?.length &&
  !item.applicableFields.some(
    (field) =>
      normalize(field) ===
      normalize(profile.college ?? "")
  )
) {
  return false;
}

      // 학과명이 정확히 일치하는 자료만 연결
      if (!item.applicableDepartments?.length) {
  return Boolean(item.applicableFields?.length);
}

      return item.applicableDepartments.some(
        (name) => normalize(name) === department
      );
    }
  );
}

export function getHannamMisReference(
  profile?: UserProfile
) {
  if (!profile) return null;

  if (
    normalize(profile.university) !==
      HANNAM_MIS_2025.university ||
    normalize(profile.department) !==
      HANNAM_MIS_2025.department ||
    profile.admissionYear !==
      HANNAM_MIS_2025.admissionYear ||
    profile.majorType !== "single" ||
    profile.admissionType === "transfer"
  ) {
    return null;
  }

  return HANNAM_MIS_2025;
}