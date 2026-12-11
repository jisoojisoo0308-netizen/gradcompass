import { checkRequiredCourses } from "../utils/requiredCourses";
import GraduationActions from "../components/GraduationActions";
import PremiumGate from "../components/PremiumGate";
import AcademicStrategy from "../components/AcademicStrategy";import {
  getTransferCredits,
  calcRemainingCredits,
} from "../utils/transferCredits";
import { Link } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import { GRADE_MAX } from "../data/grades";

import type {
  Course,
  Requirement,
  Settings,
  Certificate,
  CertificationData,
} from "../types";

import {
  sumEarnedCredits,
  calcProgress,
  calcGpa,
} from "../utils/calc";

import {
  countChapelSemesters,
  evaluateGraduation,
} from "../utils/graduation";

import {
  DEFAULT_CERTIFICATION,
  calcCertification,
} from "../utils/certification";

import "./StatusPage.css";

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

interface ProgressProps {
  name: string;
  earned: number;
  required: number;
  unit?: string;
  color?: string;
}

function ProgressItem({
  name,
  earned,
  required,
  unit = "학점",
  color = "#6366f1",
}: ProgressProps) {
  const progress = calcProgress(earned, required);

  return (
    <div className="sp-progress-item">

      <div className="sp-between">
        
        <strong>{name}</strong>

        <span
          className={`sp-badge ${
            !progress.applicable
              ? "neutral"
              : progress.shortage === 0
              ? "success"
              : "warning"
          }`}
        >
          {!progress.applicable
            ? "해당 없음"
            : progress.shortage === 0
            ? "✓ 충족"
            : `${progress.shortage.toLocaleString()}${unit} 부족`}
        </span>
      </div>

      <div className="sp-progress-values">
        <strong>{earned.toLocaleString()}</strong>

        <span>
          / {required.toLocaleString()}{unit}
        </span>

        {progress.applicable && (
          <span className="sp-percent">
            {progress.percent}%
          </span>
        )}
      </div>

      {progress.applicable && (
        <div
          className="sp-track"
          role="progressbar"
          aria-label={`${name} 충족률`}
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="sp-fill"
            style={{
              width: `${progress.percent}%`,
              background:
                progress.shortage === 0
                  ? "#10b981"
                  : color,
            }}
          />
        </div>
      )}

    </div>
  );
}

export default function StatusPage() {
  const courses = useLocalStorage<Course[]>(
    STORAGE_KEYS.courses,
    []
  );

  const requirement = useLocalStorage<Requirement | null>(
    STORAGE_KEYS.requirement,
    null
  );

  const settings = useLocalStorage<Settings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );

  const certificates = useLocalStorage<Certificate[]>(
    STORAGE_KEYS.certs,
    []
  );

  const certification =
    useLocalStorage<CertificationData>(
      STORAGE_KEYS.certification,
      DEFAULT_CERTIFICATION
    );

  if (
    courses.error ||
    requirement.error ||
    settings.error ||
    certificates.error ||
    certification.error
  ) {
    return (
      <div className="gc-status-page">
        <h2>졸업 현황</h2>

        <div className="sp-error" role="alert">
          저장된 데이터를 정상적으로 읽을 수 없습니다.
          저장소 상태를 확인해 주세요.
        </div>

        <Link to="/settings" className="sp-link">
          설정·데이터 관리 →
        </Link>
      </div>
    );
  }

  const earned = sumEarnedCredits(courses.value);
  const scale = settings.value.gradeScale;
  const maxGpa = GRADE_MAX[scale];
  const gpa = calcGpa(courses.value, scale);
 const req = requirement.value;
const extraConditions = req?.extraConditions ?? [];

const completedExtraConditions =
  extraConditions.filter((item) => item.done);

const missingExtraConditions =
  extraConditions.filter((item) => !item.done);
const requiredCourseResult = checkRequiredCourses(
  courses.value,
  req?.requiredCourseNames ?? []
);
  const transferProfile = settings.value.profile;

const isTransferStudent =
  transferProfile?.admissionType === "transfer";

const transferCredits =
  transferProfile?.recognizedCredits ?? 0;

const transferMajorCredits =
  transferProfile?.recognizedMajorCredits ?? 0;

