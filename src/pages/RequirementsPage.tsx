import { getResearchConditions } from "../utils/researchConditions";
import {
  formatResearchValue,
  formatResearchStatus,
} from "../utils/researchDisplay";
import { getSmartRequirements, type SmartRequirementItem } from "../data/smartRequirements";
import { findUniversityResearch } from "../data/universityResearchLookup";
import { UNIVERSITY_REQUIREMENTS } from "../data/universityRequirements";
import {
  getDepartmentRequirements,
  getHannamMisReference,
} from "../data/departmentRequirements";
import { GRADE_MAX, GRADE_SCALE_LABELS } from "../data/grades";
import { useState } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import { DEFAULT_CATEGORIES } from "../data/categories";
import type { Requirement, Settings } from "../types";
import "./RequirementsPage.css";

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

export default function RequirementsPage() {
  const [activeTab, setActiveTab] = useState<
  "credits" | "extra" | "research"
>("credits");
  const requirement = useLocalStorage<Requirement | null>(
    STORAGE_KEYS.requirement,
    null
  );

  const settings = useLocalStorage<Settings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );

  const saved = requirement.value;
  const [requiredCourseNames, setRequiredCourseNames] =
  useState<string[]>(saved?.requiredCourseNames ?? []);

const [newRequiredCourse, setNewRequiredCourse] =
  useState("");
  const [extraConditions, setExtraConditions] = useState<
  NonNullable<Requirement["extraConditions"]>
>(saved?.extraConditions ?? []);

const [newExtraCondition, setNewExtraCondition] =
  useState("");
  const profile = settings.value.profile;
  const researchEntries = profile ? findUniversityResearch(profile.university) : [];


const matchedPreset = UNIVERSITY_REQUIREMENTS.find(
  (preset) =>
    profile?.admissionType !== "transfer" &&
    preset.university === profile?.university &&
    preset.department === profile?.department &&
    preset.admissionYear === profile?.admissionYear &&
    preset.majorType === profile?.majorType
);
  const chapelEnabled =
  settings.value.features?.chapel !== false;

  const categories = DEFAULT_CATEGORIES.map((category) => ({
    ...category,
    requiredCredits:
      saved?.categories.find((c) => c.id === category.id)
        ?.requiredCredits ?? category.requiredCredits,
  }));

  const scale = GRADE_MAX[settings.value.gradeScale];
 const smartItems = getSmartRequirements(profile);
const departmentReferences =
  getDepartmentRequirements(profile);

const hannamReference =
  getHannamMisReference(profile);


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
  totalCredits !== (saved ? String(saved.totalCredits) : "") ||
  minGpa !== String(saved?.minGpa ?? "") ||
  requiredCertCount !== String(saved?.requiredCertCount ?? "") ||
  requiredChapelSemesters !==
    String(saved?.requiredChapelSemesters ?? "") ||
  JSON.stringify(requiredCourseNames) !==
  JSON.stringify(saved?.requiredCourseNames ?? []) ||
JSON.stringify(extraConditions) !==
  JSON.stringify(saved?.extraConditions ?? []) ||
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
  const canApplySmart = (item: SmartRequirementItem) => {
    const value = item.value;
    if (value === null || !Number.isFinite(value) || value < 0 || item.status === "unknown") return false;
    if (item.key === "totalCredits") return value > 0 && Number.isInteger(value * 2);
    if (item.key === "minGpa") return value <= scale;
    if (item.key === "requiredChapelSemesters") return chapelEnabled && Number.isInteger(value);
    if (item.key === "requiredCertCount") return Number.isInteger(value);
    return categories.some((c) => c.id === item.key && c.name.replace(/\s/g, "") === item.label.replace(/\s/g, "")) && Number.isInteger(value * 2);
  };

  const applySmart = (item: SmartRequirementItem) => {
    if (!canApplySmart(item) || item.value === null) return;
    const value = String(item.value);
    if (!window.confirm(`${item.label}: ${value}\n${item.note ?? "본인의 공식 졸업 기준과 일치하는지 확인해 주세요."}\n현재 입력값을 변경하시겠습니까? 저장 전에는 기존 저장 데이터가 유지됩니다.`)) return;
    switch (item.key) {
      case "totalCredits": setTotalCredits(value); break;
      case "minGpa": setMinGpa(value); break;
      case "requiredChapelSemesters": setRequiredChapelSemesters(value); break;
      case "requiredCertCount": setRequiredCertCount(value); break;
      default: setCategoryCredits((prev) => ({ ...prev, [item.key]: value }));
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next[item.key];
      return next;
    });
    setIsError(false);
    setMessage("추천값을 입력했습니다. 공식 기준을 확인한 후 저장해 주세요.");
  };
