export const PREMIUM_STORAGE_KEY =
  "gradcompass-demo-premium";

export function isPremiumUser(): boolean {
  try {
    return (
      localStorage.getItem(PREMIUM_STORAGE_KEY) === "true"
    );
  } catch {
    return false;
  }
}

export function activatePremium(): boolean {
  try {
    localStorage.setItem(PREMIUM_STORAGE_KEY, "true");
    return true;
  } catch {
    return false;
  }
}

export function deactivatePremium(): boolean {
  try {
    localStorage.removeItem(PREMIUM_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}