const transferGeneralCredits =
  transferProfile?.recognizedGeneralCredits ?? 0;
  const requiredCourseProgress = (req?.requiredCourseNames ?? []).map(
  (name) => ({
    name,
    done: courses.value.some(
      (course) =>
        course.name.trim() === name.trim() &&
        course.status === "completed" &&
        course.grade !== undefined &&
        course.grade !== "F" &&
        course.grade !== "NP"
    ),
  })
);

const extraConditionProgress = req?.extraConditions ?? [];
  const chapelEnabled =
  settings.value.features?.chapel !== false;

const certificationEnabled =
  settings.value.features?.certification !== false;

const effectiveRequirement = req
  ? {
      ...req,
      requiredChapelSemesters: chapelEnabled
        ? req.requiredChapelSemesters
        : 0,
    }
  : null;

const effectiveCertification = {
  ...certification.value,
  requirement: {
    ...certification.value.requirement,
    enabled:
      certificationEnabled &&
      certification.value.requirement.enabled,
  },
};
  

  const totalRequired = req?.totalCredits ?? 0;
const recognizedTotal = getTransferCredits(
  settings.value.profile
);

const transferRemaining = calcRemainingCredits(
  totalRequired,
  earned,
  recognizedTotal
);
const totalEarned = earned + recognizedTotal;

const creditProgress = calcProgress(
  totalEarned,
  totalRequired
);

  const completedChapel = countChapelSemesters(
    courses.value
  );

  const requiredChapel =
    req?.requiredChapelSemesters ?? 0;

  const acquiredCount = certificates.value.filter(
    (certificate) => certificate.status === "acquired"
  ).length;

  const requiredCertCount =
    req?.requiredCertCount ?? 0;

