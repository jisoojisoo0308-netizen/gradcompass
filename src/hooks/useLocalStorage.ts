import { useState } from "react";
import { readItem, writeItem, removeItem } from "../utils/storage";
import type { StorageError } from "../utils/storage";

// 화면에서 쓰는 저장 훅
// - value: 현재 값
// - update(새 값): 저장에 성공하면 화면 값도 바뀌고 true, 실패하면 화면 값을 그대로 두고 false
// - reset(): 저장된 값을 지우고 처음 값으로 되돌림
// - error: 저장소 문제가 있을 때 이유 (unavailable / corrupted / quota)
export function useLocalStorage<T>(key: string, initialValue: T) {
  const [init] = useState(() => readItem<T>(key, initialValue));
  const [value, setValue] = useState<T>(init.value);
  const [error, setError] = useState<StorageError | undefined>(init.error);

  const update = (next: T): boolean => {
    const result = writeItem(key, next);
    if (result.ok) {
      setValue(next);
      setError(undefined);
      return true;
    }
    setError(result.error);
    return false;
  };

  const reset = () => {
    removeItem(key);
    setValue(initialValue);
    setError(undefined);
  };

  return { value, update, reset, error };
}