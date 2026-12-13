import PremiumGate from "../components/PremiumGate";
import { useState } from "react";
import { checkRequiredCourses } from "../utils/requiredCourses";
import { getTransferCredits } from "../utils/transferCredits";
import { Link } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import { GRADE_MAX } from "../data/grades";
import {
  calcGpa,
  calcSemesterGpa,
  sumEarnedCredits,
  calcProgress,
} from "../utils/calc";
import {
  countChapelSemesters,
  evaluateGraduation,
} from "../utils/graduation";
import { calcCertification } from "../utils/certification";
import { todayKST, diffDays } from "../utils/date";

import type {
  Course,
  Requirement,
  Goal,
  Certificate,
  Schedule,
  Settings,
  CertificationData,
  Term,
} from "../types";

import "./HomePage.css";

const TERM_ORDER: Term[] = [
  "1학기",
  "여름",
  "2학기",
  "겨울",
];

const ICONS: Record<string, string> = {
  chart:
    "M3 3v18h18 M7 14l4-4 4 3 6-8",
  graduation:
    "M2 9l10-5 10 5-10 5z M6 11v7c4 3 8 3 12 0v-7 M22 9v7",
  award:
    "M12 16a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M8 15l-2 7 6-3 6 3-2-7 M9 9l2 2 4-4",
  calendar:
    "M3 5h18v16H3z M8 2v6 M16 2v6 M3 10h18 M7 14h2 M12 14h2 M7 18h2",
  book:
    "M4 3h16v18H6a2 2 0 0 1-2-2z M4 17h16 M8 7h8 M8 11h6",
  target:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  clipboard:
    "M9 3H5v18h14V3h-4 M9 2h6v4H9z M8 11l2 2 5-5 M8 17h8",
  check:
    "M5 12l4 4L19 6",
  clock:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M9 2h6l1 3 3 1 3 5-2 3v4l-5 3-3-1-3 1-5-3v-4l-2-3 3-5 3-1z",
  compass:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M16 8l-3 5-5 3 3-5z",
  arrow:
    "M4 12h16 M14 6l6 6-6 6",
};

function Icon({
  name,
  size = 20,
}: {
  name: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[name] ?? ICONS.compass} />
    </svg>
  );
}

const SHORTCUTS = [
  {
    path: "/courses",
    icon: "book",
    title: "이수 과목",
    description: "수강 과목과 성적 관리",
  },
  {
    path: "/requirements",
    icon: "clipboard",
    title: "졸업 요건 설정",
    description: "나의 졸업 기준 설정",
  },
  {
    path: "/status",
    icon: "graduation",
    title: "졸업 현황",
    description: "졸업 조건 충족 여부 확인",
  },
  {
    path: "/goal",
    icon: "target",
    title: "목표 성적",
    description: "목표 달성 필요 평점 계산",
  },
  {
    path: "/certs",
    icon: "award",
    title: "자격증",
    description: "취득 자격증과 시험일 관리",
  },
  {
    path: "/certification",
    icon: "check",
    title: "졸업인증제",
    description: "인증 활동 및 점수 관리",
  },
  {
    path: "/calendar",
    icon: "calendar",
    title: "캘린더·일정",
    description: "시험과 과제 일정 관리",
  },
  {
    path: "/settings",
    icon: "settings",
    title: "설정·데이터",
    description: "성적 체계 및 데이터 설정",
  },
];

const SCHEDULE_LABELS = {
  exam: "시험",
  assignment: "과제",
  other: "기타",
};

const SCHEDULE_COLORS = {
  exam: "#9333ea",
  assignment: "#2563eb",
  other: "#059669",
};

function ProgressBar({
  value,
  color = "#6366f1",
}: {
  value: number;
  color?: string;
}) {
  const percent = Math.max(0, Math.min(100, value));

  return (
    <div
      className="gc-progress-track"
      role="progressbar"
      aria-label="진행률"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="gc-progress-fill"
        style={{
          width: `${percent}%`,
          backgroundColor: color,
        }}
      />
    </div>
  );
}

function RequirementProgress({
  title,
  current,
  required,
  unit,
  color = "#6366f1",
}: {
  title: string;
  current: number;
  required: number;
  unit: string;
  color?: string;
}) {
  const progress = calcProgress(current, required);

  return (
    <div className="gc-category">
      <div className="gc-between">
        <strong>{title}</strong>
        <span>
          {current} / {required}
          {unit}
        </span>
      </div>

      {progress.applicable && (
        <ProgressBar
          value={progress.percent}
          color={
            progress.shortage === 0
              ? "#16a34a"
              : color
          }
        />
      )}

      <div className="gc-between gc-progress-caption">
        <span>
          {!progress.applicable
            ? "필수 기준 없음"
            : progress.shortage === 0
            ? "요건 충족"
            : `${progress.shortage}${unit} 추가 필요`}
        </span>

        {progress.applicable && (
          <strong>{progress.percent}%</strong>
        )}
      </div>
    </div>
  );
}

function getDDay(date: string) {
  const diff = diffDays(todayKST(), date);

  if (diff === 0) return "D-Day";
  if (diff > 0) return `D-${diff}`;

  return `D+${Math.abs(diff)}`;
}