const applyAllSmart = () => {
  const applicable = smartItems
  .filter((item) => item.status !== "unknown")
  .filter(canApplySmart)
  .filter((item) => {
    let currentValue = "";

    switch (item.key) {
      case "totalCredits":
        currentValue = totalCredits;
        break;

      case "minGpa":
        currentValue = minGpa;
        break;

      case "requiredCertCount":
        currentValue = requiredCertCount;
        break;

      case "requiredChapelSemesters":
        currentValue = requiredChapelSemesters;
        break;

      default:
        currentValue = categoryCredits[item.key] ?? "";
    }

    return (
  currentValue.trim() === "" ||
  (!saved && currentValue.trim() === "0")
);
  });

  if (applicable.length === 0) {
    window.alert("적용 가능한 추천 요건이 없습니다.");
    return;
  }

  const summary = applicable
    .map((item) => `${item.label}: ${item.value}`)
    .join("\n");

  if (!window.confirm(
    `다음 추천 요건을 적용하시겠습니까?\n\n${summary}\n\n공식 졸업 기준과 일치하는지 확인해 주세요.`
  )) return;

  for (const item of applicable) {
    const value = String(item.value);

    switch (item.key) {
      case "totalCredits":
        setTotalCredits(value);
        break;

      case "minGpa":
        setMinGpa(value);
        break;

      case "requiredCertCount":
        setRequiredCertCount(value);
        break;

      case "requiredChapelSemesters":
        setRequiredChapelSemesters(value);
        break;

      default:
        setCategoryCredits((prev) => ({
          ...prev,
          [item.key]: value,
        }));
    }
  }

  setErrors({});
  setIsError(false);
  setMessage(
    `${applicable.length}개의 추천 요건을 입력했습니다. 확인 후 저장해 주세요.`
  );
  setActiveTab("credits");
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
     "공식 졸업요건을 불러오시겠습니까?\n\n학점, 필수 과목, 기타 졸업 조건이 반영됩니다.\n기존에 등록한 필수 과목과 기타 조건은 유지됩니다.\n저장 버튼을 누르기 전까지 기존 저장 데이터는 변경되지 않습니다.\n\n현재 입력값은 변경되지만 저장 버튼을 누르기 전까지 기존 저장 데이터는 유지됩니다."
    )
  ) {
    return;
  }

  setTotalCredits(String(preset.totalCredits));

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

  // 검증된 필수 과목 추가
setRequiredCourseNames((prev) => {
  const merged = new Map<string, string>();

  for (const name of [
    ...prev,
    ...(preset.requiredCourseNames ?? []),
  ]) {
    const key = name.trim().replace(/\s+/g, "");

    if (key && !merged.has(key)) {
      merged.set(key, name.trim());
    }
  }

  return Array.from(merged.values());
});

// 검증된 기타 졸업 조건 추가
setExtraConditions((prev) => {
  const merged = [...prev];

  for (const condition of preset.extraConditions ?? []) {
    const key = condition.name.trim().replace(/\s+/g, "");

    if (
      key &&
      !merged.some(
        (item) =>
          item.name.trim().replace(/\s+/g, "") === key
      )
    ) {
      merged.push({
        ...condition,
        id: crypto.randomUUID(),
        done: false,
      });
    }
  }

  return merged;
});

