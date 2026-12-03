export type StorageError = "unavailable" | "corrupted" | "quota";

// 이 브라우저에서 localStorage를 쓸 수 있는지 확인
export function isStorageAvailable(): boolean {
  try {
    const testKey = "__gc_test__";
    localStorage.setItem(testKey, "1");
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

// 저장된 값 읽기 (없거나 문제가 있으면 fallback 값을 돌려줌)
export function readItem<T>(
  key: string,
  fallback: T
): { value: T; error?: StorageError } {
  if (!isStorageAvailable()) {
    return { value: fallback, error: "unavailable" };
  }
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return { value: fallback };
    return { value: JSON.parse(raw) as T };
  } catch {
    return { value: fallback, error: "corrupted" };
  }
}

// 값 저장하기 (실패하면 이유를 돌려줌)
export function writeItem(
  key: string,
  value: unknown
): { ok: true } | { ok: false; error: StorageError } {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (e) {
    if (
      e instanceof DOMException &&
      (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED")
    ) {
      return { ok: false, error: "quota" };
    }
    return { ok: false, error: "unavailable" };
  }
}

// 저장된 값 지우기
export function removeItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // 지우기에 실패해도 앱은 계속 동작
  }
}