export default function HomePage() {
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

  const settings =
    useLocalStorage<Settings | null>(
      STORAGE_KEYS.settings,
      null
    );

  const certification =
    useLocalStorage<CertificationData | null>(
      STORAGE_KEYS.certification,
      null
    );

  const today = todayKST();
  const chapelEnabled =
  settings.value?.features?.chapel !== false;

const certificationFeatureEnabled =
  settings.value?.features?.certification !== false;

const certificatesEnabled =
  settings.value?.features?.certificates !== false;

const calendarEnabled =
  settings.value?.features?.calendar !== false;

  const scale = settings.value?.gradeScale ?? 4.5;
  const maxGpa = GRADE_MAX[scale];

  const currentGpa = calcGpa(
    courses.value,
    scale
  );

  const targetGpa = goal.value.targetGpa;

  const targetAchieved =
    currentGpa !== null &&
    targetGpa !== undefined &&
    currentGpa >= targetGpa;

 const earnedCredits =
  sumEarnedCredits(courses.value) +
  getTransferCredits(settings.value?.profile);

  const requiredCredits =
    requirement.value?.totalCredits ?? 0;

  const creditProgress = calcProgress(
    earnedCredits,
    requiredCredits
  );

  const acquiredCertificates =
    certificates.value.filter(
      (item) => item.status === "acquired"
    );

  const preparingCertificates =
    certificates.value.filter(
      (item) => item.status === "preparing"
    );

  const chapelCount = countChapelSemesters(
    courses.value
  );

  const requiredChapel =
    requirement.value?.requiredChapelSemesters ?? 0;

  const certificationEnabled =
  certificationFeatureEnabled &&
  (certification.value?.requirement.enabled ?? false);

const certificationResult =
  certification.value && certificationEnabled
    ? calcCertification(certification.value)
    : null;

const effectiveRequirement = requirement.value
  ? {
      ...requirement.value,
      requiredChapelSemesters: chapelEnabled
        ? requirement.value.requiredChapelSemesters
        : 0,
    }
  : null;

const effectiveCertification = certification.value
  ? {
      ...certification.value,
      requirement: {
        ...certification.value.requirement,
        enabled: certificationEnabled,
      },
    }
  : undefined;

const graduationResult = effectiveRequirement
  ? evaluateGraduation(
  courses.value,
  effectiveRequirement,
  certificates.value,
  scale,
  effectiveCertification,
  settings.value?.profile
)
  : null;
const requiredCourseResult = checkRequiredCourses(
  courses.value,
  requirement.value?.requiredCourseNames ?? []
);
const extraConditions =
  requirement.value?.extraConditions ?? [];

const missingExtraConditions =
  extraConditions.filter((item) => !item.done);
const graduationStatus =
  graduationResult?.status ?? "unknown";
  const graduationLabel =
    graduationStatus === "eligible"
      ? "졸업 요건 충족"
      : graduationStatus === "ineligible"
      ? "추가 이수 필요"
      : "졸업 요건 확인 필요";

  // 학기별 평균 평점 계산

  const semesters = Array.from(
    new Map(
      courses.value
        .filter(
          (course) => course.status === "completed"
        )
        .map((course) => [
          `${course.year}-${course.term}`,
          {
            year: course.year,
            term: course.term,
          },
        ])
    ).values()
  ).sort(
    (a, b) =>
      a.year - b.year ||
      TERM_ORDER.indexOf(a.term) -
        TERM_ORDER.indexOf(b.term)
  );

  const semesterGpas = semesters
    .map((semester) => ({
      ...semester,
      gpa: calcSemesterGpa(
        courses.value,
        scale,
        semester.year,
        semester.term
      ),
    }))
    .filter(
      (
        semester
      ): semester is {
        year: number;
        term: Term;
        gpa: number;
      } => semester.gpa !== null
    );

  // 자격증 시험 일정 자동 연동

  const certificateSchedules: Schedule[] =
    certificates.value
      .filter(
        (item) =>
          item.examDate &&
          item.status === "preparing"
      )
      .map((item) => ({
        id: `certificate-${item.id}`,
        title: `${item.name} 시험`,
        type: "exam",
        date: item.examDate!,
        allDay: true,
        done: false,
        subject: "자격증",
      }));

  const allSchedules = [
    ...schedules.value,
    ...certificateSchedules,
  ];

  const upcomingSchedules = allSchedules
    .filter(
      (item) =>
        !item.done &&
        (item.endDate || item.date) >= today
    )
    .sort((a, b) =>
      a.date.localeCompare(b.date)
    );

  const overdueCount = allSchedules.filter(
    (item) =>
      !item.done &&
      (item.endDate || item.date) < today
  ).length;

  const completedSchedules =
    schedules.value.filter(
      (item) => item.done
    ).length;

  // 그래프 좌표 계산

  const chartWidth = Math.max(
    540,
    semesterGpas.length * 100 + 100
  );

  const chartHeight = 245;
  const chartLeft = 44;
  const chartRight = 50;
  const chartTop = 28;
  const chartBottom = 44;

  const plotWidth =
    chartWidth - chartLeft - chartRight;

  const plotHeight =
    chartHeight - chartTop - chartBottom;

  const baseline = chartTop + plotHeight;

  const points = semesterGpas.map(
    (semester, index) => ({
      ...semester,
      x:
        semesterGpas.length === 1
          ? chartLeft + plotWidth / 2
          : chartLeft +
            (index / (semesterGpas.length - 1)) *
              plotWidth,
      y:
        chartTop +
        (1 - semester.gpa / maxGpa) *
          plotHeight,
    })
  );

  const linePoints = points
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

  const areaPoints =
    points.length > 1
      ? `${points[0].x},${baseline} ${linePoints} ${
          points[points.length - 1].x
        },${baseline}`
      : "";

  const validTarget =
    targetGpa !== undefined &&
    targetGpa > 0 &&
    targetGpa <= maxGpa;
const missingCreditCategories = (
  requirement.value?.categories ?? []
)
  .map((category) => {
    const earned = sumEarnedCredits(
      courses.value,
      category.id
    );

    return {
      id: category.id,
      name: category.name,
      shortage: Math.max(
        0,
        category.requiredCredits - earned
      ),
    };
  })
  .filter((category) => category.shortage > 0)
  .sort((a, b) => b.shortage - a.shortage);
  const [remainingSemesters, setRemainingSemesters] =
  useState(4);

const remainingCredits = Math.max(
  0,
  requiredCredits - earnedCredits
);

const recommendedCredits = Math.ceil(
  remainingCredits / remainingSemesters
);
const graduationRisks = [
  {
    title: "총 졸업학점 부족",
    description: `${remainingCredits}학점 추가 이수가 필요합니다.`,
    active: requiredCredits > 0 && remainingCredits > 0,
    level: "warning",
    path: "/courses",
  },
  {
    title: "영역별 이수 학점 부족",
    description: missingCreditCategories
      .map((category) =>
        `${category.name} ${category.shortage}학점`
      )
      .join(", "),
    active: missingCreditCategories.length > 0,
    level: "warning",
    path: "/status",
  },
  {
    title: "필수 과목 미이수",
    description: requiredCourseResult.missing.join(", "),
    active: requiredCourseResult.missing.length > 0,
    level: "danger",
    path: "/courses",
  },
  {
    title: "학기당 이수 부담",
    description: `남은 학기마다 평균 ${recommendedCredits}학점 이수가 필요합니다.`,
    active: recommendedCredits > 18,
    level: "danger",
    path: "/requirements",
  },
].filter((risk) => risk.active);
  const storageError = [
    courses.error,
    requirement.error,
    goal.error,
    certificates.error,
    schedules.error,
    settings.error,
    certification.error,
  ].some(Boolean);

  return (
  <div className="gc-dashboard">

    {requiredCourseResult.total > 0 && (
      <section
        style={{
          padding: "24px",
          marginBottom: "20px",
          border: "1px solid #e5e7eb",
          borderRadius: "16px",
        }}
      >
        <h3>필수 과목 이수 현황</h3>

        <strong
          style={{
            fontSize: "28px",
            color: "#6366f1",
          }}
        >
          {requiredCourseResult.completedCount}
          {" / "}
          {requiredCourseResult.total}
        </strong>

        <p>
          {requiredCourseResult.satisfied
            ? "등록된 필수 과목을 모두 이수했습니다."
            : `아직 ${requiredCourseResult.missingCount}개의 필수 과목이 남아 있습니다.`}
        </p>

        {!requiredCourseResult.satisfied && (
          <p>
            미이수 과목:{" "}
            {requiredCourseResult.missing.join(", ")}
          </p>
        )}
      </section>
    )}
{extraConditions.length > 0 && (
  <section
    style={{
      padding: "24px",
      marginBottom: "20px",
      border: "1px solid #e5e7eb",
      borderRadius: "16px",
    }}
  >
    <h3>기타 졸업 조건</h3>

    <strong
      style={{
        fontSize: "28px",
        color: "#6366f1",
      }}
    >
      {extraConditions.length -
        missingExtraConditions.length}
      {" / "}
      {extraConditions.length}
    </strong>

    <p>
      {missingExtraConditions.length === 0
        ? "등록된 기타 졸업 조건을 모두 충족했습니다."
        : `아직 ${missingExtraConditions.length}개의 졸업 조건이 남아 있습니다.`}
    </p>

    {missingExtraConditions.map((item) => (
      <p key={item.id}>
        ○ {item.name}
      </p>
    ))}
  </section>
)}
{graduationResult?.status === "eligible" && (
  <div
    style={{
      padding: "16px 20px",
      marginBottom: "16px",
      borderRadius: "12px",
      background: "#f0fdf4",
      border: "1px solid #bbf7d0",
      color: "#166534",
      fontSize: "14px",
      lineHeight: 1.7,
    }}
  >
    <strong>등록된 졸업요건 충족</strong>
    <p style={{ margin: "6px 0 0" }}>
      현재 등록된 졸업요건을 모두 충족했습니다.
      최종 졸업 가능 여부는 대학의 공식 졸업사정
      결과를 확인해 주세요.
    </p>
  </div>
)}
    {/* 상단 배너 */}

    <section className="gc-hero">
        <div className="gc-hero-content">
          <span className="gc-brand">
            YOUR ACADEMIC JOURNEY
          </span>

          <h1>
            나의 졸업 대시보드
          </h1>

          <p>
            학점, 성적, 졸업요건을 확인하고
나에게 필요한 다음 학업 계획을 세워보세요.
          </p>
        </div>

        <div className="gc-hero-art">
          <svg
            viewBox="0 0 160 160"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="80"
              cy="80"
              r="69"
              stroke="white"
              strokeOpacity=".12"
            />

            <circle
              cx="80"
              cy="80"
              r="53"
              fill="white"
              fillOpacity=".08"
              stroke="white"
              strokeOpacity=".25"
            />

            <circle
              cx="80"
              cy="80"
              r="39"
              stroke="white"
              strokeOpacity=".6"
              strokeWidth="2"
            />

            <path
              d="M102 58L89 89L58 102L71 71Z"
              fill="#c7d2fe"
            />

            <path
              d="M102 58L89 89L71 71Z"
              fill="white"
            />

            <circle
              cx="80"
              cy="80"
              r="4"
              fill="#4f46e5"
            />

            <path
              d="M80 34V42M80 118V126M34 80H42M118 80H126"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </section>

      {storageError && (
        <div className="gc-warning">
          일부 저장 데이터를 불러오지 못했습니다.
          설정 및 데이터 상태를 확인해 주세요.
        </div>
      )}

      {!requirement.value && (
        <div className="gc-warning">
          아직 졸업 요건이 설정되지 않았습니다.
          {" "}
          <Link to="/requirements">
            졸업 요건 설정하기 →
          </Link>
        </div>
      )}

      {/* 핵심 지표 */}
<section className="gc-main-progress">
  <div className="gc-main-progress-header">
    <div>
      <span className="gc-section-label">
        GRADUATION PROGRESS
      </span>
      <h2>나의 졸업학점 진행률</h2>
    </div>

    <Link to="/status" className="gc-detail-link">
      상세 현황 →
    </Link>
  </div>

  {requiredCredits > 0 ? (
    <>
      <div className="gc-progress-overview">
        <div className="gc-progress-ring">
          <svg viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="#e0e7ff"
              strokeWidth="10"
            />
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="#4f46e5"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${Math.min(100, creditProgress.percent) * 3.14159} 314.159`}
              transform="rotate(-90 60 60)"
            />
          </svg>

          <div className="gc-ring-label">
            <strong>{creditProgress.percent}%</strong>
            <span>학점 달성률</span>
          </div>
        </div>

        <div className="gc-progress-info">
          <h3>
            {earnedCredits >= requiredCredits
              ? "총 졸업학점을 충족했어요!"
              : `졸업까지 ${Math.max(
                  0,
                  requiredCredits - earnedCredits
                )}학점 남았어요`}
          </h3>

          <p>
            현재까지의 이수 학점을 확인하고
            남은 학업 계획을 세워보세요.
          </p>

          <div className="gc-progress-stats">
            <div>
              <span>이수 학점</span>
              <strong>{earnedCredits}</strong>
            </div>

            <div>
              <span>필요 학점</span>
              <strong>{requiredCredits}</strong>
            </div>

            <div>
              <span>부족 학점</span>
              <strong>
                {Math.max(
                  0,
                  requiredCredits - earnedCredits
                )}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </>
  ) : (
    <div className="gc-progress-empty">
      <h3>아직 졸업요건이 설정되지 않았어요.</h3>
      <p>졸업요건을 설정하면 학점 진행률을 확인할 수 있어요.</p>
      <Link to="/requirements">
        졸업요건 설정하기 →
      </Link>
    </div>
  )}
</section>
<section className="gc-action-section">
  <div className="gc-action-heading">
    <h2>지금 해야 할 일</h2>
    <p>나의 학업 현황에 따른 추천 행동</p>
  </div>

  <div className="gc-action-grid">
    <Link
      to={requiredCredits > 0 ? "/courses" : "/requirements"}
      className="gc-action-card"
    >
      <span className="gc-action-tag">학점 관리</span>

      <strong>
        {requiredCredits <= 0
          ? "졸업요건 먼저 설정하기"
          : earnedCredits < requiredCredits
          ? "부족한 학점 채우기"
          : "이수 과목 확인하기"}
      </strong>

      <p>
        {requiredCredits <= 0
          ? "나에게 맞는 졸업 기준을 설정하세요."
          : earnedCredits < requiredCredits
          ? `${requiredCredits - earnedCredits}학점의 추가 이수가 필요해요.`
          : "등록한 과목과 학점을 확인하세요."}
      </p>

      <span className="gc-action-arrow">→</span>
    </Link>

    <Link to="/goal" className="gc-action-card">
      <span className="gc-action-tag">성적 관리</span>

      <strong>
        {targetGpa === undefined
          ? "목표 평점 설정하기"
          : currentGpa === null
          ? "현재 성적 등록하기"
          : currentGpa >= targetGpa
          ? "목표 평점 유지하기"
          : "목표 평점 달성하기"}
      </strong>

      <p>
        {targetGpa === undefined
          ? "원하는 졸업 평점을 설정해 보세요."
          : `목표 평점 ${targetGpa.toFixed(2)}점`}
      </p>

      <span className="gc-action-arrow">→</span>
    </Link>

    <Link to="/status" className="gc-action-card">
      <span className="gc-action-tag">졸업 관리</span>

      <strong>졸업요건 점검하기</strong>

      <p>
        학점 외 필수 졸업 조건도 확인하세요.
      </p>

      <span className="gc-action-arrow">→</span>
    </Link>
  </div>
</section>
      <div className="gc-summary-grid">

        <section className="gc-card gc-metric">
          <div className="gc-metric-heading">
            <div className="gc-icon-box purple">
              <Icon name="chart" />
            </div>

            <span>현재 평균 평점</span>
          </div>

          <div className="gc-big-number">
            {currentGpa === null
              ? "-"
              : currentGpa.toFixed(2)}
            <small> / {maxGpa}</small>
          </div>

          <ProgressBar
            value={
              currentGpa === null
                ? 0
                : (currentGpa / maxGpa) * 100
            }
          />

          <div className="gc-metric-detail">
            <span>
              목표:{" "}
              {targetGpa === undefined
                ? "미설정"
                : targetGpa.toFixed(2)}
            </span>

            {targetGpa !== undefined &&
              currentGpa !== null && (
                <span
                  className={`gc-pill ${
                    targetAchieved
                      ? "gc-pill-success"
                      : "gc-pill-neutral"
                  }`}
                >
                  {targetAchieved
                    ? "현재 목표 충족"
                    : "목표 진행 중"}
                </span>
              )}
          </div>

          <Link className="gc-link" to="/goal">
            목표 성적 관리
            <Icon name="arrow" size={14} />
          </Link>
        </section>

        

<section
  className="gc-card gc-metric"
  style={{
    display: certificatesEnabled ? undefined : "none",
  }}
>
          <div className="gc-metric-heading">
            <div className="gc-icon-box orange">
              <Icon name="award" />
            </div>
            <span>취득 자격증</span>
          </div>

          <div className="gc-big-number">
            {acquiredCertificates.length}
            <small>개</small>
          </div>

          <p className="gc-muted">
            준비 중 {preparingCertificates.length}개
          </p>

          <p className="gc-muted">
            목표 취득:{" "}
            {requirement.value?.requiredCertCount ??
              "미설정"}
          </p>

          <Link className="gc-link" to="/certs">
            자격증 관리
            <Icon name="arrow" size={14} />
          </Link>
        </section>

<section
  className="gc-card gc-metric"
  style={{
    display: calendarEnabled ? undefined : "none",
  }}
>
          <div className="gc-metric-heading">
            <div className="gc-icon-box green">
              <Icon name="calendar" />
            </div>
            <span>다가오는 일정</span>
          </div>

          <div className="gc-big-number">
            {upcomingSchedules.length}
            <small>개</small>
          </div>

          <p className="gc-muted">
            완료한 개인 일정 {completedSchedules}개
          </p>

          <p
            className={
              overdueCount > 0
                ? "gc-danger"
                : "gc-muted"
            }
          >
            기한 지난 일정 {overdueCount}개
          </p>

          <Link className="gc-link" to="/calendar">
            일정 관리
            <Icon name="arrow" size={14} />
          </Link>
        </section>
      </div>

      {/* 졸업 가능 여부 */}

      <section
        className={`gc-status-banner gc-status-${graduationStatus}`}
      >
        <div className="gc-status-icon">
          <Icon
            name={
              graduationStatus === "eligible"
                ? "check"
                : "graduation"
            }
            size={25}
          />
        </div>

        <div className="gc-status-content">
          <span>나의 졸업 가능 여부</span>
          <h2>{graduationLabel}</h2>

          <p>
            등록된 이수 과목과 졸업 요건을
            기준으로 계산한 결과입니다.
          </p>
        </div>

        <Link className="gc-button" to="/status">
          상세 현황 보기
          <Icon name="arrow" size={15} />
        </Link>
      </section>

      {/* 그래프와 학점 현황 */}
      <PremiumGate
  title="졸업 위험 요소 정밀 진단"
  description="졸업을 방해하는 위험 요소를 분석하고 우선적으로 해결해야 할 항목을 확인하세요."
>
      <section className="gc-card gc-risk-section">
  <div className="gc-risk-header">
    <div>
      <h2>졸업 위험 요소 진단</h2>
      <p className="gc-muted">
        현재 등록된 학업 정보를 바탕으로
        졸업 준비 상태를 분석합니다.
      </p>
    </div>

    {requiredCredits > 0 && (
      <span
        className={`gc-risk-count ${
          graduationRisks.length === 0
            ? "safe"
            : "warning"
        }`}
      >
        {graduationRisks.length === 0
          ? "이상 없음"
          : `${graduationRisks.length}개 관리 필요`}
      </span>
    )}
  </div>

  {requiredCredits <= 0 ? (
    <div className="gc-risk-empty">
      <p>정확한 분석을 위해 졸업요건을 설정해 주세요.</p>
      <Link to="/requirements">
        졸업요건 설정하기 →
      </Link>
    </div>
  ) : graduationRisks.length === 0 ? (
    <div className="gc-risk-safe">
      <strong>현재 학점 및 필수 과목 위험 요소 없음</strong>
      <p>
        자격증, 졸업인증 등 기타 졸업요건도
        확인해 주세요.
      </p>
    </div>
  ) : (
    <div className="gc-risk-list">
      {graduationRisks.map((risk) => (
        <Link
          to={risk.path}
          key={risk.title}
          className={`gc-risk-item ${risk.level}`}
        >
          <div className="gc-risk-content">
            <span className="gc-risk-label">
              {risk.level === "danger"
                ? "우선 관리"
                : "관리 필요"}
            </span>

            <strong>{risk.title}</strong>
            <p>{risk.description}</p>
          </div>

                   <span className="gc-risk-arrow">→</span>
        </Link>
      ))}
    </div>
  )}
</section>
</PremiumGate>

<PremiumGate
  title="맞춤형 학업 전략"
  description="나의 이수 학점과 졸업요건을 분석하여 부족한 학점과 필수 과목을 확인하세요."
>
<section className="gc-card gc-study-plan">
  <h2>맞춤형 학업 계획</h2>
  <p className="gc-muted">
    현재 학업 데이터를 기반으로 분석한
    우선 관리 항목입니다.
  </p>

  {!requirement.value ? (
    <p>졸업요건을 먼저 설정해 주세요.</p>
  ) : (
    <>
      {missingCreditCategories.map((category) => (
        <div
          className="gc-study-item"
          key={category.id}
        >
          <div>
            <strong>{category.name}</strong>
            <p>
              {category.shortage}학점 추가 이수 필요
            </p>
          </div>
          <Link to="/courses">과목 관리 →</Link>
        </div>
      ))}

      {requiredCourseResult.missing.map((name) => (
        <div className="gc-study-item" key={name}>
          <div>
            <strong>{name}</strong>
            <p>필수 과목 미이수</p>
          </div>
          <Link to="/courses">이수 관리 →</Link>
        </div>
      ))}

      {missingCreditCategories.length === 0 &&
        requiredCourseResult.missing.length === 0 && (
          <p>등록된 영역별 학점 및 필수 과목 요건을 충족했습니다.</p>
        )}
    </>
  )}
</section>
</PremiumGate>
      <div className="gc-analysis-grid">

        <section className="gc-card">
          <div className="gc-section-heading">
            <div>
              <h2>학기별 평균 평점</h2>
              <p className="gc-muted">
                나의 성적 변화와 목표 평점
              </p>
            </div>

            <Link className="gc-link" to="/courses">
              성적 관리 →
            </Link>
          </div>

          {points.length === 0 ? (
            <div className="gc-empty">
              <Icon name="chart" size={36} />
              <p>아직 등록된 성적이 없습니다.</p>
              <Link to="/courses">
                이수 과목 등록하기 →
              </Link>
            </div>
          ) : (
            <>
              <div className="gc-chart-legend">
                <span>
                  <i className="gc-legend-line" />
                  학기별 평점
                </span>

                {validTarget && (
                  <span>
                    <i className="gc-legend-target" />
                    목표 {targetGpa.toFixed(2)}
                  </span>
                )}
              </div>

              <div className="gc-chart-scroll">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  style={{
                    width: "100%",
                    minWidth: chartWidth,
                  }}
                  role="img"
                  aria-label="학기별 평균 평점 변화 그래프"
                >
                  <defs>
                    <linearGradient
                      id="gc-chart-gradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#6366f1"
                        stopOpacity=".2"
                      />
                      <stop
                        offset="100%"
                        stopColor="#6366f1"
                        stopOpacity=".01"
                      />
                    </linearGradient>
                  </defs>

                  {[0, 1, 2, 3, 4].map((index) => {
                    const value =
                      maxGpa -
                      (index * maxGpa) / 4;

                    const y =
                      chartTop +
                      (index / 4) * plotHeight;

                    return (
                      <g key={index}>
                        <line
                          x1={chartLeft}
                          x2={chartWidth - chartRight}
                          y1={y}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeDasharray="4 4"
                        />

                        <text
                          x={chartLeft - 10}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="11"
                          fill="#94a3b8"
                        >
                          {value.toFixed(1)}
                        </text>
                      </g>
                    );
                  })}

                  {areaPoints && (
                    <polygon
                      points={areaPoints}
                      fill="url(#gc-chart-gradient)"
                    />
                  )}

                  {validTarget && (
                    <line
                      x1={chartLeft}
                      x2={chartWidth - chartRight}
                      y1={
                        chartTop +
                        (1 - targetGpa / maxGpa) *
                          plotHeight
                      }
                      y2={
                        chartTop +
                        (1 - targetGpa / maxGpa) *
                          plotHeight
                      }
                      stroke="#f59e0b"
                      strokeWidth="1.8"
                      strokeDasharray="6 5"
                    />
                  )}

                  {points.length > 1 && (
                    <polyline
                      points={linePoints}
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {points.map((point) => (
                    <g
                      key={`${point.year}-${point.term}`}
                    >
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r="5.5"
                        fill="#6366f1"
                        stroke="white"
                        strokeWidth="2"
                      />

                      <text
                        x={point.x}
                        y={point.y - 13}
                        textAnchor="middle"
                        fill="#4338ca"
                        fontSize="12"
                        fontWeight="bold"
                      >
                        {point.gpa.toFixed(2)}
                      </text>

                      <text
                        x={point.x}
                        y={chartHeight - 16}
                        textAnchor="middle"
                        fill="#64748b"
                        fontSize="11"
                      >
                        {point.year} {point.term}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </>
          )}
        </section>
<PremiumGate
  title="학기별 맞춤 졸업 로드맵"
  description="남은 학기와 필요 학점을 분석하여 효율적인 학기별 이수 계획을 설계하세요."
>
<section className="gc-card gc-semester-plan">
  <h2>남은 학기별 학업 계획</h2>

  <p className="gc-muted">
    남은 학기를 선택하고 권장 이수 학점을 확인하세요.
  </p>

  {requiredCredits > 0 ? (
    <>
      <div className="gc-semester-select">
        <label htmlFor="remaining-semesters">
          남은 학기 수
        </label>

        <select
          id="remaining-semesters"
          value={remainingSemesters}
          onChange={(e) =>
            setRemainingSemesters(Number(e.target.value))
          }
        >
          {Array.from({ length: 8 }, (_, i) => i + 1).map(
            (count) => (
              <option key={count} value={count}>
                {count}학기
              </option>
            )
          )}
        </select>
      </div>

      <div className="gc-semester-result">
        <span>학기당 권장 이수 학점</span>
        <strong>{recommendedCredits}학점</strong>

        <p>
          남은 {remainingCredits}학점을
          {" "}{remainingSemesters}학기에 나누어
          이수하는 계획입니다.
        </p>
      </div>

      {recommendedCredits > 18 && (
        <div className="gc-plan-warning">
          학기당 필요한 학점이 많습니다.
          학교의 최대 수강 가능 학점과
          계절학기 활용 여부를 확인하세요.
        </div>
      )}

      <div className="gc-semester-list">
        {Array.from(
          { length: remainingSemesters },
          (_, i) => {
            const credits =
              Math.floor(
                remainingCredits / remainingSemesters
              ) +
              (i < remainingCredits % remainingSemesters
                ? 1
                : 0);

            return (
              <div className="gc-semester-row" key={i}>
                <span>남은 {i + 1}번째 학기</span>
                <strong>{credits}학점</strong>
              </div>
            );
          }
        )}
      </div>

      <p className="gc-muted">
        ※ 총 졸업학점을 기준으로 계산한 참고용 계획입니다.
        필수 과목과 영역별 졸업요건은 별도로 확인해야 합니다.
      </p>
    </>
  ) : (
    <Link to="/requirements">
      졸업요건 먼저 설정하기 →
    </Link>
  )}
</section>
</PremiumGate>
        <section className="gc-card">
          <div className="gc-section-heading">
            <div>
              <h2>구분별 학점 이수 현황</h2>
              <p className="gc-muted">
                영역별 졸업 학점 진행률
              </p>
            </div>

            <Link className="gc-link" to="/status">
              상세 보기 →
            </Link>
          </div>

          {!requirement.value?.categories.length ? (
            <div className="gc-empty">
              <p>졸업 요건을 먼저 설정해 주세요.</p>
              <Link to="/requirements">
                요건 설정하기 →
              </Link>
            </div>
          ) : (
            requirement.value.categories.map(
              (category) => (
                <RequirementProgress
                  key={category.id}
                  title={category.name}
                  current={sumEarnedCredits(
                    courses.value,
                    category.id
                  )}
                  required={category.requiredCredits}
                  unit="학점"
                />
              )
            )
          )}
        </section>
      </div>

      {/* 추가 졸업 요건 및 일정 */}

      <div className="gc-two-columns">

        <section className="gc-card">
          <div className="gc-section-heading">
            <div>
              <h2>추가 졸업 요건</h2>
              <p className="gc-muted">
                학점 외 필수 졸업 조건
              </p>
            </div>
          </div>

  {chapelEnabled && (
  <RequirementProgress
    title="채플 이수 현황"
    current={chapelCount}
    required={requiredChapel}
    unit="학기"
    color="#0891b2"
  />
)}

{certificationFeatureEnabled && (
  certificationResult &&
  certification.value ? (
            <>
              <RequirementProgress
                title="필수 졸업인증점수"
                current={
                  certificationResult.mandatoryPoints
                }
                required={
                  certification.value.requirement
                    .mandatoryPoints
                }
                unit="점"
              />

              <RequirementProgress
                title="선택 졸업인증점수"
                current={
                  certificationResult.optionalPoints
                }
                required={
                  certification.value.requirement
                    .optionalPoints
                }
                unit="점"
              />

              <div className="gc-certification-note">
                <div className="gc-between">
                  <span>등록 인증 활동</span>
                  <strong>
                    {certification.value.activities.length}개
                  </strong>
                </div>

                <div className="gc-between">
                  <span>총 인정 점수</span>
                  <strong>
                    {certificationResult.totalPoints}점
                  </strong>
                </div>

                <div className="gc-between">
                  <span>제외된 점수</span>
                  <strong>
                    {certificationResult.excludedPoints}점
                  </strong>
                </div>

                <Link
                  className="gc-link"
                  to="/certification"
                >
                  졸업인증 활동 관리 →
                </Link>
              </div>
            </>
          ) : (
            <div className="gc-category">
              <div className="gc-between">
                <strong>졸업인증제</strong>
                <span className="gc-pill gc-pill-neutral">
                  미사용
                </span>
              </div>

              <p className="gc-muted">
                졸업인증제 사용 여부와 목표 점수를
                설정할 수 있습니다.
              </p>

              <Link
                className="gc-link"
                to="/certification"
              >
                졸업인증제 설정 →
              </Link>
            </div>
          ))}

  {certificatesEnabled && (
  <>
    <RequirementProgress
      title="자격증 취득 현황"
      current={acquiredCertificates.length}
      required={
        requirement.value?.requiredCertCount ?? 0
      }
      unit="개"
      color="#d97706"
    />

    <Link className="gc-link" to="/certs">
      자격증 관리 →
    </Link>
  </>
)}
        </section>

        {/* 다가오는 일정 */}

<section
  className="gc-card"
  style={{
    display: calendarEnabled ? undefined : "none",
  }}
>
          <div className="gc-section-heading">
            <div>
              <h2>다가오는 일정</h2>
              <p className="gc-muted">
                놓치지 말아야 할 주요 일정
              </p>
            </div>

            <Link
              className="gc-button"
              to="/calendar"
            >
              캘린더 보기
            </Link>
          </div>

          {upcomingSchedules.length === 0 ? (
            <div className="gc-empty">
              <Icon name="calendar" size={36} />
              <p>다가오는 일정이 없습니다.</p>

              <Link to="/calendar">
                새로운 일정 등록하기 →
              </Link>
            </div>
          ) : (
            upcomingSchedules
              .slice(0, 5)
              .map((item) => (
                <div
                  className="gc-schedule-row"
                  key={item.id}
                >
                  <div
                    className="gc-schedule-date"
                    style={{
                      color: SCHEDULE_COLORS[item.type],
                    }}
                  >
                    <small>
                      {Number(item.date.slice(5, 7))}월
                    </small>
                    <strong>
                      {Number(item.date.slice(8, 10))}
                    </strong>
                  </div>

                  <div className="gc-schedule-info">
                    <strong>{item.title}</strong>

                    <div className="gc-muted">
                      {SCHEDULE_LABELS[item.type]}
                      {" · "}
                      {item.date}

                      {item.endDate &&
                        item.endDate !== item.date &&
                        ` ~ ${item.endDate}`}

                      {item.allDay === false &&
                        item.startTime &&
                        ` · ${item.startTime}`}
                    </div>
                  </div>

                  <span
                    className="gc-dday"
                    style={{
                      color: SCHEDULE_COLORS[item.type],
                      backgroundColor:
                        `${SCHEDULE_COLORS[item.type]}12`,
                    }}
                  >
                    {item.date < today &&
                    (item.endDate || item.date) >= today
                      ? "진행 중"
                      : getDDay(item.date)}
                  </span>
                </div>
              ))
          )}

          {upcomingSchedules.length > 5 && (
            <Link
              className="gc-all-schedules"
              to="/calendar"
            >
              전체 일정 {upcomingSchedules.length}개 보기 →
            </Link>
          )}
        </section>
      </div>

      {/* 주요 기능 바로가기 */}

      <section className="gc-card">
        <div className="gc-section-heading">
          <div>
            <h2>주요 기능 바로가기</h2>
            <p className="gc-muted">
              필요한 기능으로 빠르게 이동하세요.
            </p>
          </div>
        </div>

        <div className="gc-shortcut-grid">
         {SHORTCUTS.filter((item) => {
  if (item.path === "/certs")
    return certificatesEnabled;

  if (item.path === "/certification")
    return certificationFeatureEnabled;

  if (item.path === "/calendar")
    return calendarEnabled;

  return true;
}).map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="gc-shortcut"
            >
              <div className="gc-shortcut-icon">
                <Icon name={item.icon} size={22} />
              </div>

              <div className="gc-shortcut-text">
                <strong>{item.title}</strong>
                <small>{item.description}</small>
              </div>

              <span className="gc-shortcut-arrow">
                <Icon name="arrow" size={16} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <footer className="gc-footer">
        <strong>GradCompass · 졸업나침반</strong>

        <p>
          나의 대학생활을 설계하는 스마트 졸업 관리 서비스
        </p>

        <small>
          졸업 판정은 사용자가 입력한 기준을 바탕으로
          제공됩니다. 실제 졸업 가능 여부는 학교의
          공식 기준을 확인해야 합니다.
        </small>
      </footer>
    </div>
  );
}