const certificationResult = calcCertification(
  effectiveCertification
);

  const certificationRequirement =
    certification.value.requirement;

  const baseGraduation = evaluateGraduation(
  courses.value,
  effectiveRequirement,
  certificates.value,
  scale,
  effectiveCertification,
  settings.value.profile
);
const graduation = {
  ...baseGraduation,
  status:
    baseGraduation.status === "eligible" &&
    (
      !requiredCourseResult.satisfied ||
      missingExtraConditions.length > 0
    )
      ? "ineligible"
      : baseGraduation.status,
};
  const completedCategories =
    req?.categories.filter(
      (category) =>
        category.requiredCredits > 0 &&
        sumEarnedCredits(
          courses.value,
          category.id
        ) >= category.requiredCredits
    ).length ?? 0;

  const applicableCategories =
    req?.categories.filter(
      (category) => category.requiredCredits > 0
    ).length ?? 0;

  const categoryColors = [
    "#6366f1",
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#ec4899",
    "#8b5cf6",
  ];

  const gpaPercent =
    gpa === null
      ? 0
      : Math.min(100, Math.max(0, gpa / maxGpa * 100));

  return (
    <div className="gc-status-page">
{(requiredCourseProgress.length > 0 ||
  extraConditionProgress.length > 0) && (
  <section
    style={{
      padding: "24px",
      border: "1px solid #e2e8f0",
      borderRadius: "16px",
      marginBottom: "20px",
    }}
  >
    <h3>필수 졸업요건 체크리스트</h3>

    {requiredCourseProgress.length > 0 && (
      <>
        <h4>필수 이수 과목</h4>

        {requiredCourseProgress.map((course, index) => (
          <p key={index}>
            {course.done ? "✅" : "⬜"} {course.name}
            {" — "}
            {course.done ? "이수 완료" : "미이수"}
          </p>
        ))}
      </>
    )}

    {extraConditionProgress.length > 0 && (
      <>
        <h4>기타 졸업 요건</h4>

        {extraConditionProgress.map((condition) => (
          <p key={condition.id}>
            {condition.done ? "✅" : "⬜"} {condition.name}
            {" — "}
            {condition.done ? "충족" : "미충족"}
          </p>
        ))}
      </>
    )}
  </section>
)}
      
{isTransferStudent && (
  <section
    style={{
      padding: "24px",
      marginBottom: "24px",
      border: "1px solid #c7d2fe",
      borderRadius: "16px",
    }}
  >
    <h3>편입 인정 학점 관리</h3>

<div
  style={{
    padding: "20px",
    margin: "16px 0",
    background: "#eef2ff",
    color: "#3730a3",
    borderRadius: "12px",
  }}
>
  <small>인정 학점 포함 예상 이수 학점</small>

  <h2>{earned + recognizedTotal}학점</h2>

  <p>현재 이수 학점: {earned}학점</p>
 <p>추가 합산 인정 학점: {recognizedTotal}학점</p>

<p>
  계산 방식:{" "}
  {transferProfile?.includeRecognizedCredits
    ? "인정 학점 별도 합산"
    : "인정 학점 추가 합산 안 함"}
</p>

  <strong>
    {totalRequired > 0
      ? `예상 잔여 학점: ${transferRemaining}학점`
      : "졸업 목표 학점을 먼저 설정해 주세요."}
  </strong>

  <p style={{ fontSize: "12px" }}>
    기존 이수 과목에 인정 학점이 포함되지
    않았다는 전제하에 계산한 참고 수치입니다.
  </p>
</div>

    <div
      style={{
        display: "grid",
        gridTemplateColumns:
          "repeat(auto-fit, minmax(140px, 1fr))",
        gap: "16px",
        marginTop: "20px",
      }}
    >
      {[
        {
          label: "전체 인정 학점",
          value: transferCredits,
        },
        {
          label: "전공 인정 학점",
          value: transferMajorCredits,
        },
        {
          label: "교양 인정 학점",
          value: transferGeneralCredits,
        },
        {
          label: "기타 인정 학점",
          value: Math.max(
            0,
            transferCredits -
              transferMajorCredits -
              transferGeneralCredits
          ),
        },
      ].map((item) => (
        <div
          key={item.label}
          style={{
            padding: "18px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
          }}
        >
          <small>{item.label}</small>
          <h2>{item.value}학점</h2>
        </div>
      ))}
    </div>

    <p style={{ fontSize: "13px", marginTop: "16px" }}>
      인정 학점은 중복 집계 방지를 위해 현재 이수 학점과
      별도로 표시합니다.
    </p>

    <Link to="/settings">
      편입 정보 수정 →
    </Link>
  </section>
)}

{transferProfile?.previousDepartment && (
  <section
    style={{
      padding: "20px",
      marginBottom: "20px",
      border: "1px solid #ddd",
      borderRadius: "12px",
    }}
  >
    <h3>전과 이력</h3>
    <p>
      이전 학과: {transferProfile.previousDepartment}
    </p>
    <p>
      현재 학과: {transferProfile.department}
    </p>
    <small>
      전과 이전 과목의 인정 여부는 대학 규정을 확인해 주세요.
    </small>
  </section>
)}
<PremiumGate
  title="맞춤형 학업 전략"
  description="남은 학점과 현재 성적을 기반으로 학기별 수강 계획을 설계해 보세요."
>
<AcademicStrategy
  earned={earned + recognizedTotal}
  required={totalRequired}
  gpa={gpa}
/>
</PremiumGate>
      <header className="sp-header">
        <div>
          <span className="sp-eyebrow">
            GRADUATION TRACKER
          </span>

          <h2>졸업 현황</h2>

          <p>
            나의 졸업 준비 상태와 남은 졸업 요건을
            한눈에 확인하세요.
          </p>
        </div>

        <Link
          to="/requirements"
          className="sp-primary"
        >
          졸업 요건 수정
        </Link>
      </header>
      {extraConditions.length > 0 && (
  <section
    className="sp-card"
    style={{
      padding: "24px",
      marginBottom: "20px",
      border: "1px solid #e5e7eb",
      borderRadius: "16px",
    }}
  >
    <h3>기타 졸업 조건 현황</h3>

    <p>
      {completedExtraConditions.length}
      {" / "}
      {extraConditions.length}개 충족
    </p>

    <div
      style={{
        height: "10px",
        background: "#e5e7eb",
        borderRadius: "10px",
        overflow: "hidden",
        margin: "16px 0",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${
            completedExtraConditions.length /
            extraConditions.length * 100
          }%`,
          background: "#6366f1",
        }}
      />
    </div>

    {extraConditions.map((condition) => (
      <div
        key={condition.id}
        style={{
          padding: "12px 0",
          color: condition.done
            ? "#16a34a"
            : "#dc2626",
        }}
      >
        {condition.done ? "✓" : "○"}{" "}
        {condition.name}
        {" — "}
        {condition.done ? "충족" : "미충족"}
      </div>
    ))}

    <Link
      to="/requirements"
      className="sp-link"
    >
      졸업 조건 관리 →
    </Link>
  </section>
)}
      {requiredCourseResult.total > 0 && (
  <section
    className="sp-card"
    style={{
      padding: "24px",
      marginBottom: "20px",
      border: "1px solid #e5e7eb",
      borderRadius: "16px",
    }}
  >
    <h3>필수 이수 과목 현황</h3>

    <p>
      전체 {requiredCourseResult.total}개 중{" "}
      {requiredCourseResult.completedCount}개 이수 완료
    </p>

    <div
      style={{
        height: "10px",
        background: "#e5e7eb",
        borderRadius: "10px",
        overflow: "hidden",
        margin: "16px 0",
      }}
    >
      <div
        style={{
          width: `${requiredCourseResult.progress}%`,
          height: "100%",
          background: "#6366f1",
          borderRadius: "10px",
        }}
      />
    </div>

    <strong>
      이수율 {requiredCourseResult.progress}%
    </strong>

    {requiredCourseResult.completed.map((name) => (
      <div
        key={name}
        style={{
          padding: "12px 0",
          color: "#16a34a",
        }}
      >
        ✓ {name} — 이수 완료
      </div>
    ))}

    {requiredCourseResult.missing.map((name) => (
      <div
        key={name}
        style={{
          padding: "12px 0",
          color: "#dc2626",
        }}
      >
        ○ {name} — 미이수
      </div>
    ))}
  </section>
)}
<GraduationActions unmet={graduation.unmet} />
      {/* 졸업 가능 여부 */}

      <section
        className={`sp-status-banner ${graduation.status}`}
      >
        <div className="sp-status-icon">
          {graduation.status === "eligible"
            ? "✓"
            : graduation.status === "ineligible"
            ? "!"
            : "?"}
        </div>

        <div className="sp-status-content">

          <span className="sp-status-label">
            나의 졸업 준비 상태
          </span>

          <h3>
            {graduation.status === "eligible"
              ? "설정된 졸업 요건을 모두 충족했어요!"
              : graduation.status === "ineligible"
              ? "아직 충족해야 할 졸업 요건이 있어요"
              : "졸업 요건을 먼저 설정해 주세요"}
          </h3>

          <p>
            {graduation.status === "eligible"
              ? "현재 입력된 데이터를 기준으로 모든 졸업 조건을 충족했습니다."
              : graduation.status === "ineligible"
              ? `아직 충족하지 못한 졸업 요건이 있습니다. 필수 과목 및 아래 상세 현황을 확인하세요.`
              : "대학과 학과에 맞는 졸업 기준을 입력하면 자동으로 분석됩니다."}
          </p>

        </div>

        <span className="sp-status-tag">
          {graduation.status === "eligible"
            ? "요건 충족"
            : graduation.status === "ineligible"
            ? "추가 이수 필요"
            : "설정 필요"}
        </span>
      </section>

      {/* 상단 핵심 지표 */}

      <div className="sp-summary-grid">

        <div className="sp-card sp-metric">
          <div className="sp-metric-label">
            <span className="sp-icon purple">▤</span>
            총 이수 학점
          </div>

          <div className="sp-number">
           {totalEarned}<small>학점</small>
          </div>

          <p>
            목표: {req ? `${totalRequired}학점` : "미설정"}
          </p>
        </div>

        <div className="sp-card sp-metric">
          <div className="sp-metric-label">
            <span className="sp-icon orange">◎</span>
            남은 졸업 학점
          </div>

          <div className="sp-number">
            {req ? creditProgress.shortage : "-"}
            <small>학점</small>
          </div>

          <p>총 졸업 학점 기준</p>
        </div>

        <div className="sp-card sp-metric">
          <div className="sp-metric-label">
            <span className="sp-icon blue">↗</span>
            현재 평균 평점
          </div>

          <div className="sp-number">
            {gpa === null ? "-" : gpa.toFixed(2)}
            <small>/ {maxGpa}</small>
          </div>

          <p>
            최저 기준:{" "}
            {req?.minGpa === undefined
              ? "미설정"
              : req.minGpa.toFixed(2)}
          </p>
        </div>

        <div className="sp-card sp-metric">
          <div className="sp-metric-label">
            <span className="sp-icon green">✓</span>
            충족한 이수 구분
          </div>

          <div className="sp-number">
            {req ? completedCategories : "-"}
            <small>
              / {req ? applicableCategories : "-"}
            </small>
          </div>

          <p>필요 학점이 설정된 이수 구분 기준</p>
        </div>

      </div>

      {!req ? (
        <section className="sp-card sp-empty">
          <span className="sp-empty-icon">◎</span>

          <h3>졸업 요건을 설정해 주세요</h3>

          <p>
            졸업 요건을 입력하면 학점 충족률과
            부족한 학점을 자동으로 확인할 수 있습니다.
          </p>

          <Link
            to="/requirements"
            className="sp-primary"
          >
            졸업 요건 설정하기 →
          </Link>
        </section>
      ) : (
        <>

          <div className="sp-main-grid">

            {/* 전체 학점 충족률 */}

            <section className="sp-card">
              <div className="sp-section-header">
                <div>
                  <h3>전체 졸업 학점</h3>
                  <p>졸업 목표 학점 대비 이수 현황</p>
                </div>
              </div>

              <div className="sp-ring-area">

                <div
                  className="sp-ring"
                  role="img"
                  aria-label={`졸업 학점 충족률 ${creditProgress.percent}%`}
                  style={{
                    background: `conic-gradient(
                      #6366f1 0% ${creditProgress.percent}%,
                      #eef2f7 ${creditProgress.percent}% 100%
                    )`,
                  }}
                >
                  <div className="sp-ring-inner">
                    <strong>
                      {creditProgress.applicable
                        ? `${creditProgress.percent}%`
                        : "-"}
                    </strong>

                    <span>졸업 학점 충족률</span>
                  </div>
                </div>

                <div className="sp-ring-caption">
                 <strong>{totalEarned}</strong>
                  <span> / {totalRequired}학점</span>
                </div>

              </div>

              <div className="sp-credit-details">
                <div>
                  <span className="sp-dot purple" />
                  이수 완료
                  <strong>{totalEarned}학점</strong>
                </div>

                <div>
                  <span className="sp-dot gray" />
                  남은 학점
                  <strong>
                    {creditProgress.shortage}학점
                  </strong>
                </div>

                <div>
                  <span className="sp-dot blue" />
                  졸업 목표
                  <strong>{totalRequired}학점</strong>
                </div>
              </div>

              <Link to="/courses" className="sp-link">
                이수 과목 관리 →
              </Link>

            </section>

            {/* 이수 구분별 충족률 */}

            <section className="sp-card">
              <div className="sp-section-header">
                <div>
                  <h3>이수 구분별 충족 현황</h3>
                  <p>
                    전공 및 교양 학점의 충족률을 확인하세요.
                  </p>
                </div>
              </div>

              <div className="sp-progress-list">
                {req.categories.map((category, index) => (
                  <ProgressItem
                    key={category.id}
                    name={category.name}
                    earned={sumEarnedCredits(
                      courses.value,
                      category.id
                    )}
                    required={category.requiredCredits}
                    color={
                      categoryColors[
                        index % categoryColors.length
                      ]
                    }
                  />
                ))}
              </div>
            </section>

          </div>

          {/* 미충족 요건 */}

          <section className="sp-card">

            <div className="sp-section-header">
              <div>
                <h3>미충족 졸업 요건</h3>
                <p>
                  졸업을 위해 추가로 충족해야 하는 조건입니다.
                </p>
              </div>

              <span
                className={`sp-badge ${
                  graduation.status === "eligible"
                    ? "success"
                    : graduation.status === "ineligible"
                    ? "warning"
                    : "neutral"
                }`}
              >
              {graduation.status === "unknown"
  ? "판정 불가"
  : `${graduation.unmet.length}개 기존 요건 · 필수 과목 ${requiredCourseResult.missingCount}개 미이수 · 기타 조건 ${missingExtraConditions.length}개 미충족`}
</span>
            </div>

            {graduation.status === "eligible" ? (
              <div className="sp-all-complete">
                ✓ 설정된 졸업 요건을 모두 충족했습니다.
              </div>
            ) : graduation.status === "unknown" ? (
              <div className="sp-notice">
                졸업 요건을 확인해 주세요.
              </div>
            ) : (
              <div className="sp-unmet-list">

                {graduation.unmet.map((item, index) => (
                  <div className="sp-unmet-row" key={index}>
                    <span className="sp-unmet-icon">!</span>

                    <span>{item}</span>

                    <span className="sp-unmet-label">
                      미충족
                    </span>
                  </div>
                ))}

              </div>
            )}

          </section>

        </>
      )}

      {/* 평균 평점 / 자격증 / 채플 */}

      <div className="sp-condition-grid">

        <section className="sp-card">
          <div className="sp-section-header">
            <div>
              <h3>평균 평점 현황</h3>
              <p>졸업 최저 평점 충족 여부</p>
            </div>
            <span className="sp-icon purple">↗</span>
          </div>

          <div className="sp-condition-number">
            {gpa === null ? "-" : gpa.toFixed(2)}
            <small>/ {maxGpa}</small>
          </div>

          <div
            className="sp-track"
            role="progressbar"
            aria-label="만점 대비 평균 평점 비율"
            aria-valuenow={gpaPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="sp-fill"
              style={{
                width: `${gpaPercent}%`,
                background: "#6366f1",
              }}
            />
          </div>

          <div className="sp-detail-line">
            <span>졸업 최저 평점</span>

            <strong>
              {req?.minGpa === undefined
                ? "미설정"
                : req.minGpa.toFixed(2)}
            </strong>
          </div>

          <div className="sp-detail-line">
            <span>충족 여부</span>

            <span
              className={`sp-badge ${
                req?.minGpa === undefined || gpa === null
                  ? "neutral"
                  : gpa >= req.minGpa
                  ? "success"
                  : "warning"
              }`}
            >
              {req?.minGpa === undefined
                ? "미설정"
                : gpa === null
                ? "평점 없음"
                : gpa >= req.minGpa
                ? "✓ 충족"
                : "미충족"}
            </span>
          </div>

          <Link to="/goal" className="sp-link">
            목표 성적 관리 →
          </Link>
        </section>

        <section className="sp-card">
          <div className="sp-section-header">
            <div>
              <h3>자격증 취득 현황</h3>
              <p>필수 자격증 취득 조건</p>
            </div>

            <span className="sp-icon orange">◇</span>
          </div>

          {req ? (
            <ProgressItem
              name="필수 자격증"
              earned={acquiredCount}
              required={requiredCertCount}
              unit="개"
              color="#f59e0b"
            />
          ) : (
            <div className="sp-notice">
              취득 자격증 {acquiredCount}개 · 목표 미설정
            </div>
          )}

          <div className="sp-detail-line">
            <span>준비 중인 자격증</span>

            <strong>
              {certificates.value.filter(
                (c) => c.status === "preparing"
              ).length}개
            </strong>
          </div>

          <Link to="/certs" className="sp-link">
            자격증 관리 →
          </Link>
        </section>

       <section
  className="sp-card"
  style={{
    display: chapelEnabled ? undefined : "none",
  }}
>
          <div className="sp-section-header">
            <div>
              <h3>채플 이수 현황</h3>
              <p>필수 채플 이수 학기</p>
            </div>

            <span className="sp-icon green">✓</span>
          </div>

          {req ? (
            <ProgressItem
              name="필수 채플"
              earned={completedChapel}
              required={requiredChapel}
              unit="학기"
              color="#10b981"
            />
          ) : (
            <div className="sp-notice">
              이수 완료 {completedChapel}학기 · 목표 미설정
            </div>
          )}

          <p className="sp-small-note">
            P 성적을 받은 이수 완료 채플만 인정하며,
            동일 학기는 한 번만 인정합니다.
          </p>

          <Link to="/courses" className="sp-link">
            채플 이수 과목 관리 →
          </Link>
        </section>

      </div>

      {/* 졸업인증제 */}

    <section
  className="sp-card"
  style={{
    display: certificationEnabled ? undefined : "none",
  }}
>

        <div className="sp-section-header">
          <div>
            <span className="sp-eyebrow">
              CERTIFICATION
            </span>

            <h3>졸업인증제 현황</h3>

            <p>
              필수 및 선택 영역별 인증점수 충족 현황
            </p>
          </div>

          <Link
            to="/certification"
            className="sp-secondary"
          >
            졸업인증제 관리 →
          </Link>
        </div>

        {certificationResult.enabled ? (
          <>

            <div className="sp-cert-hero">

              <div>
                <span className="sp-cert-preset">
                  {certificationRequirement.preset ===
                  "hannam-mis"
                    ? "한남대학교 경영정보학과"
                    : "직접 설정한 졸업인증제"}
                </span>

                <div className="sp-cert-score">
                  {certificationResult.totalPoints.toLocaleString()}

                  <small>
                    / {certificationResult.requiredTotal.toLocaleString()}점
                  </small>
                </div>

                <p>현재 인정된 졸업인증점수</p>
              </div>

              <span
                className={`sp-badge ${
                  certificationResult.fulfilled
                    ? "success"
                    : "warning"
                }`}
              >
                {certificationResult.fulfilled
                  ? "✓ 인증 요건 충족"
                  : "인증 요건 미충족"}
              </span>

            </div>

            <div className="sp-cert-grid">

              <ProgressItem
                name="필수 영역"
                earned={certificationResult.mandatoryPoints}
                required={
                  certificationRequirement.mandatoryPoints
                }
                unit="점"
                color="#6366f1"
              />

              <ProgressItem
                name="선택 영역"
                earned={certificationResult.optionalPoints}
                required={
                  certificationRequirement.optionalPoints
                }
                unit="점"
                color="#3b82f6"
              />

            </div>

            <div className="sp-cert-detail">

              <div>
                <span>전체 등록 점수</span>

                <strong>
                  {certificationResult.registeredPoints.toLocaleString()}점
                </strong>
              </div>

              <div>
                <span>실제 인정 점수</span>

                <strong className="sp-green">
                  {certificationResult.totalPoints.toLocaleString()}점
                </strong>
              </div>

              <div>
                <span>제외된 점수</span>

                <strong className="sp-orange">
                  {certificationResult.excludedPoints.toLocaleString()}점
                </strong>
              </div>

            </div>

            {certificationResult.excludedPoints > 0 && (
              <div className="sp-notice">
                인정 한도 또는 중복 기준으로 인해{" "}
                {certificationResult.excludedPoints.toLocaleString()}
                점이 제외되었습니다.
              </div>
            )}

            <p className="sp-small-note">
              ※ 총 인증점수가 목표 점수 이상이어도
              필수 영역과 선택 영역의 기준을 각각
              충족해야 합니다.
            </p>

          </>
        ) : (
          <div className="sp-empty">

            <span className="sp-empty-icon">◇</span>

            <h3>졸업인증제 미사용</h3>

            <p>
              현재 졸업인증제 조건은 졸업 가능 여부
              판정에 포함되지 않습니다.
            </p>

            <Link
              to="/certification"
              className="sp-secondary"
            >
              졸업인증제 설정하기 →
            </Link>

          </div>
        )}

      </section>

      {/* 관련 메뉴 */}

      <section className="sp-card">
        <div className="sp-section-header">
          <div>
            <h3>졸업 준비 바로가기</h3>
            <p>부족한 졸업 요건을 관리해 보세요.</p>
          </div>
        </div>

        <div className="sp-shortcut-grid">

          {[
            {
              icon: "▤",
              title: "이수 과목",
              description: "과목 및 성적 관리",
              path: "/courses",
            },
            {
              icon: "◎",
              title: "졸업 요건",
              description: "졸업 기준 수정",
              path: "/requirements",
            },
            {
              icon: "↗",
              title: "목표 성적",
              description: "필요 평점 계산",
              path: "/goal",
            },
            {
              icon: "◇",
              title: "자격증",
              description: "자격증 취득 관리",
              path: "/certs",
            },
          ].map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="sp-shortcut"
            >
              <span className="sp-icon purple">
                {item.icon}
              </span>

              <strong>{item.title}</strong>

              <small>{item.description}</small>

              <span className="sp-shortcut-arrow">→</span>
            </Link>
          ))}

        </div>
      </section>

      <footer className="sp-footer">
        ※ 입력한 과목과 졸업 요건을 기준으로 계산한
        참고용 결과입니다. 실제 졸업 가능 여부는
        반드시 소속 대학에 확인해 주세요.
      </footer>

    </div>
  );
}