setErrors({});
setIsError(false);

setMessage(
  "검증된 학점, 필수 과목 및 기타 졸업 조건을 불러왔습니다. 내용을 확인한 후 저장해 주세요."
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
    setRequiredCertCount(String(saved?.requiredCertCount ?? ""));
    setRequiredChapelSemesters(
      String(saved?.requiredChapelSemesters ?? "")
    );

    setRequiredCourseNames(
  saved?.requiredCourseNames ?? []
);

setNewRequiredCourse("");
setExtraConditions(saved?.extraConditions ?? []);
setNewExtraCondition("");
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

    requiredCourseNames: requiredCourseNames,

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
    <div className={`gc-requirements rp-tab-${activeTab}`}>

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
<div className="rp-tabs">
  <button
    type="button"
    className={activeTab === "credits" ? "active" : ""}
    onClick={() => setActiveTab("credits")}
  >
    학점 설정
  </button>

  <button
    type="button"
    className={activeTab === "extra" ? "active" : ""}
    onClick={() => setActiveTab("extra")}
  >
    추가 요건
  </button>

  <button
    type="button"
    className={activeTab === "research" ? "active" : ""}
    onClick={() => setActiveTab("research")}
  >
    대학 자료
  </button>
</div>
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
  hidden={activeTab !== "research"}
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
            : researchEntries.length > 0 ? "대학 조사 자료 있음" : "자료 수집 중"}
        </strong>
      </div>
{smartItems.length > 0 && (
  <section style={{ marginTop: "20px", marginBottom: "20px" }}>
    <h3>맞춤 졸업요건 추천</h3>
    <p
  style={{
    fontSize: "13px",
    color: "#64748b",
    lineHeight: 1.7,
    margin: "8px 0",
  }}
>
  추천 요건을 한 번에 입력할 수 있습니다.
부분 확인된 자료는 본인의 공식 졸업 기준과
일치하는지 확인해 주세요.
미확인 항목과 기존 입력값은 변경하지 않습니다.
</p>
    <button
  type="button"
  className="rp-primary"
  onClick={applyAllSmart}
  disabled={
  !smartItems.some(
    (item) =>
      item.status !== "unknown" &&
      canApplySmart(item)
  )
}
  style={{ margin: "12px 0" }}
>
  적용 가능한 추천값 일괄 입력
</button>
    <p>학과·학번별 적용 여부를 확인한 뒤 필요한 항목만 적용하세요. 미확인 항목은 직접 입력해야 합니다.</p>
    {smartItems.map((item) => {
  const currentValue =
    item.key === "totalCredits"
      ? totalCredits
      : item.key === "minGpa"
      ? minGpa
      : item.key === "requiredChapelSemesters"
      ? requiredChapelSemesters
      : item.key === "requiredCertCount"
      ? requiredCertCount
      : categoryCredits[item.key];

  const hasValue =
    currentValue !== undefined &&
    currentValue !== null &&
    String(currentValue).trim() !== "" &&
    Number(currentValue) > 0;

  const isMatching =
    hasValue &&
    item.value !== null &&
    Number(currentValue) === item.value;

  return (
    <div
      key={item.key}
      style={{
        padding: "14px 0",
        borderBottom: "1px solid #e5e7eb",
      }}
    >
      <div
        className="rp-detail-row"
        style={{
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <span>{item.label}</span>

        <strong
          style={{
            color: isMatching
              ? "#16a34a"
              : hasValue
              ? "#2563eb"
              : "#d97706",
          }}
        >
          {isMatching
            ? "추천값과 일치"
            : hasValue
            ? "입력 완료"
            : item.value === null
            ? "확인 필요"
            : "입력 필요"}
        </strong>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "10px",
          marginTop: "8px",
          fontSize: "13px",
        }}
      >
        <span>
          현재 입력값: {hasValue ? currentValue : "미입력"}
        </span>

        <span>
          추천 기준: {item.value === null ? "미확인" : item.value}
        </span>

        <span>
          {item.status === "verified"
            ? "검증됨"
            : item.status === "partial"
            ? "부분 검증"
            : "미검증"}
        </span>

        {canApplySmart(item) && !isMatching && (
          <button
            type="button"
            className="rp-secondary"
            onClick={() => applySmart(item)}
          >
            {hasValue ? "추천값으로 변경" : "적용"}
          </button>
        )}
      </div>

      {item.note && (
        <small className="rp-hint">
          {item.note}
        </small>
      )}

      {item.value !== null && !canApplySmart(item) && (
        <small className="rp-hint">
          현재 입력 항목과 분류 또는 설정이 일치하지 않아
          직접 확인이 필요합니다.
        </small>
      )}
    </div>
  );
})}
  </section>
)}
{researchEntries.length > 0 && (
  <div style={{ marginTop: "16px" }}>
    <p>아래 자료는 대학별 조사 결과입니다. 학과·입학 연도에 대한 적용 여부는 별도로 확인해야 합니다. 자동 저장되지 않습니다.</p>
    {researchEntries.map((entry, index) => {
      const data = entry.data;
      const researchConditions = getResearchConditions(data);
      const verification = data.verification;
      const status = data.verification_status ?? (verification && typeof verification === "object" && "status" in verification ? verification.status : undefined);
      const sources = Array.isArray(data.sources) ? data.sources : [];
      const fields = [
        ["적용 범위", data.scope ?? data.cohort_scope],
        ["조사 대상 학번", data.verified_cohorts ?? data.priority_cohorts],
        ["학점 및 학사 요건", data.academic_requirements ?? data.graduation_credits],
        ["전공", data.major], ["교양", data.general_education],
        ["최저 평점", data.minimum_gpa], ["최소 학기", data.minimum_semesters],
        ["필수 과목", data.required_courses], ["비학점 요건", data.non_credit_requirements],
        ["졸업인증제", data.certification_rules ?? data.certification_activities],
        ["미확인 항목", data.unverified ?? verification],
      ];
      return (
        <details key={`${entry.round}-${index}`} style={{ marginBottom: "12px" }}>
          <summary style={{ cursor: "pointer" }}>{entry.round}차 조사 · {entry.format === "report" ? "보고서 참조" : "세부 자료 보기"}</summary>
          <p>검증 상태(조사 원문): {formatResearchStatus(status)}</p>
          <p>조사 보고서: {entry.sourceFile}</p>
          {fields.map(([label, value], i) => value === undefined ? null : (
            <div key={i} style={{ marginTop: "10px" }}>
              <strong>{String(label)}</strong>
             <div className="rp-research-value">
  {formatResearchValue(value)}
</div>
            </div>
          ))}
          {(researchConditions.requiredCourses.length > 0 ||
  researchConditions.extraConditions.length > 0) && (
  <div className="rp-research-value">
    <strong>졸업요건 간편 등록</strong>

    <p>
      본인의 학과와 입학 연도에 적용되는 항목인지
      확인한 후 등록해 주세요.
    </p>

    {researchConditions.requiredCourses.map((name) => (
      <div key={`course-${name}`}>
        <label>
          <input
            type="checkbox"
            checked={requiredCourseNames.includes(name)}
            onChange={(e) =>
              setRequiredCourseNames((prev) =>
                e.target.checked
                  ? [...new Set([...prev, name])]
                  : prev.filter((item) => item !== name)
              )
            }
          />
          {name}
        </label>
      </div>
    ))}

    {researchConditions.extraConditions.map((name) => (
      <div key={`condition-${name}`}>
        <label>
          <input
            type="checkbox"
            checked={extraConditions.some(
              (item) => item.name === name
            )}
            onChange={(e) =>
              setExtraConditions((prev) =>
                e.target.checked
                  ? prev.some((item) => item.name === name)
                    ? prev
                    : [
                        ...prev,
                        {
                          id: crypto.randomUUID(),
                          name,
                          done: false,
                        },
                      ]
                  : prev.filter((item) => item.name !== name)
              )
            }
          />
          {name}
        </label>
      </div>
    ))}

    <button
      type="button"
      className="btn btn-secondary"
      onClick={() => {
        if (
          !window.confirm(
            "모든 항목이 본인의 공식 졸업요건에 해당합니까?"
          )
        ) return;

        setRequiredCourseNames((prev) => [
          ...new Set([
            ...prev,
            ...researchConditions.requiredCourses,
          ]),
        ]);

        setExtraConditions((prev) => [
          ...prev,
          ...researchConditions.extraConditions
            .filter(
              (name) =>
                !prev.some((item) => item.name === name)
            )
            .map((name) => ({
              id: crypto.randomUUID(),
              name,
              done: false,
            })),
        ]);

        setActiveTab("extra");
      }}
    >
      전체 요건 등록
    </button>
  </div>
)}
          <strong>출처</strong>
          {sources.map((source: unknown, i: number) => {
            if (!source || typeof source !== "object" || !("url" in source) || typeof source.url !== "string" || !/^https?:\/\//i.test(source.url)) return null;
            return <p key={i}><a href={source.url} target="_blank" rel="noopener noreferrer">{"title" in source && typeof source.title === "string" ? source.title : source.url}</a></p>;
          })}
        </details>
      );
    })}
  </div>
)}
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
          해당 대학·학과·입학 연도의 완전 검증된 졸업 요건 세트는 아직 등록되지 않았습니다. 추천 자료를 확인하거나 수동 설정 기능을 이용해 주세요.
        </div>
      )}
    </>
  ) : (
    <div className="rp-alert warning">
      프로필에서 대학과 학과 정보를 먼저 설정해 주세요.
    </div>
  )}
