import SmartRequirementPanel from "../components/SmartRequirementPanel";
import { HANNAM_MIS_2025 } from "../data/hannamVerifiedRequirements";
import { formatResearchDetails } from "../data/researchLabels";
import {
  getResearchCreditSuggestions,
  getResearchRequirementSections,
} from "../data/researchRequirements";
import { UNIVERSITY_REQUIREMENTS } from "../data/universityRequirements";
import { GRADE_MAX, GRADE_SCALE_LABELS } from "../data/grades";
import { useState } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import type { Requirement, Settings } from "../types";
import "./RequirementsPage.css";
import { getGraduationCategories } from "../data/categories";
const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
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
  const profile = settings.value.profile;

const matchedPreset = UNIVERSITY_REQUIREMENTS.find(
  (preset) =>
    preset.university === profile?.university &&
    preset.department === profile?.department &&
    preset.admissionYear === profile?.admissionYear &&
    preset.majorType === profile?.majorType
);
  const chapelEnabled =
  settings.value.features?.chapel !== false;

  const categories = getGraduationCategories(profile?.majorType).map((category) => ({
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

const [requiredCourses, setRequiredCourses] = useState(
  (saved?.requiredCourseNames ?? []).join("\n")
);

const [extraConditions, setExtraConditions] = useState(
  saved?.extraConditions ?? []
);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const categoryTotal = categories.reduce((sum, c) => {
    const value = Number(categoryCredits[c.id]);

    return sum + (
      Number.isFinite(value) && value >= 0 ? value : 0
    );
  }, 0);

  const total = Number(totalCredits);

  const validTotal =
    totalCredits.trim() !== "" &&
    Number.isFinite(total) &&
    total > 0;

  const difference = validTotal
    ? total - categoryTotal
    : 0;

  const allocationPercent = validTotal
    ? Math.min(100, Math.round(categoryTotal / total * 100))
    : 0;

  const categoryColors = [
    "#6366f1",
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#ec4899",
    "#8b5cf6",
  ];

const isDirty =
  JSON.stringify(extraConditions) !==
    JSON.stringify(saved?.extraConditions ?? []) ||
  requiredCourses !==
  (saved?.requiredCourseNames ?? []).join("\n") ||
    totalCredits !== (saved ? String(saved.totalCredits) : "") ||
    minGpa !== String(saved?.minGpa ?? "") ||
    requiredCertCount !== String(saved?.requiredCertCount ?? "") ||
    requiredChapelSemesters !==
      String(saved?.requiredChapelSemesters ?? "") ||
    categories.some(
      (c) => categoryCredits[c.id] !== String(c.requiredCredits)
    );

  const clearMessage = () => {
    setMessage("");
    setIsError(false);
  };

  const changeCategory = (id: string, value: string) => {
    setCategoryCredits((prev) => ({
      ...prev,
      [id]: value,
    }));

    clearMessage();
  };
const handleLoadPreset = () => {
  if (!matchedPreset) return;

  if (
    matchedPreset.sources.length === 0 ||
    !matchedPreset.sources.every(
      (source) => source.verification === "verified"
    )
  ) {
    window.alert(
      "공식 검증이 완료되지 않은 졸업 요건입니다."
    );
    return;
  }

  if (
    matchedPreset.gradeScale !== undefined &&
    matchedPreset.gradeScale !== settings.value.gradeScale
  ) {
    window.alert(
      "프로필의 성적 체계를 먼저 확인해 주세요."
    );
    return;
  }

  const preset = matchedPreset.requirement;

  if (
    !categories.every((category) =>
      preset.categories.some(
        (item) => item.id === category.id
      )
    ) ||
    preset.categories.some(
      (item) =>
        !categories.some(
          (category) => category.id === item.id
        )
    )
  ) {
    window.alert(
      "학점 분류 기준이 일치하지 않아 직접 설정이 필요합니다."
    );
    return;
  }

  if (
    !window.confirm(
      "공식 졸업 요건의 학점 및 추가 조건을 불러오시겠습니까?\n\n현재 입력값은 변경되지만 저장 버튼을 누르기 전까지 기존 저장 데이터는 유지됩니다."
    )
  ) {
    return;
  }

setTotalCredits(String(preset.totalCredits));

setExtraConditions((prev) => {
  const merged = [...prev];

  for (const condition of preset.extraConditions ?? []) {
    const exists = merged.some(
      (item) => item.name.trim() === condition.name.trim()
    );

    if (!exists) {
      merged.push({
        ...condition,
        done: false,
      });
    }
  }

  return merged;
});
setRequiredCourses((prev) =>
  Array.from(
    new Set([
      ...prev.split("\n").map((name) => name.trim()).filter(Boolean),
      ...(preset.requiredCourseNames ?? []),
    ])
  ).join("\n")
);
  setCategoryCredits(
    Object.fromEntries(
      categories.map((category) => [
        category.id,
        String(
          preset.categories.find(
            (item) => item.id === category.id
          )!.requiredCredits
        ),
      ])
    )
  );

  setMinGpa(
    String(preset.minGpa ?? saved?.minGpa ?? "")
  );

  setRequiredCertCount(
    String(
      preset.requiredCertCount ??
      saved?.requiredCertCount ??
      ""
    )
  );

  setRequiredChapelSemesters(
    String(
      preset.requiredChapelSemesters ??
      saved?.requiredChapelSemesters ??
      ""
    )
  );

  setErrors({});
  setIsError(false);

  setMessage(
    "학점 및 추가 조건을 불러왔습니다. 내용을 확인한 후 저장해 주세요."
  );
};
  const handleReset = () => {
    if (
      isDirty &&
      !window.confirm(
        "저장하지 않은 변경 사항을 취소하시겠습니까?"
      )
    ) {
      return;
    }

    setTotalCredits(saved ? String(saved.totalCredits) : "");

    setCategoryCredits(
      Object.fromEntries(
        categories.map((c) => [
          c.id,
          String(c.requiredCredits),
        ])
      )
    );

setMinGpa(String(saved?.minGpa ?? ""));
setExtraConditions(saved?.extraConditions ?? []);
    setRequiredCourses(
  (saved?.requiredCourseNames ?? []).join("\n")
);
    setRequiredCertCount(String(saved?.requiredCertCount ?? ""));
    setRequiredChapelSemesters(
      String(saved?.requiredChapelSemesters ?? "")
    );

    setErrors({});
    clearMessage();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    clearMessage();

    if (requirement.error || settings.error) {
      setIsError(true);
      setMessage(
        "저장된 데이터를 확인할 수 없습니다. 저장소 상태를 확인해 주세요."
      );
      return;
    }

const found: Record<string, string> = {};

if (extraConditions.some((item) => !item.name.trim())) {
  setIsError(true);
  setMessage("추가 졸업 요건의 이름을 입력해 주세요.");
  return;
}

    // 총 졸업 학점 검증
    if (!totalCredits.trim()) {
      found.totalCredits =
        "총 졸업 필요 학점을 입력해 주세요.";
    } else if (!Number.isFinite(total) || total <= 0) {
      found.totalCredits =
        "0보다 큰 학점을 입력해 주세요.";
    } else if (!Number.isInteger(total * 2)) {
      found.totalCredits =
        "0.5 단위로 입력해 주세요.";
    }

    // 구분별 필요 학점 검증
    for (const c of categories) {
      const raw = categoryCredits[c.id] ?? "";
      const value = Number(raw);

      if (!raw.trim()) {
        found[c.id] =
          "필요 학점을 입력해 주세요.";
      } else if (!Number.isFinite(value) || value < 0) {
        found[c.id] =
          "0 이상의 학점을 입력해 주세요.";
      } else if (!Number.isInteger(value * 2)) {
        found[c.id] =
          "0.5 단위로 입력해 주세요.";
      }
    }

    // 최저 평균 평점 검증
    if (minGpa.trim()) {
      const value = Number(minGpa);

      if (
        !Number.isFinite(value) ||
        value < 0 ||
        value > scale
      ) {
        found.minGpa =
          `0부터 ${scale} 사이의 평점을 입력해 주세요.`;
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
    if (chapelEnabled && requiredChapelSemesters.trim()) {
      const value = Number(requiredChapelSemesters);

      if (!Number.isInteger(value) || value < 0) {
        found.requiredChapelSemesters =
          "0 이상의 정수를 입력해 주세요.";
      }
    }

    setErrors(found);

    if (Object.keys(found).length > 0) {
      setIsError(true);
      setMessage("입력 항목을 다시 확인해 주세요.");
      return;
    }

    if (
      categoryTotal > total &&
      !window.confirm(
        "구분별 필요 학점 합계가 총 졸업 학점을 초과합니다.\n\n그래도 저장하시겠습니까?"
      )
    ) {
      return;
    }

    const next: Requirement = {
      ...saved,

      totalCredits: total,

      categories: categories.map((c) => ({
        ...c,
        requiredCredits: Number(categoryCredits[c.id]),
      })),

      minGpa: minGpa.trim()
        ? Number(minGpa)
        : undefined,

      requiredCertCount: requiredCertCount.trim()
        ? Number(requiredCertCount)
        : undefined,

      requiredChapelSemesters: requiredChapelSemesters.trim()
        ? Number(requiredChapelSemesters)
        : undefined,

      requiredCourseNames: Array.from(
  new Set(
    requiredCourses
    
      .split("\n")
      .map((name) => name.trim())
      .filter(Boolean)
  )
),

extraConditions: extraConditions,
    };

    const ok = requirement.update(next);

    setIsError(!ok);

    setMessage(
      ok
        ? "졸업 요건이 정상적으로 저장되었습니다."
        : "저장하지 못했습니다. 다시 시도해 주세요."
    );
  };

  return (
    <div className="gc-requirements">

      <header className="rp-header">
        <div>
          <span className="rp-eyebrow">
            GRADUATION PLANNING
          </span>

          <h2>졸업 요건 설정</h2>

          <p>
            나의 대학과 학과에 맞는 졸업 기준을 설정하세요.
          </p>
        </div>

        <span
          className={`rp-state ${
            isDirty
              ? "pending"
              : saved
              ? "saved"
              : "pending"
          }`}
        >
          {isDirty
            ? "저장되지 않은 변경 사항"
            : saved
            ? "✓ 설정 완료"
            : "설정 필요"}
        </span>
      </header>

      <div className="rp-info">
        <div className="rp-info-icon">ⓘ</div>

        <div>
          <strong>졸업 요건 설정 안내</strong>

          <p>
            대학, 학과 및 입학 연도에 따라 졸업 요건이
            다를 수 있습니다. 반드시 소속 대학의 공식
            졸업 기준을 확인한 후 입력해 주세요.
          </p>
        </div>
      </div>
<section
  className="rp-card"
  style={{ marginBottom: "20px" }}
>
  <div className="rp-section-heading">
    <div>
      <span className="rp-eyebrow">
        UNIVERSITY REQUIREMENTS
      </span>

      <h3>대학별 공식 졸업 요건</h3>

      <p>
        소속 대학과 입학 연도에 맞는
        졸업 기준을 확인합니다.
      </p>
    </div>
  </div>

  {profile ? (
    <>
      <div className="rp-detail-row">
        <span>대학교</span>
        <strong>{profile.university}</strong>
      </div>

      <div className="rp-detail-row">
        <span>학과</span>
        <strong>{profile.department}</strong>
      </div>

      <div className="rp-detail-row">
        <span>입학 연도</span>
        <strong>{profile.admissionYear}학년도</strong>
      </div>

      <div className="rp-detail-row">
        <span>공식 데이터</span>
        <strong
          style={{
            color: matchedPreset
              ? "#16a34a"
              : "#d97706",
          }}
        >
          {matchedPreset
            ? "일치하는 자료 있음"
            : "자료 수집 중"}
        </strong>
      </div>
{matchedPreset && (
  <div style={{ marginTop: "16px" }}>
    <div className="rp-detail-row">
      <span>총 졸업 필요 학점</span>
      <strong>
        {matchedPreset.requirement.totalCredits}학점
      </strong>
    </div>

    <div className="rp-detail-row">
      <span>자료 검증 상태</span>
      <strong>
        {matchedPreset.sources.length > 0 &&
        matchedPreset.sources.every(
          (source) =>
            source.verification === "verified"
        )
          ? "공식 자료 확인 완료"
          : "추가 확인 필요"}
      </strong>
    </div>

    <div style={{ marginTop: "12px" }}>
      {matchedPreset.sources.map((source, index) => (
        <div
          key={index}
          style={{ marginBottom: "12px" }}
        >
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {source.title} ↗
          </a>

          <p style={{ fontSize: "12px" }}>
            자료 수정일: {source.updatedAt ?? "미확인"}
          </p>

          <p style={{ fontSize: "12px" }}>
            마지막 확인일: {source.checkedAt ?? "미확인"}
          </p>
        </div>
      ))}
    </div>

    <button
      type="button"
      className="rp-primary"
      onClick={handleLoadPreset}
      disabled={
        matchedPreset.sources.length === 0 ||
        !matchedPreset.sources.every(
          (source) =>
            source.verification === "verified"
        )
      }
      style={{ marginTop: "12px" }}
    >
      공식 졸업 요건 불러오기
    </button>
  </div>
)}
      {!matchedPreset && (
        <div
          className="rp-alert warning"
          style={{ marginTop: "16px" }}
        >
          해당 대학·학과·입학 연도의 졸업 요건은
          아직 등록되지 않았습니다.
          기존 수동 설정 기능을 이용해 주세요.
        </div>
      )}
    </>
  ) : (
    <div className="rp-alert warning">
      프로필에서 대학과 학과 정보를 먼저 설정해 주세요.
    </div>
  )}
</section>
{profile?.university === "한남대학교" &&
  profile?.department === "경영정보학과" &&
  profile?.admissionYear === 2025 &&
  profile?.majorType === "single" && (
    <div
      style={{
        padding: "20px",
        marginTop: "16px",
        marginBottom: "16px",
        border: "1px solid #c7d2fe",
        borderRadius: "12px",
      }}
    >
      <h3>2025학년도 경영정보학과 졸업 기준</h3>

      <p>총 졸업학점: 126학점</p>
      <p>전공기초 필수: 6학점</p>
      <p>전공필수: 15학점</p>
      <p>공통교양: 13학점</p>
      <p>선택교양: 17학점</p>
      <p>전체 교양: 30학점</p>
      <p>채플 공통 기준: 4학기</p>
      <p>봉사활동: 신입생 40시간 / 편입생 20시간</p>

      <button
      disabled={true}
        type="button"
        onClick={() => {
          if (
            window.confirm(
              "2025학년도 경영정보학과 총 졸업학점 126학점을 불러올까요?"
            )
          ) {
            setTotalCredits("126");
          }
        }}
        style={{
          padding: "12px 18px",
          background: "#4f46e5",
          color: "white",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
        }}
      >
        졸업학점 불러오기
      </button>

      <p style={{ fontSize: "12px", marginTop: "12px" }}>
        일부 확인된 요건입니다. 나머지 졸업요건은
        입학 유형 및 학과 기준에 따라 확인해야 합니다.
      </p>

      <a
        href="https://www.hannam.ac.kr/data/edu_mis_2025.pdf"
        target="_blank"
        rel="noopener noreferrer"
      >
        공식 교육과정 편람 확인
      </a>
    </div>
)}{profile &&
  getResearchCreditSuggestions(profile.university).map(
    (item, index) => (
      <section
        key={index}
        style={{
          padding: "20px",
          margin: "16px 0",
          border: "1px solid #c7d2fe",
          borderRadius: "12px",
        }}
      >
        <h3>대학 졸업학점 조사 자료</h3>

        <h2>{item.credits}학점</h2>

        <p>적용 대상: {item.scope}</p>

        <p>
          학과, 학번, 전공 유형 및 예외 규정을
          반드시 확인해 주세요.
        </p>

        <details>
          <summary>세부 기준 및 예외 규정</summary>
          <pre
            style={{
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              fontSize: "12px",
            }}
          >
           {formatResearchDetails(item.details)}
          </pre>
        </details>

        {item.sources.map((source, i) => (
          <p key={i}>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {source.title}
            </a>
          </p>
        ))}

        <button
        disabled={!/^verified(?:_|$)/.test(item.status)}
          type="button"
          onClick={() => {
            if (
              window.confirm(
                "본인의 학과, 학번 및 예외 규정을 확인했으며 해당 졸업학점을 적용하시겠습니까?"
              )
            ) {
              setTotalCredits(String(item.credits));
            }
          }}
          style={{
            padding: "12px 18px",
            background: "#4f46e5",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
          }}
        >
         {/^verified(?:_|$)/.test(item.status)
  ? "확인 후 졸업학점 적용"
  : "참고 자료 · 직접 설정 필요"}
        </button>
      </section>
    )
  )}
      {requirement.error && (



        <div className="rp-alert error" role="alert">
          {requirement.error === "unavailable"
            ? "이 환경에서는 데이터가 저장되지 않습니다."
            : requirement.error === "corrupted"
            ? "데이터를 읽을 수 없습니다."
            : "저장 공간이 부족합니다."}
        </div>
      )}

      {settings.error && (
        <div className="rp-alert error" role="alert">
          성적 체계 설정을 불러오지 못했습니다.
        </div>
      )}

      <div className="rp-summary">

        <div className="rp-card rp-metric">
          <div className="rp-metric-label">
            <span className="rp-icon purple">◎</span>
            총 졸업 필요 학점
          </div>

          <div className="rp-number">
            {validTotal ? total : "-"}
            <small>학점</small>
          </div>

          <p>졸업을 위해 취득해야 하는 학점</p>
        </div>

        <div className="rp-card rp-metric">
          <div className="rp-metric-label">
            <span className="rp-icon blue">▤</span>
            구분별 필요 학점 합계
          </div>

          <div className="rp-number">
            {categoryTotal}
            <small>학점</small>
          </div>

          <p>이수 구분별 최소 필요 학점 합계</p>
        </div>

        <div className="rp-card rp-metric">
          <div className="rp-metric-label">
            <span className="rp-icon green">↗</span>
            적용 성적 체계
          </div>

          <div className="rp-number">
            {scale.toFixed(1)}
            <small>만점</small>
          </div>

          <p>
            {GRADE_SCALE_LABELS[settings.value.gradeScale]}
          </p>
        </div>

      </div>

      <form onSubmit={handleSubmit} noValidate>

        <div className="rp-main-grid">

          <div className="rp-left">

            <section className="rp-card">
              <div className="rp-section-heading">
                <span className="rp-step">01</span>

                <div>
                  <h3>총 졸업 학점</h3>
                  <p>졸업에 필요한 전체 학점을 설정합니다.</p>
                </div>
              </div>

              <div className="rp-field">
                <label htmlFor="total-credits">
                  총 졸업 필요 학점 <span>*</span>
                </label>

                <div className="rp-input-unit">
                  <input
                    id="total-credits"
                    type="text"
                    inputMode="decimal"
                    placeholder="예: 130"
                    value={totalCredits}
                    onChange={(e) => {
                      setTotalCredits(e.target.value);
                      clearMessage();
                    }}
                  />
                  <span>학점</span>
                </div>

                {errors.totalCredits && (
                  <small className="rp-field-error">
                    {errors.totalCredits}
                  </small>
                )}

                <small className="rp-hint">
                  대학에서 요구하는 총 졸업 학점을 입력하세요.
                </small>
              </div>
            </section>

            <section className="rp-card">

              <div className="rp-section-heading">
                <span className="rp-step">02</span>

                <div>
                  <h3>이수 구분별 필요 학점</h3>
                  <p>
                    전공 및 교양 등 구분별 최소 이수 학점을
                    설정합니다.
                  </p>
                </div>
              </div>

              <div className="rp-category-grid">
                {categories.map((c, index) => (
                  <div className="rp-field" key={c.id}>

                    <label htmlFor={`category-${c.id}`}>
                      <span
                        className="rp-category-dot"
                        style={{
                          background:
                            categoryColors[
                              index % categoryColors.length
                            ],
                        }}
                      />
                      {c.name}
                    </label>

                    <div className="rp-input-unit">
                      <input
                        id={`category-${c.id}`}
                        type="text"
                        inputMode="decimal"
                        value={categoryCredits[c.id] ?? ""}
                        onChange={(e) =>
                          changeCategory(c.id, e.target.value)
                        }
                      />

                      <span>학점</span>
                    </div>

                    {errors[c.id] && (
                      <small className="rp-field-error">
                        {errors[c.id]}
                      </small>
                    )}

                  </div>
                ))}
              </div>

              <div className="rp-total-line">
                <span>구분별 필요 학점 합계</span>
                <strong>{categoryTotal}학점</strong>
              </div>

              {validTotal && categoryTotal > total && (
                <div className="rp-alert warning">
                  구분별 필요 학점 합계가 총 졸업 학점을
                  초과합니다. 입력한 요건을 확인해 주세요.
                </div>
              )}

            </section>

            <section className="rp-card">

              <div className="rp-section-heading">
                <span className="rp-step">03</span>

                <div>
                  <h3>추가 졸업 요건</h3>
                  <p>
                    해당하는 조건만 입력해 주세요.
                  </p>
                </div>
              </div>
<div className="rp-field" style={{ marginBottom: "20px" }}>
  <label htmlFor="required-courses">
    필수 이수 과목
  </label>

  <textarea
    id="required-courses"
    rows={5}
    value={requiredCourses}
    placeholder={"기업가정신\n전공필수 과목명"}
    onChange={(e) => {
      setRequiredCourses(e.target.value);
      clearMessage();
    }}
    style={{
      width: "100%",
      padding: "12px",
      border: "1px solid #d1d5db",
      borderRadius: "10px",
      resize: "vertical",
      fontFamily: "inherit",
    }}
  />

  <small className="rp-hint">
    필수 과목을 한 줄에 하나씩 입력해 주세요.
  </small>
</div>
            <div className="rp-field" style={{ marginBottom: "20px" }}>
  <label>기타 필수 졸업 요건</label>

  {extraConditions.map((condition) => (
    <div
      key={condition.id}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        marginBottom: "10px",
      }}
    >
      <input
        type="checkbox"
        checked={condition.done}
        onChange={(e) => {
          setExtraConditions((prev) =>
            prev.map((item) =>
              item.id === condition.id
                ? { ...item, done: e.target.checked }
                : item
            )
          );
          clearMessage();
        }}
      />

      <input
        type="text"
        value={condition.name}
        placeholder="예: 봉사활동 40시간"
        onChange={(e) => {
          setExtraConditions((prev) =>
            prev.map((item) =>
              item.id === condition.id
                ? { ...item, name: e.target.value }
                : item
            )
          );
          clearMessage();
        }}
        style={{ flex: 1, minWidth: 0 }}
      />

      <button
        type="button"
        className="rp-secondary"
        onClick={() => {
          setExtraConditions((prev) =>
            prev.filter((item) => item.id !== condition.id)
          );
          clearMessage();
        }}
      >
        삭제
      </button>
    </div>
  ))}

  <button
    type="button"
    className="rp-secondary"
    onClick={() => {
      setExtraConditions((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          name: "",
          done: false,
        },
      ]);
      clearMessage();
    }}
  >
    + 졸업 요건 추가
  </button>

  <small className="rp-hint">
    봉사활동, 졸업논문, 외국어 인증 등
    추가 요건을 등록하고 충족 여부를 관리하세요.
  </small>
</div>
{profile && (
  <section
    style={{
      padding: "20px",
      margin: "16px 0",
      border: "1px solid #c7d2fe",
      borderRadius: "12px",
    }}
  >
    <h3>대학별 세부 졸업요건</h3>

    <p>
      {profile.university} · {profile.department} ·{" "}
      {profile.admissionYear}학번
    </p>

    <p style={{ fontSize: "13px", color: "#64748b" }}>
      대학 공식 자료를 바탕으로 수집한 참고 정보입니다.
      본인의 학과 및 학번별 적용 기준을 확인해 주세요.
    </p>

    {getResearchRequirementSections(
      profile.university
    ).length === 0 && (
      <p>현재 제공 가능한 구조화된 세부 자료가 없습니다.</p>
    )}

    {getResearchRequirementSections(
      profile.university
    ).map((item, index) => (
      <details
        key={index}
        style={{
          padding: "14px",
          margin: "10px 0",
          border: "1px solid #e2e8f0",
          borderRadius: "8px",
        }}
      >
        <summary
          style={{
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {item.title}
        </summary>

        <pre
          style={{
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            fontSize: "13px",
            lineHeight: 1.8,
          }}
        >
       {formatResearchDetails(item.details)}
        </pre>

        <p><strong>관련 출처</strong></p>

        {item.sources.map((source, i) => (
          <p key={i}>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {source.title}
            </a>
          </p>
        ))}
      </details>
    ))}
  </section>
)}
{profile?.university === HANNAM_MIS_2025.university &&
  profile?.department === HANNAM_MIS_2025.department &&
  profile?.admissionYear === HANNAM_MIS_2025.admissionYear &&
  profile?.majorType === "single" && (
    <section
      style={{
        padding: 24,
        margin: "20px 0",
        border: "1px solid #c7d2fe",
        borderRadius: 12,
      }}
    >
      <h3>한남대학교 경영정보학과</h3>
      <p>2025학번 · 단일전공 · 조사 자료</p>

      <p>
        총 졸업학점: {HANNAM_MIS_2025.totalCredits}학점
      </p>
      <p>
        전공기초필수: {HANNAM_MIS_2025.majorFoundationCredits}학점
      </p>
      <p>
        전공필수: {HANNAM_MIS_2025.majorRequiredCredits}학점
      </p>
      <p>
        교양 합계: {HANNAM_MIS_2025.generalMinimumTotalCredits}학점
      </p>

      <p style={{ color: "#64748b", fontSize: 13 }}>
        공식 원문 재확인이 필요한 참고 자료입니다.
        확인되지 않은 요건은 자동 적용하지 않습니다.
      </p>
    </section>
)}
<SmartRequirementPanel
  profile={profile}
  onApply={(values) => {
    if (values.totalCredits !== undefined) {
      setTotalCredits(String(values.totalCredits));
    }

    setCategoryCredits((prev) => {
      const next = { ...prev };

      categories.forEach((category) => {
        if (values[category.id] !== undefined) {
          next[category.id] = String(
            values[category.id]
          );
        }
      });

      return next;
    });

    setErrors({});
  }}
/>
<div className="rp-extra-grid"></div>  <div className="rp-extra-grid">

                <div className="rp-extra-field">

                  <span className="rp-icon purple">↗</span>

                  <div className="rp-field">
                    <label htmlFor="min-gpa">
                      최저 평균 평점
                      <small>선택</small>
                    </label>

                    <div className="rp-input-unit">
                      <input
                        id="min-gpa"
                        type="text"
                        inputMode="decimal"
                        placeholder={`0 ~ ${scale}`}
                        value={minGpa}
                        onChange={(e) => {
                          setMinGpa(e.target.value);
                          clearMessage();
                        }}
                      />
                      <span>점</span>
                    </div>

                    {errors.minGpa && (
                      <small className="rp-field-error">
                        {errors.minGpa}
                      </small>
                    )}

                    <small className="rp-hint">
                      졸업에 필요한 최소 평균 평점
                    </small>
                  </div>
                </div>

                <div className="rp-extra-field">

                  <span className="rp-icon orange">◇</span>

                  <div className="rp-field">
                    <label htmlFor="cert-count">
                      필수 자격증 개수
                      <small>선택</small>
                    </label>

                    <div className="rp-input-unit">
                      <input
                        id="cert-count"
                        type="text"
                        inputMode="numeric"
                        placeholder="예: 2"
                        value={requiredCertCount}
                        onChange={(e) => {
                          setRequiredCertCount(e.target.value);
                          clearMessage();
                        }}
                      />
                      <span>개</span>
                    </div>

                    {errors.requiredCertCount && (
                      <small className="rp-field-error">
                        {errors.requiredCertCount}
                      </small>
                    )}

                    <small className="rp-hint">
                      졸업 전 취득해야 하는 자격증 개수
                    </small>
                  </div>
                </div>

               <div
  className="rp-extra-field"
  style={{
    display: chapelEnabled ? undefined : "none",
  }}
>

                  <span className="rp-icon green">✓</span>

                  <div className="rp-field">
                    <label htmlFor="chapel-count">
                      필수 채플 이수 학기 수
                      <small>선택</small>
                    </label>

                    <div className="rp-input-unit">
                      <input
                        id="chapel-count"
                        type="text"
                        inputMode="numeric"
                        placeholder="예: 4"
                        value={requiredChapelSemesters}
                        onChange={(e) => {
                          setRequiredChapelSemesters(
                            e.target.value
                          );
                          clearMessage();
                        }}
                      />
                      <span>학기</span>
                    </div>

                    {errors.requiredChapelSemesters && (
                      <small className="rp-field-error">
                        {errors.requiredChapelSemesters}
                      </small>
                    )}

                    <small className="rp-hint">
                      해당하지 않는 경우 0을 입력하거나
                      비워 두세요.
                    </small>
                  </div>
                </div>

              </div>

            </section>

          </div>

          <aside className="rp-right">

            <section className="rp-card rp-preview">

              <div className="rp-section-heading">
                <div>
                  <span className="rp-eyebrow">
                    LIVE PREVIEW
                  </span>

                  <h3>졸업 요건 미리보기</h3>

                  <p>입력한 설정이 실시간으로 반영됩니다.</p>
                </div>
              </div>

              <div className="rp-ring-container">

                <div
                  className="rp-ring"
                  style={{
                    background: `conic-gradient(
                      #6366f1 0% ${allocationPercent}%,
                      #eef2f7 ${allocationPercent}% 100%
                    )`,
                  }}
                >
                  <div className="rp-ring-inner">
                    <strong>{allocationPercent}%</strong>
                    <span>학점 배분 비율</span>
                  </div>
                </div>

                <p>
                  {categoryTotal} / {validTotal ? total : 0}학점
                </p>

              </div>

              <div className="rp-allocation">

                {categories.map((c, index) => {
                  const raw = Number(categoryCredits[c.id]);

                  const value =
                    Number.isFinite(raw) && raw >= 0
                      ? raw
                      : 0;

                  const percent = validTotal
                    ? Math.min(100, value / total * 100)
                    : 0;

                  const color =
                    categoryColors[
                      index % categoryColors.length
                    ];

                  return (
                    <div className="rp-allocation-item" key={c.id}>

                      <div className="rp-between">
                        <span>
                          <i style={{ background: color }} />
                          {c.name}
                        </span>

                        <strong>{value}학점</strong>
                      </div>

                      <div className="rp-track">
                        <div
                          style={{
                            width: `${percent}%`,
                            background: color,
                          }}
                        />
                      </div>

                    </div>
                  );
                })}

              </div>

              <div className="rp-difference">

                <span>
                  {!validTotal
                    ? "총 졸업 학점 설정 필요"
                    : difference < 0
                    ? "총 졸업 학점 초과"
                    : "구분별 최소 학점 합계와의 차이"}
                </span>

                <strong
                  style={{
                    color:
                      difference < 0
                        ? "#dc2626"
                        : "#4f46e5",
                  }}
                >
                  {validTotal
                    ? `${Math.abs(difference)}학점`
                    : "-"}
                </strong>

              </div>

              <p className="rp-preview-note">
                ※ 학점 배분 비율은 졸업 달성률이 아니라
                설정한 필요 학점의 구성 비율입니다.
              </p>

            </section>

            <section className="rp-card">

              <div className="rp-section-heading">
                <div>
                  <h3>추가 요건 요약</h3>
                  <p>졸업 판정에 적용할 추가 조건입니다.</p>
                </div>
              </div>

              <div className="rp-detail-row">
                <span>최저 평균 평점</span>
                <strong>
                  {minGpa.trim()
                    ? `${minGpa} / ${scale}`
                    : "미설정"}
                </strong>
              </div>

              <div className="rp-detail-row">
                <span>필수 자격증</span>
                <strong>
                  {requiredCertCount.trim()
                    ? `${requiredCertCount}개`
                    : "미설정"}
                </strong>
              </div>

             <div
  className="rp-detail-row"
  style={{
    display: chapelEnabled ? undefined : "none",
  }}
>
  <span>필수 채플</span>
                <strong>
                  {requiredChapelSemesters.trim()
                    ? `${requiredChapelSemesters}학기`
                    : "미설정"}
                </strong>
              </div>

            </section>

          </aside>

        </div>

        {message && (
          <div
            className={`rp-alert ${
              isError ? "error" : "success"
            }`}
            role="status"
          >
            {message}
          </div>
        )}

        <div className="rp-save-bar">

          <div>
            <strong>졸업 요건 설정 저장</strong>

            <p>
              저장한 기준은 대시보드와 졸업 현황에
              자동으로 반영됩니다.
            </p>
          </div>

          <div className="rp-save-actions">

            <button
              type="button"
              className="rp-secondary"
              onClick={handleReset}
            >
              변경 취소
            </button>

            <button
              type="submit"
              className="rp-primary"
            >
              ✓ 졸업 요건 저장
            </button>

          </div>

        </div>

      </form>

    </div>
  );
}