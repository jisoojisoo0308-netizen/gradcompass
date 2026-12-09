import type { HolidayCache } from "../types";
import { STORAGE_KEYS } from "../data/storageKeys";
import { readItem, writeItem } from "./storage";
import { isValidDateString } from "./date";

const CACHE_DURATION = 30 * 24 * 60 * 60 * 1000;
const API_TIMEOUT = 5000;

interface ApiHoliday {
  date: string;
  localName: string;
  name: string;
}

export interface HolidayResult {
  items: HolidayCache["items"];
  source: "api" | "cache" | "stale" | "error";
  message?: string;
}

export async function fetchHolidays(
  year: number
): Promise<HolidayResult> {
  const key = STORAGE_KEYS.holidays(year);

  const cached = readItem<HolidayCache | null>(
    key,
    null
  ).value;

  const validCache =
    cached &&
    cached.year === year &&
    Array.isArray(cached.items);

  if (validCache) {
    const age =
      Date.now() -
      new Date(cached.fetchedAt).getTime();

    if (age >= 0 && age < CACHE_DURATION) {
      return {
        items: cached.items,
        source: "cache",
      };
    }
  }

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    API_TIMEOUT
  );

  try {
    const response = await fetch(
      `https://date.nager.at/api/v3/PublicHolidays/${year}/KR`,
      {
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      throw new Error("공휴일 API 요청 실패");
    }

    const data: ApiHoliday[] =
      await response.json();

    if (!Array.isArray(data)) {
      throw new Error("잘못된 API 응답");
    }

    const items = data
      .filter(
        (item) =>
          typeof item.date === "string" &&
          isValidDateString(item.date) &&
          item.date.startsWith(`${year}-`)
      )
      .map((item) => ({
        date: item.date,
        name: item.localName || item.name,
      }));

    const cache: HolidayCache = {
      year,
      items,
      fetchedAt: new Date().toISOString(),
    };

    const saved = writeItem(key, cache);

    return {
      items,
      source: "api",
      message: saved.ok
        ? undefined
        : "공휴일 캐시를 저장하지 못했습니다.",
    };
  } catch {
    if (validCache) {
      return {
        items: cached.items,
        source: "stale",
        message:
          "공휴일 API 연결에 실패하여 기존 데이터를 표시합니다.",
      };
    }

    return {
      items: [],
      source: "error",
      message:
        "공휴일 정보를 불러오지 못했습니다. 개인 일정은 정상적으로 사용할 수 있습니다.",
    };
  } finally {
    clearTimeout(timeout);
  }
}