</section>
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
<section className="rp-card" hidden={activeTab !== "extra"}>
  <h3>필수 이수 과목</h3>

  <p>
    소속 학과에서 반드시 이수해야 하는 과목을 등록하세요.
  </p>

  <div
  className="rp-field"
  style={{
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginTop: "16px",
    marginBottom: "16px",
  }}
>
    <input
      type="text"
      placeholder="필수 과목명 입력"
      value={newRequiredCourse}
      onChange={(e) =>
        setNewRequiredCourse(e.target.value)
      }
    />

    <button
    className="rp-primary"
      type="button"
      onClick={() => {
        const name = newRequiredCourse.trim();

        if (!name) return;

        if (requiredCourseNames.includes(name)) {
          window.alert("이미 등록된 과목입니다.");
          return;
        }

        setRequiredCourseNames((prev) => [
          ...prev,
          name,
        ]);

        setNewRequiredCourse("");
      }}
    >
      추가
    </button>
  </div>

  {requiredCourseNames.length === 0 && (
    <p>등록된 필수 과목이 없습니다.</p>
  )}

  {requiredCourseNames.map((name) => (
    <div
      key={name}
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px 0",
        borderBottom: "1px solid #e5e7eb",
      }}
    >
      <strong>{name}</strong>

     <button
  type="button"
  className="rp-secondary"
  onClick={() =>
    setRequiredCourseNames((prev) =>
      prev.filter((item) => item !== name)
    )
  }
>
  삭제
</button>
    </div>
  ))}
