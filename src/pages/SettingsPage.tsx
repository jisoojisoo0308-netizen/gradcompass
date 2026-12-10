import { Link } from "react-router-dom";
import { useState, useRef } from "react";
import type { ChangeEvent } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import {
  GRADE_OPTIONS,
  GRADE_POINTS,
  GRADE_MAX,
  GRADE_SCALE_LABELS,
} from "../data/grades";
import { calcGpa } from "../utils/calc";
import {
  downloadBackup,
  parseBackup,
  restoreBackup,
  resetAllData,
} from "../utils/backup";

import type {
  Course,
  Settings,
  GradeScale,
  Requirement,
  Goal,
  Certificate,
  Schedule,
  CertificationData,
} from "../types";

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

const SCALE_OPTIONS: GradeScale[] = [
  4.5,
  "hannam",
  4.3,
];

const cardStyle = {
  border: "1px solid #e2e8f0",
  borderRadius: 14,
  padding: 24,
  marginBottom: 20,
  backgroundColor: "#fff",
  color: "#1e293b",
};

const buttonStyle = {
  backgroundColor: "#4f46e5",
  color: "#fff",
  border: "none",
  borderRadius: 8,
  padding: "12px 18px",
  cursor: "pointer",
};

export default function SettingsPage() {
  const settings = useLocalStorage<Settings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );

  const courses = useLocalStorage<Course[]>(
    STORAGE_KEYS.courses,
    []
  );

  const requirement =
    useLocalStorage<Requirement | null>(
      STORAGE_KEYS.requirement,
      null
    );

  const goal = useLocalStorage<Goal>(
    STORAGE_KEYS.goal,
    {}
  );

  const certificates =
    useLocalStorage<Certificate[]>(
      STORAGE_KEYS.certs,
      []
    );

  const schedules = useLocalStorage<Schedule[]>(
    STORAGE_KEYS.schedules,
    []
  );

  const certification =
    useLocalStorage<CertificationData | null>(
      STORAGE_KEYS.certification,
      null
    );

  const [scale, setScale] = useState<GradeScale>(
    settings.value.gradeScale
  );

  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const [dataMessage, setDataMessage] = useState("");
  const [dataError, setDataError] = useState(false);

  const [busy, setBusy] = useState(false);

  const [pendingBackup, setPendingBackup] =
    useState<ReturnType<typeof parseBackup> | null>(
      null
    );

  const [fileName, setFileName] = useState("");

  const [resetText, setResetText] = useState("");

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const currentGpa = calcGpa(
    courses.value,
    settings.value.gradeScale
  );

  const previewGpa = calcGpa(
    courses.value,
    scale
  );

  const fail = (text: string) => {
    setIsError(true);
    setMessage(text);
  };

  const dataFail = (text: string) => {
    setDataError(true);
    setDataMessage(text);
  };

  const dataSuccess = (text: string) => {
    setDataError(false);
    setDataMessage(text);
  };

  // 기존 성적 체계 저장 기능
  const handleSave = () => {
    setMessage("");

    if (
      settings.error ||
      courses.error ||
      requirement.error ||
      goal.error
    ) {
      fail(
        "저장된 데이터를 확인할 수 없습니다."
      );
      return;
    }

    const invalidCourses = courses.value.filter(
      (c) =>
        c.grade !== undefined &&
        !GRADE_OPTIONS[scale].includes(c.grade)
    );

    if (invalidCourses.length > 0) {
      fail(
        `변경할 수 없습니다. 새 성적 체계에 없는 성적의 과목이 ${invalidCourses.length}개 있습니다.`
      );
      return;
    }

    const maxGpa = GRADE_MAX[scale];

    if (
      (requirement.value?.minGpa ?? 0) > maxGpa
    ) {
      fail(
        "졸업 요건의 최저 평균 평점이 새로운 만점을 초과합니다."
      );
      return;
    }

    if (
      (goal.value.targetGpa ?? 0) > maxGpa
    ) {
      fail(
        "목표 평점이 새로운 만점을 초과합니다."
      );
      return;
    }

    const ok = settings.update({
      ...settings.value,
      gradeScale: scale,
    });

    if (ok) {
      setIsError(false);
      setMessage("성적 체계가 저장되었습니다.");
    } else {
      fail(
        "저장하지 못했습니다. 다시 시도해 주세요."
      );
    }
  };

  // 백업 파일 다운로드
  const handleBackup = () => {
    setDataMessage("");

    try {
      const exportedAt = downloadBackup();

      const saved = settings.update({
        ...settings.value,
        lastBackupAt: exportedAt,
      });

      dataSuccess(
        saved
          ? "백업 파일 다운로드를 요청했습니다."
          : "백업 파일 다운로드를 요청했지만 백업 일시를 저장하지 못했습니다."
      );
    } catch (error) {
      dataFail(
        error instanceof Error
          ? error.message
          : "백업에 실패했습니다."
      );
    }
  };

  // 업로드 파일 검증
  const handleFileSelect = async (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setPendingBackup(null);
    setFileName("");
    setDataMessage("");
    setBusy(true);

    try {
      if (
        !file.name.toLowerCase().endsWith(".json")
      ) {
        throw new Error(
          "JSON 형식의 백업 파일을 선택해 주세요."
        );
      }

      if (file.size > 10 * 1024 * 1024) {
        throw new Error(
          "10MB 이하의 백업 파일만 사용할 수 있습니다."
        );
      }

      const text = await file.text();

      const backup = parseBackup(text);

      setPendingBackup(backup);
      setFileName(file.name);

      dataSuccess(
        "백업 파일 검증이 완료되었습니다. 복원 여부를 확인해 주세요."
      );
    } catch (error) {
      dataFail(
        error instanceof Error
          ? error.message
          : "파일을 읽지 못했습니다."
      );
    } finally {
      setBusy(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // 데이터 복원
  const handleRestore = () => {
    if (!pendingBackup) return;

    const confirmed = window.confirm(
      "현재 데이터가 백업 파일의 데이터로 교체됩니다. 복원하시겠습니까?"
    );

    if (!confirmed) return;

    try {
      restoreBackup(pendingBackup);

      window.alert(
        "데이터 복원이 완료되었습니다."
      );

      window.location.reload();
    } catch (error) {
      dataFail(
        error instanceof Error
          ? error.message
          : "데이터 복원에 실패했습니다."
      );
    }
  };

  // 전체 초기화
  const handleReset = () => {
    if (resetText !== "초기화") {
      dataFail(
        "확인을 위해 초기화라고 입력해 주세요."
      );
      return;
    }

    const confirmed = window.confirm(
      "등록한 모든 데이터가 삭제됩니다. 정말 초기화하시겠습니까?"
    );

    if (!confirmed) return;

    try {
      resetAllData();

      window.alert(
        "전체 데이터 초기화가 완료되었습니다."
      );

      window.location.reload();
    } catch (error) {
      dataFail(
        error instanceof Error
          ? error.message
          : "초기화에 실패했습니다."
      );
    }
  };

  const dataStats = [
    {
      label: "등록 과목",
      value: courses.value.length,
      unit: "개",
    },
    {
      label: "등록 자격증",
      value: certificates.value.length,
      unit: "개",
    },
    {
      label: "개인 일정",
      value: schedules.value.length,
      unit: "개",
    },
    {
      label: "졸업인증 활동",
      value:
        certification.value?.activities.length ?? 0,
      unit: "개",
    },
  ];

  const backupCount = (key: string) => {
    if (!pendingBackup) return 0;

    const data = pendingBackup.data as Record<
      string,
      unknown
    >;

    const value = data[key];

    return Array.isArray(value)
      ? value.length
      : 0;
  };

  return (
    <div
      style={{
        maxWidth: 1100,
        margin: "0 auto",
        textAlign: "left",
      }}
    >
      <h2>설정·데이터</h2>

      <p style={{ color: "#64748b" }}>
        성적 체계를 설정하고 대학생활 데이터를
        안전하게 관리하세요.
      </p>
      {/* 사용자 프로필 관리 */}

      <section style={cardStyle}>
        <h3>👤 내 프로필</h3>

        <p style={{ color: "#64748b" }}>
          학교 정보와 맞춤형 학업 환경을 관리하세요.
        </p>

        {settings.value.profile ? (
          <>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: 20,
                borderRadius: 12,
                backgroundColor: "#f8fafc",
                border: "1px solid #e2e8f0",
                marginBottom: 20,
              }}
            >
              <div
                style={{
                  width: 60,
                  height: 60,
                  flexShrink: 0,
                  borderRadius: 14,
                  backgroundColor: "#304d80",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 26,
                  fontWeight: 700,
                }}
              >
                {settings.value.profile.university.slice(0, 1)}
              </div>

              <div>
                <strong style={{ fontSize: 20 }}>
                  {settings.value.profile.university}
                </strong>

                <div style={{ marginTop: 5 }}>
                  {settings.value.profile.department}
                </div>

                <div
                  style={{
                    fontSize: 13,
                    color: "#64748b",
                    marginTop: 5,
                  }}
                >
                  {settings.value.profile.admissionYear}학번
                  {" · "}
                  {settings.value.profile.currentGrade}학년
                </div>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 12,
                marginBottom: 20,
              }}
            >
              {[
                [
                  "학적 상태",
                  settings.value.profile.academicStatus === "enrolled"
                    ? "재학"
                    : settings.value.profile.academicStatus === "leave"
                    ? "휴학"
                    : "수료",
                ],
                [
                  "전공 유형",
                  settings.value.profile.majorType === "single"
                    ? "단일전공"
                    : settings.value.profile.majorType === "double"
                    ? "복수전공"
                    : "부전공",
                ],
                [
                  "성적 체계",
                  GRADE_SCALE_LABELS[settings.value.gradeScale],
                ],
                [
                  "추가 전공",
                  settings.value.profile.additionalMajor || "없음",
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  style={{
                    padding: 16,
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    backgroundColor: "#f8fafc",
                  }}
                >
                  <div
                    style={{
                      fontSize: 13,
                      color: "#64748b",
                      marginBottom: 7,
                    }}
                  >
                    {label}
                  </div>

                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p style={{ color: "#64748b" }}>
            아직 사용자 프로필이 설정되지 않았습니다.
          </p>
        )}

        <Link
          to="/onboarding"
          style={{
            ...buttonStyle,
            display: "inline-block",
            textDecoration: "none",
            backgroundColor: "#304d80",
          }}
        >
          {settings.value.profile
            ? "프로필 수정하기 →"
            : "프로필 설정하기 →"}
        </Link>

        <div
          style={{
            borderTop: "1px solid #e2e8f0",
            marginTop: 24,
            paddingTop: 20,
          }}
        >
          <h4>맞춤형 기능 설정</h4>

          <p
            style={{
              fontSize: 13,
              color: "#64748b",
            }}
          >
            프로필 수정 화면에서 필요한 기능을
            자유롭게 설정할 수 있습니다.
          </p>

          {(
            [
              ["chapel", "채플 이수 관리"],
              ["certification", "졸업인증제"],
              ["certificates", "자격증 관리"],
              ["calendar", "캘린더·일정"],
            ] as const
          ).map(([key, label]) => {
            const enabled = settings.value.features?.[key];

            return (
              <div
                key={key}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "14px 0",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <span style={{ fontWeight: 500 }}>
                  {label}
                </span>

                <span
                  style={{
                    padding: "5px 12px",
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 600,
                    backgroundColor:
                      enabled === true
                        ? "#dcfce7"
                        : "#f1f5f9",
                    color:
                      enabled === true
                        ? "#15803d"
                        : "#64748b",
                  }}
                >
                  {enabled === undefined
                    ? "미설정"
                    : enabled
                    ? "사용 중"
                    : "미사용"}
                </span>
              </div>
            );
          })}

          <div
            style={{
              marginTop: 18,
              padding: 14,
              borderRadius: 10,
              backgroundColor: "#eff6ff",
              color: "#1e40af",
              fontSize: 13,
              lineHeight: 1.7,
            }}
          >
            프로필이나 기능 사용 여부를 변경해도
            기존에 등록한 과목, 성적, 자격증,
            졸업인증 활동 및 일정은 삭제되지 않습니다.
          </div>
        </div>
      </section>
      {/* 성적 체계 설정 */}
      <section style={cardStyle}>
        <h3>🎓 성적 체계 설정</h3>

        <p>
          소속 대학에서 사용하는 성적 체계를
          선택해 주세요.
        </p>

        <div
          style={{
            display: "grid",
            gap: 12,
            maxWidth: 600,
          }}
        >
          {SCALE_OPTIONS.map((option) => (
            <label key={option}>
              <input
                type="radio"
                name="gradeScale"
                checked={scale === option}
                onChange={() => {
                  setScale(option);
                  setMessage("");
                }}
              />
              {" "}
              {GRADE_SCALE_LABELS[option]}
            </label>
          ))}

          <div
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 18,
              backgroundColor: "#f8fafc",
            }}
          >
            <p>
              현재 성적 체계:{" "}
              <strong>
                {
                  GRADE_SCALE_LABELS[
                    settings.value.gradeScale
                  ]
                }
              </strong>
            </p>

            <p>
              현재 평균 평점:{" "}
              <strong>
                {currentGpa === null
                  ? "평점 없음"
                  : `${currentGpa.toFixed(2)} / ${
                      GRADE_MAX[
                        settings.value.gradeScale
                      ]
                    }`}
              </strong>
            </p>

            <p>
              변경 후 예상 평균 평점:{" "}
              <strong>
                {courses.value.some(
                  (c) =>
                    c.grade !== undefined &&
                    !GRADE_OPTIONS[scale].includes(
                      c.grade
                    )
                )
                  ? "변경 불가"
                  : previewGpa === null
                  ? "평점 없음"
                  : `${previewGpa.toFixed(2)} / ${
                      GRADE_MAX[scale]
                    }`}
              </strong>
            </p>

            <p>선택한 체계의 성적 환산표</p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(3, 1fr)",
                gap: 8,
              }}
            >
              {GRADE_OPTIONS[scale].map((grade) => (
                <div
                  key={grade}
                  style={{
                    border: "1px solid #e2e8f0",
                    backgroundColor: "#fff",
                    borderRadius: 8,
                    padding: 10,
                    textAlign: "center",
                  }}
                >
                  <strong>{grade}</strong>

                  <div style={{ fontSize: 13 }}>
                    {GRADE_POINTS[scale][grade] ===
                    undefined
                      ? "평점 제외"
                      : GRADE_POINTS[scale][
                          grade
                        ]?.toFixed(1)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            style={buttonStyle}
            onClick={handleSave}
          >
            성적 체계 저장
          </button>

          {message && (
            <p
              role="status"
              style={{
                color: isError
                  ? "crimson"
                  : "green",
              }}
            >
              {message}
            </p>
          )}

          <p
            style={{
              fontSize: 13,
              color: "#64748b",
            }}
          >
            ※ 성적 체계를 변경하면 등록된 과목의
            평균 평점이 새로운 성적 체계를 기준으로
            다시 계산됩니다.
          </p>
        </div>
      </section>

      {/* 데이터 현황 */}
      <section style={cardStyle}>
        <h3>📊 저장 데이터 현황</h3>

        {[
          courses.error,
          certificates.error,
          schedules.error,
          certification.error,
          requirement.error,
          goal.error,
          settings.error,
        ].some(Boolean) && (
          <p style={{ color: "crimson" }}>
            일부 저장 데이터를 읽지 못했습니다.
            표시된 개수가 실제 데이터와 다를 수 있습니다.
          </p>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 14,
          }}
        >
          {dataStats.map((item) => (
            <div
              key={item.label}
              style={{
                backgroundColor: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 18,
              }}
            >
              <p style={{ color: "#64748b" }}>
                {item.label}
              </p>

              <strong
                style={{
                  fontSize: 30,
                  color: "#4f46e5",
                }}
              >
                {item.value}
                <small style={{ fontSize: 15 }}>
                  {item.unit}
                </small>
              </strong>
            </div>
          ))}
        </div>

        <p>
          졸업 요건 설정:{" "}
          <strong>
            {requirement.value
              ? "설정 완료"
              : "미설정"}
          </strong>
        </p>

        <p>
          목표 평점:{" "}
          <strong>
            {goal.value.targetGpa?.toFixed(2) ??
              "미설정"}
          </strong>
        </p>

        <p>
          졸업인증제:{" "}
          <strong>
            {certification.value?.requirement.enabled
              ? "사용 중"
              : "미사용"}
          </strong>
        </p>

        <p style={{ color: "#64748b" }}>
          모든 개인 데이터는 현재 브라우저의
          localStorage에 저장됩니다.
        </p>
      </section>

      {/* 데이터 백업 */}
      <section style={cardStyle}>
        <h3>💾 데이터 백업</h3>

        <p>
          등록된 모든 개인 데이터를 하나의 JSON
          파일로 저장할 수 있습니다.
        </p>

        <p>
          마지막 백업 일시:{" "}
          <strong>
            {settings.value.lastBackupAt
              ? new Date(
                  settings.value.lastBackupAt
                ).toLocaleString("ko-KR", {
                  timeZone: "Asia/Seoul",
                })
              : "백업 기록 없음"}
          </strong>
        </p>

        <button
          type="button"
          style={buttonStyle}
          onClick={handleBackup}
          disabled={busy}
        >
          ↓ 백업 파일 다운로드
        </button>

        <p
          style={{
            fontSize: 13,
            color: "#64748b",
          }}
        >
          ※ 백업 파일에는 성적, 자격증, 개인 일정
          등의 정보가 포함됩니다. 안전한 장소에
          보관해 주세요.
        </p>
      </section>

      {/* 데이터 복원 */}
      <section style={cardStyle}>
        <h3>📂 데이터 복원</h3>

        <p>
          이전에 다운로드한 졸업나침반 백업
          파일을 선택해 데이터를 복원하세요.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileSelect}
          style={{ display: "none" }}
        />

        <button
          type="button"
          style={buttonStyle}
          disabled={busy}
          onClick={() =>
            fileInputRef.current?.click()
          }
        >
          {busy
            ? "파일 검증 중..."
            : "↑ 백업 파일 선택"}
        </button>

        {pendingBackup && (
          <div
            style={{
              marginTop: 18,
              padding: 18,
              border: "1px solid #a5b4fc",
              borderRadius: 10,
              backgroundColor: "#eef2ff",
            }}
          >
            <h4>백업 파일 정보</h4>

            <p>파일명: {fileName}</p>

            <p>
              백업 일시:{" "}
              {new Date(
                pendingBackup.exportedAt
              ).toLocaleString("ko-KR", {
                timeZone: "Asia/Seoul",
              })}
            </p>

            <p>
              이수 과목:{" "}
              {backupCount(STORAGE_KEYS.courses)}개
            </p>

            <p>
              자격증:{" "}
              {backupCount(STORAGE_KEYS.certs)}개
            </p>

            <p>
              개인 일정:{" "}
              {backupCount(STORAGE_KEYS.schedules)}개
            </p>

            <p style={{ color: "#b45309" }}>
              복원하면 현재 데이터가 백업 파일의
              데이터로 교체됩니다.
            </p>

            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                style={buttonStyle}
                onClick={handleRestore}
              >
                데이터 복원하기
              </button>

              <button
                type="button"
                onClick={() => {
                  setPendingBackup(null);
                  setFileName("");
                  setDataMessage("");
                }}
              >
                취소
              </button>
            </div>
          </div>
        )}

        <p
          style={{
            fontSize: 13,
            color: "#64748b",
          }}
        >
          ※ 다른 컴퓨터나 브라우저에서도 백업
          파일을 이용해 데이터를 복원할 수 있습니다.
          복원 전 현재 데이터의 백업을 권장합니다.
        </p>
      </section>

      {/* 전체 데이터 초기화 */}
      <section
        style={{
          ...cardStyle,
          border: "1px solid #fecaca",
        }}
      >
        <h3 style={{ color: "#dc2626" }}>
          ⚠ 전체 데이터 초기화
        </h3>

        <p>
          이수 과목, 졸업 요건, 성적 목표,
          자격증, 졸업인증 활동, 일정 및 설정이
          모두 삭제됩니다.
        </p>

        <p style={{ color: "#dc2626" }}>
          백업 파일이 없다면 삭제된 데이터를
          복구할 수 없습니다.
        </p>

        <label>
          초기화하려면 아래 입력란에
          {" "}
          <strong>초기화</strong>
          {" "}
          라고 입력해 주세요.
        </label>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            marginTop: 12,
          }}
        >
          <input
            value={resetText}
            placeholder="초기화"
            onChange={(e) =>
              setResetText(e.target.value)
            }
            style={{
              padding: 10,
              border: "1px solid #cbd5e1",
              borderRadius: 8,
            }}
          />

          <button
            type="button"
            disabled={
              resetText !== "초기화" || busy
            }
            onClick={handleReset}
            style={{
              ...buttonStyle,
              backgroundColor:
                resetText === "초기화"
                  ? "#dc2626"
                  : "#94a3b8",
              cursor:
                resetText === "초기화"
                  ? "pointer"
                  : "not-allowed",
            }}
          >
            전체 데이터 초기화
          </button>
        </div>
      </section>

      {dataMessage && (
        <div
          role="status"
          style={{
            padding: 16,
            borderRadius: 10,
            marginBottom: 20,
            backgroundColor: dataError
              ? "#fef2f2"
              : "#f0fdf4",
            color: dataError
              ? "#dc2626"
              : "#15803d",
            border: `1px solid ${
              dataError ? "#fecaca" : "#bbf7d0"
            }`,
          }}
        >
          {dataMessage}
        </div>
      )}

      {/* 서비스 정보 */}
      <section style={cardStyle}>
        <h3>ℹ 서비스 정보</h3>

        <p>
          서비스명: <strong>GradCompass</strong>
        </p>

        <p>한글명: 졸업나침반</p>

        <p>버전: 1.0.0</p>

        <p>데이터 스키마 버전: 1</p>

        <p>
          데이터 저장 방식: 브라우저 localStorage
        </p>

        <p>
          외부 API: Nager.Date 공휴일 API
        </p>

        <p
          style={{
            color: "#64748b",
            fontSize: 13,
          }}
        >
          졸업나침반은 대학생의 학업 및 졸업
          계획을 지원하는 서비스입니다.
          실제 졸업 요건은 소속 대학의 공식
          기준을 확인해 주세요.
        </p>
      </section>
    </div>
  );
}