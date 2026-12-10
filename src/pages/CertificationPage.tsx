import {
  HANNAM_CERTIFICATION_RULES,
  type CertificationRuleYear,
} from "../data/hannamCertificationRules";
import { useState } from "react";
import type { FormEvent } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";

import type {
  CertificationData,
  CertificationActivity,
  CertificationActivityType,
  CertificationArea,
  CertificationPreset,
  LanguageExam,
} from "../types";

import {
  DEFAULT_CERTIFICATION,
  HANNAM_MIS_REQUIREMENT,
  ACTIVITY_LABELS,
  HANNAM_ACTIVITY_LIMITS,
  HANNAM_ACTIVITY_POINTS,
  calcCertification,
  getRecognizedActivities,
  isDuplicateActivity,
  calcToeicPoints,
  calcToeflPoints,
  calcTepsPoints,
  calcOpicPoints,
  calcToeicSpeakingPoints,
} from "../utils/certification";

const fieldStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: 6,
};

const cardStyle = {
  border: "1px solid #ddd",
  borderRadius: 12,
  padding: 20,
  marginBottom: 20,
};

const errorStyle = {
  color: "crimson",
  fontSize: 13,
};

const formStyle = {
  display: "grid",
  gap: 14,
  maxWidth: 480,
};

const SEMESTER_TYPES: CertificationActivityType[] = [
  "counseling",
  "studentCouncil",
  "club",
  "education",
];

const LANGUAGE_EXAMS: LanguageExam[] = [
  "TOEIC",
  "TOEFL",
  "TEPS",
  "OPIc",
  "TOEIC Speaking",
];

interface ActivityForm {
  name: string;
  type: CertificationActivityType;
  area: CertificationArea;
  points: string;
  date: string;
  memo: string;
  year: string;
  semester: "" | "1학기" | "2학기";
  languageExam: LanguageExam;
  languageScore: string;
}

const EMPTY_FORM: ActivityForm = {
  name: "",
  type: "misDay",
  area: "mandatory",
  points: "",
  date: "",
  memo: "",
  year: "",
  semester: "",
  languageExam: "TOEIC",
  languageScore: "",
};

function getLanguagePoints(
  exam: LanguageExam,
  value: string
): number | null {
  if (!value.trim()) return null;

  if (exam === "OPIc") {
    const grade = value.trim().toUpperCase();

    if (
      !["NL", "NM", "NH", "IL", "IM1",
        "IM2", "IM3", "IH", "AL"].includes(grade)
    ) {
      return null;
    }

    return calcOpicPoints(grade);
  }

  const score = Number(value);

  if (!Number.isInteger(score)) return null;

  switch (exam) {
    case "TOEIC":
      if (
        score < 10 ||
        score > 990 ||
        score % 5 !== 0
      ) return null;

      return calcToeicPoints(score);

    case "TOEFL":
      if (score < 0 || score > 120) return null;
      return calcToeflPoints(score);

    case "TEPS":
      if (score < 0 || score > 600) return null;
      return calcTepsPoints(score);

    case "TOEIC Speaking":
      if (
        score < 0 ||
        score > 200 ||
        score % 10 !== 0
      ) return null;

      return calcToeicSpeakingPoints(score);
  }
}