</section>
<section
  className="rp-card"
  hidden={activeTab !== "extra"}
  style={{
    padding: "24px",
    marginBottom: "20px",
  }}
>
  <div className="rp-section-heading">
    <div>
      <span className="rp-eyebrow">
        ADDITIONAL REQUIREMENTS
      </span>

      <h3>기타 졸업 조건</h3>

      <p>
        졸업논문, 졸업시험, 봉사활동 등
        추가 졸업 조건을 관리하세요.
      </p>
    </div>
  </div>

  <div
    style={{
      display: "flex",
      gap: "10px",
      flexWrap: "wrap",
      margin: "16px 0",
    }}
  >
    <input
      type="text"
      value={newExtraCondition}
      placeholder="예: 졸업논문 제출"
      onChange={(e) =>
        setNewExtraCondition(e.target.value)
      }
      style={{
        flex: 1,
        minWidth: "180px",
        padding: "12px",
        border: "1px solid #d1d5db",
        borderRadius: "10px",
      }}
    />

    <button
      type="button"
      className="rp-primary"
      disabled={!newExtraCondition.trim()}
      onClick={() => {
        const name = newExtraCondition.trim();

        if (!name) return;

        if (
          extraConditions.some(
            (item) => item.name === name
          )
        ) {
          window.alert("이미 등록된 조건입니다.");
          return;
        }

        setExtraConditions((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            name,
            done: false,
          },
        ]);

        setNewExtraCondition("");
        clearMessage();
      }}
    >
      + 조건 추가
    </button>
  </div>

  {extraConditions.length === 0 && (
    <p style={{ color: "#64748b" }}>
      등록된 기타 졸업 조건이 없습니다.
    </p>
  )}

  {extraConditions.length > 0 && (
    <p style={{ marginBottom: "16px" }}>
      완료{" "}
      {extraConditions.filter((item) => item.done).length}
      {" / "}
      {extraConditions.length}개
    </p>
  )}

  {extraConditions.map((condition) => (
    <div
      key={condition.id}
      style={{
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "12px",
        padding: "14px",
        marginBottom: "10px",
        border: "1px solid #e2e8f0",
        borderRadius: "10px",
      }}
    >
      <input
        type="checkbox"
        checked={condition.done}
        aria-label={`${condition.name} 완료 여부`}
        onChange={(e) => {
          const done = e.target.checked;

          setExtraConditions((prev) =>
            prev.map((item) =>
              item.id === condition.id
                ? { ...item, done }
                : item
            )
          );

          clearMessage();
        }}
      />

      <span
        style={{
          flex: 1,
          textDecoration: condition.done
            ? "line-through"
            : "none",
        }}
      >
        {condition.name}
      </span>

      <span
        style={{
          color: condition.done
            ? "#16a34a"
            : "#d97706",
          fontSize: "13px",
        }}
      >
        {condition.done ? "충족" : "미충족"}
      </span>

      <button
        type="button"
        className="rp-secondary"
        onClick={() => {
          const name = window.prompt(
            "졸업 조건을 수정하세요.",
            condition.name
          );

          if (!name?.trim()) return;

          if (
            extraConditions.some(
              (item) =>
                item.id !== condition.id &&
                item.name === name.trim()
            )
          ) {
            window.alert("이미 등록된 조건입니다.");
            return;
          }

          setExtraConditions((prev) =>
            prev.map((item) =>
              item.id === condition.id
                ? { ...item, name: name.trim() }
                : item
            )
          );

          clearMessage();
        }}
      >
        수정
      </button>

      <button
        type="button"
        className="rp-secondary"
        onClick={() => {
          if (
            !window.confirm(
              `${condition.name} 조건을 삭제하시겠습니까?`
            )
          ) return;

          setExtraConditions((prev) =>
            prev.filter(
              (item) => item.id !== condition.id
            )
          );

          clearMessage();
        }}
      >
        삭제
      </button>
    </div>
  ))}
