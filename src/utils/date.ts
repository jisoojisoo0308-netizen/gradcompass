// 한국 시간(KST) 기준 오늘 날짜를 "YYYY-MM-DD" 글자로 돌려줌
export function todayKST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// "YYYY-MM-DD" 형식이고 실제로 있는 날짜인지 확인 (예: 2026-02-30은 false)
export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

// 두 날짜 사이의 일수 (to - from). 예: diffDays("2026-12-03", "2026-12-10") = 7
export function diffDays(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / 86400000);
}

// 날짜가 오늘보다 뒤인지 (취득일 검증에 사용)
export function isAfterToday(value: string): boolean {
  return diffDays(todayKST(), value) > 0;
}

// D-day 문구 만들기: "D-7", "D-Day", "시험일 경과"
export function formatDDay(examDate: string): string {
  const diff = diffDays(todayKST(), examDate);
  if (diff > 0) return `D-${diff}`;
  if (diff === 0) return "D-Day";
  return "시험일 경과";
}