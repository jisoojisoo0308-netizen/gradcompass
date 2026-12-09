import { STORAGE_KEYS } from "../data/storageKeys";

const BACKUP_KEYS = [
  STORAGE_KEYS.courses,
  STORAGE_KEYS.requirement,
  STORAGE_KEYS.goal,
  STORAGE_KEYS.certs,
  STORAGE_KEYS.certification,
  STORAGE_KEYS.schedules,
  STORAGE_KEYS.settings,
] as const;

type BackupKey = (typeof BACKUP_KEYS)[number];

interface BackupData {
  app: "GradCompass";
  version: 1;
  exportedAt: string;
  data: Record<BackupKey, unknown>;
}

function isObject(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isNumber(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0
  );
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isObjectArray(
  value: unknown
): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.every(isObject);
}

function optionalNumber(value: unknown): boolean {
  return value === undefined || isNumber(value);
}

function optionalString(value: unknown): boolean {
  return value === undefined || isString(value);
}

function validateData(
  key: BackupKey,
  value: unknown
): boolean {
  if (value === null) return true;

  switch (key) {
    case STORAGE_KEYS.courses:
      return (
        isObjectArray(value) &&
        value.every(
          (item) =>
            isString(item.id) &&
            isString(item.name) &&
            isNumber(item.credits) &&
            isString(item.categoryId) &&
            isNumber(item.year) &&
            ["1학기", "2학기", "여름", "겨울"].includes(
              String(item.term)
            ) &&
            ["completed", "inProgress"].includes(
              String(item.status)
            ) &&
            typeof item.isRetake === "boolean" &&
            (
              item.grade === undefined ||
              [
                "A+", "A0", "A-",
                "B+", "B0", "B-",
                "C+", "C0", "C-",
                "D+", "D0", "D-",
                "F", "P", "NP",
              ].includes(String(item.grade))
            )
        )
      );

    case STORAGE_KEYS.requirement:
      return (
        isObject(value) &&
        isNumber(value.totalCredits) &&
        optionalNumber(value.minGpa) &&
        optionalNumber(value.requiredCertCount) &&
        optionalNumber(value.requiredChapelSemesters) &&
        isObjectArray(value.categories) &&
        value.categories.every(
          (item) =>
            isString(item.id) &&
            isString(item.name) &&
            isNumber(item.requiredCredits)
        ) &&
        Array.isArray(value.requiredCourseNames) &&
        value.requiredCourseNames.every(isString) &&
        isObjectArray(value.extraConditions) &&
        value.extraConditions.every(
          (item) =>
            isString(item.id) &&
            isString(item.name) &&
            typeof item.done === "boolean"
        )
      );

    case STORAGE_KEYS.goal:
      return (
        isObject(value) &&
        optionalNumber(value.targetGpa) &&
        optionalNumber(value.remainingCreditsOverride)
      );

    case STORAGE_KEYS.certs:
      return (
        isObjectArray(value) &&
        value.every(
          (item) =>
            isString(item.id) &&
            isString(item.name) &&
            ["acquired", "preparing"].includes(
              String(item.status)
            ) &&
            optionalString(item.acquiredDate) &&
            optionalString(item.examDate)
        )
      );

    case STORAGE_KEYS.schedules:
      return (
        isObjectArray(value) &&
        value.every(
          (item) =>
            isString(item.id) &&
            isString(item.title) &&
            isString(item.date) &&
            ["assignment", "exam", "other"].includes(
              String(item.type)
            ) &&
            typeof item.done === "boolean" &&
            optionalString(item.endDate) &&
            optionalString(item.startTime) &&
            optionalString(item.endTime) &&
            optionalString(item.subject) &&
            optionalString(item.location) &&
            optionalString(item.memo) &&
            (
              item.allDay === undefined ||
              typeof item.allDay === "boolean"
            )
        )
      );

    case STORAGE_KEYS.settings:
      return (
        isObject(value) &&
        value.schemaVersion === 1 &&
        (
          value.gradeScale === 4.5 ||
          value.gradeScale === 4.3 ||
          value.gradeScale === "hannam"
        ) &&
        typeof value.onboardingDone === "boolean" &&
        optionalString(value.lastBackupAt)
      );

    case STORAGE_KEYS.certification:
      return (
        isObject(value) &&
        isObject(value.requirement) &&
        typeof value.requirement.enabled === "boolean" &&
        ["hannam-mis", "custom"].includes(
          String(value.requirement.preset)
        ) &&
        isNumber(value.requirement.mandatoryPoints) &&
        isNumber(value.requirement.optionalPoints) &&
        isObjectArray(value.activities) &&
        value.activities.every(
          (item) =>
            isString(item.id) &&
            isString(item.name) &&
            [
              "misDay",
              "counseling",
              "language",
              "certificate",
              "competition",
              "studentCouncil",
              "club",
              "education",
              "employment",
              "custom",
            ].includes(String(item.type)) &&
            ["mandatory", "optional"].includes(
              String(item.area)
            ) &&
            isNumber(item.points) &&
            optionalString(item.date) &&
            optionalString(item.memo) &&
            optionalNumber(item.year) &&
            optionalString(item.semester) &&
            optionalString(item.languageExam) &&
            optionalString(item.languageScore)
        )
      );

    default:
      return false;
  }
}