</section>
{(departmentReferences.length > 0 ||
  hannamReference !== null) && (
  <section className="rp-card" hidden={activeTab !== "research"}>
    <h3>학과별 졸업요건 참고 자료</h3>

    <p
      style={{
        fontSize: "13px",
        color: "#64748b",
        lineHeight: 1.7,
      }}
    >
      선택한 대학 및 학과와 일치하는 조사 자료입니다.
      공식 확인이 완료되지 않은 항목은 자동 입력하지
      않습니다.
    </p>

    {departmentReferences.map((item) => (
      <div
        key={item.id}
        style={{
          padding: "18px",
          marginTop: "16px",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
        }}
      >
        <strong>
          {item.university} · {profile?.department}
        </strong>

        <p style={{ color: "#b45309" }}>
          {item.verification === "verified"
            ? "검증 자료 · 적용 범위 확인 필요"
            : item.verification === "partial"
            ? "부분 확인"
            : "미검증"}
        </p>

        <p>
          총 졸업학점:{" "}
          {item.totalCredits !== undefined
            ? `${item.totalCredits}학점`
            : "확인 필요"}
        </p>

        <p>
          최저 평균 평점:{" "}
          {item.minGpa ?? "확인 필요"}
        </p>

        {item.requiredCourseNames?.length ? (
          <p>
            필수 과목 참고:{" "}
            {item.requiredCourseNames.join(", ")}
          </p>
        ) : null}

        {item.notes.map((note, index) => (
          <p
            key={index}
            style={{
              fontSize: "13px",
              color: "#64748b",
              lineHeight: 1.6,
            }}
          >
            • {note}
          </p>
        ))}

        {item.sources.map((source, index) => (
          <div
            key={index}
            style={{ marginTop: "8px" }}
          >
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {source.title} ↗
            </a>
          </div>
        ))}
      </div>
    ))}

    {hannamReference && (
      <div
        style={{
          padding: "18px",
          marginTop: "16px",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
        }}
      >
        <strong>
          한남대학교 경영정보학과 · 2025학번
        </strong>

        <p style={{ color: "#b45309" }}>
          부분 확인 · 자동 적용 제한
        </p>

        <p>
          총 졸업학점:{" "}
          {hannamReference.totalCredits}학점
          (조사 기준)
        </p>

        <p>
          전공기초:{" "}
          {hannamReference.majorFoundationCredits}학점
          (조사 기준)
        </p>

        <p>
          전공필수·전공선택: 공식 최소 이수학점 확인 필요
        </p>

        <p>
          교양필수·교양선택: 조사 자료 간 차이 확인 필요
        </p>

        <p>필수 과목 및 채플: 확인 필요</p>

        <p>봉사활동: 확인 필요</p>

        <p>
          졸업인증제:{" "}
          {hannamReference.certification.totalPoints}점
          (적용 규정 재확인 필요)
        </p>

        {hannamReference.notes.map((note, index) => (
          <p
            key={index}
            style={{
              fontSize: "13px",
              color: "#64748b",
            }}
          >
            • {note}
          </p>
        ))}

        {hannamReference.sources.map((source, index) => (
          <div
            key={index}
            style={{ marginTop: "8px" }}
          >
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {source.title} ↗
            </a>
          </div>
        ))}
      </div>
    )}
  </section>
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

            <section className="rp-card" hidden={activeTab !== "credits"}>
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

            <section className="rp-card" hidden={activeTab !== "credits"}>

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

            <section className="rp-card" hidden={activeTab !== "extra"}>

              <div className="rp-section-heading">
                <span className="rp-step">03</span>

                <div>
                  <h3>추가 졸업 요건</h3>
                  <p>
                    해당하는 조건만 입력해 주세요.
                  </p>
                </div>
              </div>

              <div className="rp-extra-grid">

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

          <aside className="rp-right" hidden={activeTab !== "credits"}>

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
  <span>필수 이수 과목</span>
  <strong>{requiredCourseNames.length}개</strong>
</div>

{requiredCourseNames.length > 0 && (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "8px",
      margin: "12px 0",
    }}
  >
    {requiredCourseNames.map((name) => (
      <div
        key={name}
        style={{
          padding: "10px 12px",
          background: "rgba(99, 102, 241, 0.08)",
          borderRadius: "8px",
          fontSize: "14px",
        }}
      >
        {name}
      </div>
    ))}
  </div>
)}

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