export default function CertificationPage() {
  const [ruleYear, setRuleYear] =
  useState<CertificationRuleYear>(() =>
    localStorage.getItem("gc_certification_rule_year") === "2025"
      ? 2025
      : 2026
  );

const activeRules = HANNAM_CERTIFICATION_RULES[ruleYear];

function changeRuleYear(year: CertificationRuleYear) {
  setRuleYear(year);
  localStorage.setItem(
    "gc_certification_rule_year",
    String(year)
  );
}
  const certification =
    useLocalStorage<CertificationData>(
      STORAGE_KEYS.certification,
      DEFAULT_CERTIFICATION
    );

  const data = certification.value;
  const result = calcCertification(data);
  const recognizedActivities =
    getRecognizedActivities(data);

  const isHannam =
    data.requirement.preset === "hannam-mis";

  const [enabled, setEnabled] = useState(
    data.requirement.enabled
  );

  const [preset, setPreset] =
    useState<CertificationPreset>(
      data.requirement.preset
    );

  const [mandatoryTarget, setMandatoryTarget] =
    useState(String(data.requirement.mandatoryPoints));

  const [optionalTarget, setOptionalTarget] =
    useState(String(data.requirement.optionalPoints));

  const [form, setForm] = useState<ActivityForm>({
    ...EMPTY_FORM,
    points: isHannam ? "15" : "",
  });

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [settingError, setSettingError] =
    useState("");

  const [settingMessage, setSettingMessage] =
    useState("");

  const [activityError, setActivityError] =
    useState("");

  const [activityMessage, setActivityMessage] =
    useState("");

  const requiresSemester =
    isHannam && SEMESTER_TYPES.includes(form.type);

  const activityLimit = isHannam
    ? HANNAM_ACTIVITY_LIMITS[form.type]
    : undefined;

  const fixedPoints = isHannam
    ? HANNAM_ACTIVITY_POINTS[form.type]
    : undefined;

  const currentTypePoints = recognizedActivities
    .filter((activity) => activity.type === form.type)
    .reduce(
      (sum, activity) =>
        sum + activity.recognizedPoints,
      0
    );

  // 졸업인증제 유형 변경
  const changePreset = (
    value: CertificationPreset
  ) => {
    setPreset(value);
    setSettingError("");
    setSettingMessage("");

    if (value === "hannam-mis") {
      setEnabled(true);

      setMandatoryTarget(
        String(HANNAM_MIS_REQUIREMENT.mandatoryPoints)
      );

      setOptionalTarget(
        String(HANNAM_MIS_REQUIREMENT.optionalPoints)
      );
    }
  };

  // 졸업인증 요건 저장
  const saveRequirement = (e: FormEvent) => {
    e.preventDefault();

    setSettingError("");
    setSettingMessage("");

    const mandatory = Number(mandatoryTarget);
    const optional = Number(optionalTarget);

    if (
      !mandatoryTarget.trim() ||
      !optionalTarget.trim() ||
      !Number.isInteger(mandatory) ||
      !Number.isInteger(optional) ||
      mandatory < 0 ||
      optional < 0
    ) {
      setSettingError(
        "목표 점수는 0 이상의 정수로 입력해 주세요."
      );
      return;
    }

    if (enabled && mandatory + optional === 0) {
      setSettingError(
        "졸업인증 목표 점수를 입력해 주세요."
      );
      return;
    }

    const ok = certification.update({
      ...data,
      requirement: {
        enabled,
        preset,
        mandatoryPoints: mandatory,
        optionalPoints: optional,
      },
    });

    if (ok) {
      setSettingMessage(
        "졸업인증 요건이 저장되었습니다."
      );

      setEditingId(null);

      setForm({
        ...EMPTY_FORM,
        points: preset === "hannam-mis" ? "15" : "",
      });
    } else {
      setSettingError("저장하지 못했습니다.");
    }
  };

  // 인증 활동 유형 변경
  const changeActivityType = (
    type: CertificationActivityType
  ) => {
    const mandatory =
      type === "misDay" || type === "counseling";

    const points = isHannam
      ? HANNAM_ACTIVITY_POINTS[type]
      : undefined;

    setForm((prev) => ({
      ...prev,
      type,
      area: mandatory ? "mandatory" : "optional",
      points: points !== undefined
        ? String(points)
        : "",
      languageExam: "TOEIC",
      languageScore: "",
    }));

    setActivityError("");
    setActivityMessage("");
  };

  // 어학 성적 자동 환산
  const applyLanguageScore = () => {
    const points = getLanguagePoints(
      form.languageExam,
      form.languageScore
    );

    if (points === null) {
      setActivityError(
        "시험 종류에 맞는 올바른 점수 또는 등급을 입력해 주세요."
      );
      return;
    }

    const score = form.languageScore
      .trim()
      .toUpperCase();

    const name =
      form.languageExam === "OPIc"
        ? `OPIc ${score}`
        : `${form.languageExam} ${score}점`;

    setForm((prev) => ({
      ...prev,
      name,
      type: "language",
      area: "optional",
      points: String(points),
    }));

    setActivityError("");
    setActivityMessage(
      `어학 인증점수 ${points}점이 적용되었습니다.`
    );
  };

  // 입력 폼 초기화
  const resetForm = () => {
    setForm({
      ...EMPTY_FORM,
      points: isHannam ? "15" : "",
    });

    setEditingId(null);
    setActivityError("");
    setActivityMessage("");
  };

  // 인증 활동 등록 및 수정
  const saveActivity = (e: FormEvent) => {
    e.preventDefault();

    setActivityError("");
    setActivityMessage("");

    if (!form.name.trim()) {
      setActivityError(
        "인증 활동명을 입력해 주세요."
      );
      return;
    }

    let points = Number(form.points);

    if (fixedPoints !== undefined) {
      points = fixedPoints;
    } else if (
      !form.points.trim() ||
      !Number.isInteger(points) ||
      points < 0
    ) {
      setActivityError(
        "인증점수는 0 이상의 정수로 입력해 주세요."
      );
      return;
    }

    const year = Number(form.year);

    if (
      form.year &&
      (
        !Number.isInteger(year) ||
        year < 2000 ||
        year > 2100
      )
    ) {
      setActivityError(
        "학년도는 2000~2100 사이로 입력해 주세요."
      );
      return;
    }

    if (
      (requiresSemester || form.year || form.semester) &&
      (!form.year || !form.semester)
    ) {
      setActivityError(
        "학년도와 학기를 모두 선택해 주세요."
      );
      return;
    }

    if (
      isHannam &&
      form.type === "language" &&
      form.languageScore.trim()
    ) {
      const converted = getLanguagePoints(
        form.languageExam,
        form.languageScore
      );

      if (converted === null) {
        setActivityError(
          "올바른 어학 성적을 입력해 주세요."
        );
        return;
      }

      points = converted;
    }

    const activity: CertificationActivity = {
      id: editingId ?? crypto.randomUUID(),
      name: form.name.trim(),
      type: form.type,

      area: isHannam && form.type !== "custom"
        ? (
            form.type === "misDay" ||
            form.type === "counseling"
              ? "mandatory"
              : "optional"
          )
        : form.area,

      points,
      date: form.date || undefined,
      memo: form.memo.trim() || undefined,

      year: form.year ? year : undefined,
      semester: form.semester || undefined,

      languageExam:
        form.type === "language" &&
        form.languageScore.trim()
          ? form.languageExam
          : undefined,

      languageScore:
        form.type === "language"
          ? form.languageScore.trim() || undefined
          : undefined,
    };

    // 동일 활동 중복 등록 방지
    if (
      isDuplicateActivity(
        activity,
        data.activities
      )
    ) {
      setActivityError(
        "이미 등록된 동일한 인증 활동입니다."
      );
      return;
    }

    // 같은 학기 중복 등록 방지
    if (requiresSemester) {
      const duplicateSemester =
        data.activities.some(
          (item) =>
            item.id !== activity.id &&
            item.type === activity.type &&
            item.year === activity.year &&
            item.semester === activity.semester
        );

      if (duplicateSemester) {
        setActivityError(
          "해당 학기에 이미 등록된 활동입니다."
        );
        return;
      }
    }

    // 동일 어학 시험 및 성적 중복 방지
    if (
      isHannam &&
      activity.type === "language" &&
      activity.languageExam &&
      activity.languageScore
    ) {
      const duplicateLanguage =
        data.activities.some(
          (item) =>
            item.id !== activity.id &&
            item.type === "language" &&
            item.languageExam === activity.languageExam &&
            item.languageScore?.toUpperCase() ===
              activity.languageScore?.toUpperCase()
        );

      if (duplicateLanguage) {
        setActivityError(
          "이미 등록된 동일한 어학 성적입니다."
        );
        return;
      }
    }

    const activities = editingId
      ? data.activities.map((item) =>
          item.id === editingId ? activity : item
        )
      : [...data.activities, activity];

    const nextData = {
      ...data,
      activities,
    };

    const ok = certification.update(nextData);

    if (ok) {
      const message = editingId
        ? "인증 활동이 수정되었습니다."
        : "인증 활동이 등록되었습니다.";

      const recognized = getRecognizedActivities(
        nextData
      ).find((item) => item.id === activity.id);

      resetForm();

      if (
        recognized &&
        recognized.recognizedPoints < activity.points
      ) {
        setActivityMessage(
          `${message} 인정 한도 또는 중복 기준으로 ` +
          `${recognized.recognizedPoints}점이 합산됩니다.`
        );
      } else {
        setActivityMessage(message);
      }
    } else {
      setActivityError(
        "인증 활동을 저장하지 못했습니다."
      );
    }
  };

  // 인증 활동 수정
  const editActivity = (
    activity: CertificationActivity
  ) => {
    setEditingId(activity.id);

    setForm({
      name: activity.name,
      type: activity.type,
      area: activity.area,
      points: String(activity.points),
      date: activity.date ?? "",
      memo: activity.memo ?? "",
      year: activity.year
        ? String(activity.year)
        : "",
      semester: activity.semester ?? "",
      languageExam:
        activity.languageExam ?? "TOEIC",
      languageScore:
        activity.languageScore ?? "",
    });

    setActivityError("");
    setActivityMessage("");

    document
      .getElementById("certification-form")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  // 인증 활동 삭제
  const deleteActivity = (id: string) => {
    if (!window.confirm("인증 활동을 삭제할까요?")) {
      return;
    }

    const ok = certification.update({
      ...data,
      activities: data.activities.filter(
        (item) => item.id !== id
      ),
    });

    if (ok) {
      if (editingId === id) resetForm();

      setActivityError("");
      setActivityMessage(
        "인증 활동이 삭제되었습니다."
      );
    } else {
      setActivityError("삭제하지 못했습니다.");
    }
  };

  return (
    <div>

{isHannam && (
  <section style={cardStyle}>
    <h3>졸업인증제 적용 기준</h3>

    <select
      value={ruleYear}
      onChange={(e) =>
        changeRuleYear(
          Number(e.target.value) as CertificationRuleYear
        )
      }
      style={{
        padding: 12,
        width: "100%",
        borderRadius: 8,
        border: "1px solid #ddd",
      }}
    >
      <option value={2025}>2025년 기준</option>
      <option value={2026}>2026년 개정 기준</option>
    </select>

    <p>총 목표 점수: {activeRules.totalPoints}점</p>
    <p>필수 영역: {activeRules.mandatoryPoints}점</p>
    <p>선택 영역: {activeRules.optionalPoints}점</p>

    <hr />

    <p>MIS-DAY: 회당 {activeRules.misDay}점</p>
    <p>교외 공모전: {activeRules.externalCompetition}점</p>
    <p>교내 공모전: {activeRules.internalCompetition}점</p>
    <p>취업교육: {activeRules.employmentEducation}점</p>

    <small style={{ color: "#64748b" }}>
      선택한 기준은 참고용이며 기존 활동 점수는 변경되지 않습니다.
    </small>
  </section>
)}

      <h2>졸업인증제</h2>

      <p>
        어학 성적, 자격증, 학과 활동 및 공모전 등의
        인증점수를 관리할 수 있습니다.
      </p>

      {certification.error && (
        <p style={errorStyle}>
          졸업인증제 데이터 저장소에 문제가 있습니다.
        </p>
      )}

      {/* 졸업인증 요건 설정 */}
      <section style={cardStyle}>
        <h3>졸업인증 요건 설정</h3>

        <form
          onSubmit={saveRequirement}
          noValidate
          style={formStyle}
        >
          <label>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) =>
                setEnabled(e.target.checked)
              }
            />{" "}
            졸업인증제 사용
          </label>

          <label style={fieldStyle}>
            졸업인증제 유형

            <select
              value={preset}
              onChange={(e) =>
                changePreset(
                  e.target.value as CertificationPreset
                )
              }
            >
              <option value="custom">
                직접 설정
              </option>

              <option value="hannam-mis">
                한남대학교 경영정보학과
              </option>
            </select>
          </label>

          <label style={fieldStyle}>
            필수 영역 목표 점수

            <input
              type="number"
              min={0}
              value={mandatoryTarget}
              onChange={(e) =>
                setMandatoryTarget(e.target.value)
              }
            />
          </label>

          <label style={fieldStyle}>
            선택 영역 목표 점수

            <input
              type="number"
              min={0}
              value={optionalTarget}
              onChange={(e) =>
                setOptionalTarget(e.target.value)
              }
            />
          </label>

          <p>
            총 목표 점수:{" "}
            <strong>
              {Number(mandatoryTarget || 0) +
                Number(optionalTarget || 0)}
              점
            </strong>
          </p>

          <button type="submit">
            졸업인증 요건 저장
          </button>

          {settingError && (
            <p style={errorStyle}>{settingError}</p>
          )}

          {settingMessage && (
            <p style={{ color: "green" }}>
              {settingMessage}
            </p>
          )}
        </form>
      </section>

      {/* 졸업인증점수 현황 */}
      <section style={cardStyle}>
        <h3>졸업인증점수 현황</h3>

        {!result.enabled ? (
          <p>
            졸업인증제가 설정되지 않았거나
            사용하지 않는 상태입니다.
          </p>
        ) : (
          <>
            <h2>
              {result.totalPoints.toLocaleString()} /{" "}
              {result.requiredTotal.toLocaleString()}점
            </h2>

            <p
              style={{
                color: result.fulfilled
                  ? "#15803d"
                  : "#b45309",
                fontWeight: "bold",
              }}
            >
              {result.fulfilled
                ? "졸업인증 요건 충족"
                : "졸업인증 요건 미충족"}
            </p>

            <p>
              전체 등록 점수:{" "}
              {result.registeredPoints.toLocaleString()}점
            </p>

            <p>
              실제 합산 점수:{" "}
              <strong>
                {result.totalPoints.toLocaleString()}점
              </strong>
            </p>

            {result.excludedPoints > 0 && (
              <p style={{ color: "#b45309" }}>
                인정 한도 또는 중복 기준으로{" "}
                {result.excludedPoints}점이 제외되었습니다.
              </p>
            )}

            <h4>필수 영역</h4>

            <p>
              {result.mandatoryPoints} /{" "}
              {data.requirement.mandatoryPoints}점
            </p>

            <progress
              value={result.mandatoryPercent}
              max={100}
              style={{ width: "100%", height: 16 }}
            />

            <p>
              {result.mandatoryShortage === 0
                ? "충족"
                : `${result.mandatoryShortage}점 부족`}
            </p>

            <h4>선택 영역</h4>

            <p>
              {result.optionalPoints} /{" "}
              {data.requirement.optionalPoints}점
            </p>

            <progress
              value={result.optionalPercent}
              max={100}
              style={{ width: "100%", height: 16 }}
            />

            <p>
              {result.optionalShortage === 0
                ? "충족"
                : `${result.optionalShortage}점 부족`}
            </p>
          </>
        )}
      </section>

      {/* 인증 활동 등록 */}
      <section
        id="certification-form"
        style={cardStyle}
      >
        <h3>
          {editingId
            ? "인증 활동 수정"
            : "인증 활동 등록"}
        </h3>

        <form
          onSubmit={saveActivity}
          noValidate
          style={formStyle}
        >
          <label style={fieldStyle}>
            인증 활동 유형

            <select
              value={form.type}
              onChange={(e) =>
                changeActivityType(
                  e.target.value as CertificationActivityType
                )
              }
            >
              {Object.entries(ACTIVITY_LABELS).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                )
              )}
            </select>
          </label>

          {/* 활동별 인정 한도 */}
          {isHannam && (
            fixedPoints !== undefined ||
            activityLimit !== undefined
          ) && (
            <div
              style={{
                background: "#f1f5f9",
                color: "#334155",
                padding: 12,
                borderRadius: 8,
              }}
            >
              {fixedPoints !== undefined && (
                <p>
                  활동당 인정 점수: {fixedPoints}점
                </p>
              )}

              {activityLimit !== undefined && (
                <>
                  <p>
                    최대 인정 점수: {activityLimit}점
                  </p>

                  <p>
                    현재 인정 점수:{" "}
                    {currentTypePoints} / {activityLimit}점
                  </p>

                  <progress
                    value={currentTypePoints}
                    max={activityLimit}
                    style={{ width: "100%" }}
                  />

                  {currentTypePoints >= activityLimit && (
                    <p style={{ color: "#b45309" }}>
                      최대 인정 한도에 도달했습니다.
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {/* 학년도 및 학기 */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
            }}
          >
            <label style={fieldStyle}>
              학년도 {requiresSemester ? "(필수)" : "(선택)"}

              <input
                type="number"
                min={2000}
                max={2100}
                placeholder="2026"
                value={form.year}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    year: e.target.value,
                  }))
                }
              />
            </label>

            <label style={fieldStyle}>
              학기

              <select
                value={form.semester}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    semester: e.target.value as
                      ActivityForm["semester"],
                  }))
                }
              >
                <option value="">선택</option>
                <option value="1학기">1학기</option>
                <option value="2학기">2학기</option>
              </select>
            </label>
          </div>

          {requiresSemester && (
            <small style={{ color: "#666" }}>
              동일한 학기의 활동은 중복 등록할 수 없습니다.
            </small>
          )}

          {/* 어학 성적 자동 환산 */}
          {form.type === "language" && isHannam && (
            <div
              style={{
                ...cardStyle,
                background: "#f8fafc",
                color: "#334155",
                marginBottom: 0,
                display: "grid",
                gap: 12,
              }}
            >
              <strong>어학 성적 자동 환산</strong>

              <label style={fieldStyle}>
                시험 종류

                <select
                  value={form.languageExam}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      languageExam:
                        e.target.value as LanguageExam,
                      languageScore: "",
                      points: "",
                    }))
                  }
                >
                  {LANGUAGE_EXAMS.map((exam) => (
                    <option key={exam} value={exam}>
                      {exam}
                    </option>
                  ))}
                </select>
              </label>

              <label style={fieldStyle}>
                실제 어학 성적

                {form.languageExam === "OPIc" ? (
                  <select
                    value={form.languageScore}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        languageScore: e.target.value,
                        points: "",
                      }))
                    }
                  >
                    <option value="">등급 선택</option>

                    {[
                      "NL", "NM", "NH", "IL",
                      "IM1", "IM2", "IM3", "IH", "AL",
                    ].map((grade) => (
                      <option key={grade} value={grade}>
                        {grade}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    placeholder={
                      form.languageExam === "TOEIC"
                        ? "예: 750"
                        : form.languageExam === "TOEFL"
                        ? "예: 90 (120점 척도)"
                        : form.languageExam === "TEPS"
                        ? "예: 300"
                        : "예: 150"
                    }
                    value={form.languageScore}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        languageScore: e.target.value,
                        points: "",
                      }))
                    }
                  />
                )}
              </label>

              <button
                type="button"
                onClick={applyLanguageScore}
              >
                인증점수 환산
              </button>

              <small>
                어학 환산 점수는 참고용이며,
                실제 인정 기준은 학과에 확인해 주세요.
              </small>
            </div>
          )}

          <label style={fieldStyle}>
            인증 활동명

            <input
              type="text"
              placeholder="예: 2026년 2학기 학생회"
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  name: e.target.value,
                }))
              }
            />
          </label>

          <label style={fieldStyle}>
            인증 영역

            <select
              value={
                isHannam && form.type !== "custom"
                  ? (
                      form.type === "misDay" ||
                      form.type === "counseling"
                        ? "mandatory"
                        : "optional"
                    )
                  : form.area
              }
              disabled={
                isHannam && form.type !== "custom"
              }
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  area:
                    e.target.value as CertificationArea,
                }))
              }
            >
              <option value="mandatory">
                필수 영역
              </option>

              <option value="optional">
                선택 영역
              </option>
            </select>
          </label>

          <label style={fieldStyle}>
            인정 점수

            <input
              type="number"
              min={0}
              value={
                fixedPoints !== undefined
                  ? String(fixedPoints)
                  : form.points
              }
              readOnly={fixedPoints !== undefined}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  points: e.target.value,
                }))
              }
            />
          </label>

          {fixedPoints !== undefined && (
            <small style={{ color: "#666" }}>
              활동 유형에 따라 점수가 자동으로 입력됩니다.
            </small>
          )}

          <label style={fieldStyle}>
            활동일 또는 취득일 (선택)

            <input
              type="date"
              value={form.date}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  date: e.target.value,
                }))
              }
            />
          </label>

          <label style={fieldStyle}>
            메모 (선택)

            <textarea
              placeholder="인증 관련 추가 정보"
              value={form.memo}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  memo: e.target.value,
                }))
              }
            />
          </label>

          <button type="submit">
            {editingId
              ? "수정 저장"
              : "인증 활동 등록"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
            >
              수정 취소
            </button>
          )}

          {activityError && (
            <p style={errorStyle}>
              {activityError}
            </p>
          )}

          {activityMessage && (
            <p style={{ color: "green" }}>
              {activityMessage}
            </p>
          )}
        </form>
      </section>

      {/* 등록된 인증 활동 */}
      <section style={cardStyle}>
        <h3>
          등록된 인증 활동 ({data.activities.length}개)
        </h3>

        {recognizedActivities.length === 0 ? (
          <p>
            아직 등록된 인증 활동이 없습니다.
          </p>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {recognizedActivities.map((activity) => (
              <div
                key={activity.id}
                style={{
                  border: "1px solid #ddd",
                  borderRadius: 10,
                  padding: 16,
                }}
              >
                <strong>{activity.name}</strong>

                <p>
                  {ACTIVITY_LABELS[activity.type]} ·{" "}
                  {activity.area === "mandatory"
                    ? "필수 영역"
                    : "선택 영역"}
                </p>

                {activity.year && activity.semester && (
                  <p>
                    {activity.year}년 {activity.semester}
                  </p>
                )}

                {isHannam &&
                  SEMESTER_TYPES.includes(activity.type) &&
                  (!activity.year || !activity.semester) && (
                    <p style={{ color: "#b45309" }}>
                      학기 미지정 — 수정 버튼을 눌러
                      학년도와 학기를 설정해 주세요.
                    </p>
                  )}

                {activity.languageExam &&
                  activity.languageScore && (
                    <p>
                      어학 성적: {activity.languageExam}{" "}
                      {activity.languageScore}
                    </p>
                  )}

                <p>
                  등록 점수: {activity.points}점
                </p>

                <p>
                  실제 합산 점수:{" "}
                  <strong>
                    {activity.recognizedPoints}점
                  </strong>
                </p>

                {activity.recognizedPoints <
                  activity.points && (
                    <p style={{ color: "#b45309" }}>
                      인정 한도 또는 중복 기준으로{" "}
                      {activity.points -
                        activity.recognizedPoints}
                      점 제외
                    </p>
                  )}

                {activity.date && (
                  <p>활동일: {activity.date}</p>
                )}

                {activity.memo && (
                  <p>메모: {activity.memo}</p>
                )}

                <div
                  style={{
                    display: "flex",
                    gap: 8,
                  }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      editActivity(activity)
                    }
                  >
                    수정
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      deleteActivity(activity.id)
                    }
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <p style={{ color: "#666", fontSize: 13 }}>
        ※ 본 서비스의 졸업인증점수는 참고용입니다.
        입학 연도별 적용 기준, 활동별 인정 한도 및
        실제 인정 여부는 소속 대학과 학과에
        확인해 주세요.
      </p>
    </div>
  );
}