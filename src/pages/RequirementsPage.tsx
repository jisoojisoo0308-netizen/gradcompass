import { GRADE_MAX } from "../data/grades";
import { useState } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import { DEFAULT_CATEGORIES } from "../data/categories";
import type { Requirement, Settings } from "../types";

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

const errorStyle = {
  color: "crimson",
  fontSize: 12,
  marginTop: 2,
};

const fieldStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: 4,
};

export default function RequirementsPage() {
  const requirement = useLocalStorage<Requirement | null>(
    STORAGE_KEYS.requirement,
    null
  );

  const settings = useLocalStorage<Settings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );

  const saved = requirement.value;

  const categories = DEFAULT_CATEGORIES.map((category) => ({
    ...category,
    requiredCredits:
      saved?.categories.find((c) => c.id === category.id)
        ?.requiredCredits ?? category.requiredCredits,
  }));

  const scale = GRADE_MAX[settings.value.gradeScale];

  const [totalCredits, setTotalCredits] = useState(
    saved ? String(saved.totalCredits) : ""
  );

  const [categoryCredits, setCategoryCredits] = useState<
    Record<string, string>
  >(
    Object.fromEntries(
      categories.map((c) => [c.id, String(c.requiredCredits)])
    )
  );

  const [minGpa, setMinGpa] = useState(
    saved?.minGpa !== undefined ? String(saved.minGpa) : ""
  );

  const [requiredCertCount, setRequiredCertCount] = useState(
    saved?.requiredCertCount !== undefined
      ? String(saved.requiredCertCount)
      : ""
  );

  const [requiredChapelSemesters, setRequiredChapelSemesters] =
    useState(
      saved?.requiredChapelSemesters !== undefined
        ? String(saved.requiredChapelSemesters)
        : ""
    );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const categoryTotal = categories.reduce((sum, c) => {
    const value = Number(categoryCredits[c.id]);
    return sum + (Number.isFinite(value) && value >= 0 ? value : 0);
  }, 0);

  const changeCategory = (id: string, value: string) => {
    setCategoryCredits((prev) => ({
      ...prev,
      [id]: value,
    }));
    setMessage("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    const found: Record<string, string> = {};
    const total = Number(totalCredits);

    // 총 졸업 학점 검증
    if (!totalCredits.trim()) {
      found.totalCredits = "총 졸업 필요 학점을 입력해 주세요.";
    } else if (!Number.isFinite(total) || total <= 0) {
      found.totalCredits = "0보다 큰 학점을 입력해 주세요.";
    } else if (!Number.isInteger(total * 2)) {
      found.totalCredits = "0.5 단위로 입력해 주세요.";
    }

    // 구분별 필요 학점 검증
    for (const c of categories) {
      const raw = categoryCredits[c.id] ?? "";
      const value = Number(raw);

      if (!raw.trim()) {
        found[c.id] = "필요 학점을 입력해 주세요.";
      } else if (!Number.isFinite(value) || value < 0) {
        found[c.id] = "0 이상의 학점을 입력해 주세요.";
      } else if (!Number.isInteger(value * 2)) {
        found[c.id] = "0.5 단위로 입력해 주세요.";
      }
    }

    // 최저 평균 평점 검증
    if (minGpa.trim()) {
      const value = Number(minGpa);

      if (!Number.isFinite(value) || value < 0 || value > scale) {
        found.minGpa = `0부터 ${scale} 사이의 평점을 입력해 주세요.`;
      }
    }

    // 필수 자격증 개수 검증
    if (requiredCertCount.trim()) {
      const value = Number(requiredCertCount);

      if (!Number.isInteger(value) || value < 0) {
        found.requiredCertCount =
          "0 이상의 정수를 입력해 주세요.";
      }
    }

    // 필수 채플 이수 학기 검증
    if (requiredChapelSemesters.trim()) {
      const value = Number(requiredChapelSemesters);

      if (!Number.isInteger(value) || value < 0) {
        found.requiredChapelSemesters =
          "0 이상의 정수를 입력해 주세요.";
      }
    }

    setErrors(found);

    if (Object.keys(found).length > 0) return;

    const next: Requirement = {
      ...saved,

      totalCredits: total,

      categories: categories.map((c) => ({
        ...c,
        requiredCredits: Number(categoryCredits[c.id]),
      })),

      minGpa: minGpa.trim() ? Number(minGpa) : undefined,

      requiredCertCount: requiredCertCount.trim()
        ? Number(requiredCertCount)
        : undefined,

      requiredChapelSemesters: requiredChapelSemesters.trim()
        ? Number(requiredChapelSemesters)
        : undefined,

      requiredCourseNames: saved?.requiredCourseNames ?? [],
      extraConditions: saved?.extraConditions ?? [],
    };

    const ok = requirement.update(next);

    if (ok) {
      setMessage("졸업 요건이 저장되었습니다.");
    } else {
      setMessage("저장하지 못했습니다. 다시 시도해 주세요.");
    }
  };

  return (
    <div>
      <h2>졸업 요건 설정</h2>

      <p>
        본인의 대학, 학과 및 입학 연도에 맞는 졸업 요건을
        입력해 주세요.
      </p>

      {!saved && (
        <p style={{ color: "#666" }}>
          아직 졸업 요건이 설정되지 않았습니다.
        </p>
      )}

      {requirement.error && (
        <p style={{ color: "crimson" }}>
          {requirement.error === "unavailable"
            ? "이 환경에서는 데이터가 저장되지 않습니다."
            : requirement.error === "corrupted"
            ? "데이터를 읽을 수 없습니다."
            : "저장 공간이 부족합니다."}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        style={{
          display: "grid",
          gap: 16,
          maxWidth: 480,
        }}
      >
        <h3>총 졸업 학점</h3>

        <div style={fieldStyle}>
          <label>총 졸업 필요 학점</label>

          <input
            type="text"
            inputMode="decimal"
            placeholder="예: 130"
            value={totalCredits}
            onChange={(e) => {
              setTotalCredits(e.target.value);
              setMessage("");
            }}
          />

          {errors.totalCredits && (
            <div style={errorStyle}>
              {errors.totalCredits}
            </div>
          )}
        </div>

        <h3>이수 구분별 필요 학점</h3>

        {categories.map((c) => (
          <div key={c.id} style={fieldStyle}>
            <label>{c.name}</label>

            <input
              type="text"
              inputMode="decimal"
              value={categoryCredits[c.id] ?? ""}
              onChange={(e) =>
                changeCategory(c.id, e.target.value)
              }
            />

            {errors[c.id] && (
              <div style={errorStyle}>
                {errors[c.id]}
              </div>
            )}
          </div>
        ))}

        <p>
          구분별 필요 학점 합계:{" "}
          <strong>{categoryTotal}학점</strong>
        </p>

        {Number(totalCredits) > 0 &&
          categoryTotal > Number(totalCredits) && (
            <p style={{ color: "#b45309" }}>
              구분별 필요 학점 합계가 총 졸업 학점을
              초과합니다. 입력한 요건을 확인해 주세요.
            </p>
          )}

        <h3>추가 졸업 요건</h3>

        <div style={fieldStyle}>
          <label>최저 평균 평점 (선택)</label>

          <input
            type="text"
            inputMode="decimal"
            placeholder={`0 ~ ${scale}`}
            value={minGpa}
            onChange={(e) => {
              setMinGpa(e.target.value);
              setMessage("");
            }}
          />

          {errors.minGpa && (
            <div style={errorStyle}>
              {errors.minGpa}
            </div>
          )}
        </div>

        <div style={fieldStyle}>
          <label>필수 자격증 개수 (선택)</label>

          <input
            type="text"
            inputMode="numeric"
            placeholder="예: 1"
            value={requiredCertCount}
            onChange={(e) => {
              setRequiredCertCount(e.target.value);
              setMessage("");
            }}
          />

          {errors.requiredCertCount && (
            <div style={errorStyle}>
              {errors.requiredCertCount}
            </div>
          )}
        </div>

        <div style={fieldStyle}>
          <label>필수 채플 이수 학기 수 (선택)</label>

          <input
            type="text"
            inputMode="numeric"
            placeholder="예: 4"
            value={requiredChapelSemesters}
            onChange={(e) => {
              setRequiredChapelSemesters(e.target.value);
              setMessage("");
            }}
          />

          {errors.requiredChapelSemesters && (
            <div style={errorStyle}>
              {errors.requiredChapelSemesters}
            </div>
          )}

          <small style={{ color: "#666" }}>
            채플 이수가 필요한 대학은 필수 이수 학기 수를
            입력해 주세요. 해당하지 않는 경우 0을 입력하거나
            비워 두세요.
          </small>
        </div>

        <button type="submit">
          졸업 요건 저장
        </button>

        {message && (
          <p
            role="status"
            style={{
              color: requirement.error
                ? "crimson"
                : "green",
            }}
          >
            {message}
          </p>
        )}

        <p style={{ fontSize: 13, color: "#666" }}>
          ※ 졸업 요건은 대학 및 학과별로 다를 수 있습니다.
          반드시 소속 대학의 공식 졸업 요건을 확인해 주세요.
        </p>
      </form>
    </div>
  );
}