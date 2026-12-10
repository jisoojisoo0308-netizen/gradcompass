import type { UserProfile } from "../types";

export function getTransferCredits(
  profile?: UserProfile
): number {
  if (
    profile?.admissionType !== "transfer" ||
    !profile.includeRecognizedCredits
  ) {
    return 0;
  }

  const credits = profile.recognizedCredits ?? 0;

  return Number.isFinite(credits) && credits >= 0
    ? credits
    : 0;
}

export function calcRemainingCredits(
  required: number,
  earned: number,
  recognized: number
): number {
  return Math.max(
    0,
    required - earned - recognized
  );
}