// 백업 파일 생성
export function createBackup(): BackupData {
  const data = {} as Record<BackupKey, unknown>;

  for (const key of BACKUP_KEYS) {
    const raw = localStorage.getItem(key);

    data[key] = raw === null
      ? null
      : JSON.parse(raw);

    if (!validateData(key, data[key])) {
      throw new Error(
        `저장된 데이터 형식이 올바르지 않습니다: ${key}`
      );
    }
  }

  return {
    app: "GradCompass",
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

// JSON 파일 다운로드
export function downloadBackup(): string {
  const backup = createBackup();

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);

  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const link = document.createElement("a");

  link.href = url;
  link.download = `GradCompass-backup-${date}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return backup.exportedAt;
}

// 백업 파일 검증
export function parseBackup(text: string): BackupData {
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(
      "올바른 JSON 파일이 아닙니다."
    );
  }

  if (
    !isObject(parsed) ||
    parsed.app !== "GradCompass" ||
    parsed.version !== 1 ||
    !isString(parsed.exportedAt) ||
    Number.isNaN(Date.parse(parsed.exportedAt)) ||
    !isObject(parsed.data)
  ) {
    throw new Error(
      "지원하지 않는 졸업나침반 백업 파일입니다."
    );
  }

  for (const key of BACKUP_KEYS) {
    if (
      !Object.prototype.hasOwnProperty.call(
        parsed.data,
        key
      ) ||
      !validateData(key, parsed.data[key])
    ) {
      throw new Error(
        `백업 데이터가 누락되었거나 손상되었습니다: ${key}`
      );
    }
  }

  return parsed as unknown as BackupData;
}

// 변경 실패 시 기존 데이터 복구 시도
function applyChanges(
  changes: Map<string, string | null>
): void {
  const previous = new Map<string, string | null>();

  for (const key of changes.keys()) {
    previous.set(key, localStorage.getItem(key));
  }

  try {
    for (const [key, value] of changes) {
      if (value === null) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, value);
      }
    }
  } catch {
    let rollbackFailed = false;

    for (const [key, value] of previous) {
      try {
        if (value === null) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, value);
        }
      } catch {
        rollbackFailed = true;
      }
    }

    throw new Error(
      rollbackFailed
        ? "데이터 변경 및 기존 데이터 복구에 실패했습니다. 백업 파일을 확인해 주세요."
        : "데이터 변경에 실패하여 기존 데이터를 복구했습니다."
    );
  }
}

// 백업 데이터 복원
export function restoreBackup(
  backup: BackupData
): void {
  const verified = parseBackup(
    JSON.stringify(backup)
  );

  const changes = new Map<string, string | null>();

  for (const key of BACKUP_KEYS) {
    const value = verified.data[key];

    changes.set(
      key,
      value === null ? null : JSON.stringify(value)
    );
  }

  applyChanges(changes);
}

// 졸업나침반 데이터만 초기화
export function resetAllData(): void {
  const changes = new Map<string, string | null>();

  for (const key of BACKUP_KEYS) {
    changes.set(key, null);
  }

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);

    if (key && /^gc_holidays_\d{4}$/.test(key)) {
      changes.set(key, null);
    }
  }

  applyChanges(changes);
}