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

const SCHEDULE_LABELS = {
  exam: "시험",
  assignment: "과제",
  other: "기타",
};

const SCHEDULE_COLORS = {
  exam: "#9333ea",
  assignment: "#2563eb",
  other: "#16a34a",
};

const SHORTCUTS = [
  {
    path: "/courses",
    icon: "📚",
    title: "이수 과목",
    description: "수강 과목과 성적 관리",
  },
  {
    path: "/requirements",
    icon: "📋",
    title: "졸업 요건 설정",
    description: "나의 졸업 기준 설정",
  },
  {
    path: "/status",
    icon: "🎓",
    title: "졸업 현황",
    description: "졸업 조건 충족 여부 확인",
  },
  {
    path: "/goal",
    icon: "🎯",
    title: "목표 성적",
    description: "목표 달성에 필요한 평점 계산",
  },
  {
    path: "/certs",
    icon: "🏅",
    title: "자격증",
    description: "취득 자격증과 시험일 관리",
  },
  {
    path: "/certification",
    icon: "🏆",
    title: "졸업인증제",
    description: "인증 활동 및 점수 관리",
  },
  {
    path: "/calendar",
    icon: "📅",
    title: "캘린더·일정",
    description: "시험과 과제 일정 관리",
  },
  {
    path: "/settings",
    icon: "⚙️",
    title: "설정·데이터",
    description: "성적 체계 및 데이터 설정",
  },
];

function ProgressBar({
  value,
  color = "#6366f1",
}: {
  value: number;
  color?: string;
}) {
  return (
    <div className="gc-progress-track">
      <div
        className="gc-progress-fill"
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          backgroundColor: color,
        }}
      />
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

  const requirement = useLocalStorage<Requirement | null>(
    STORAGE_KEYS.requirement,
    null
  );

  const goal = useLocalStorage<Goal>(
    STORAGE_KEYS.goal,
    {}
  );

  const certificates = useLocalStorage<Certificate[]>(
    STORAGE_KEYS.certs,
    []
  );

  const schedules = useLocalStorage<Schedule[]>(
    STORAGE_KEYS.schedules,
    []
  );

  const settings = useLocalStorage<Settings | null>(
    STORAGE_KEYS.settings,
    null
  );

  const certification =
    useLocalStorage<CertificationData | null>(
      STORAGE_KEYS.certification,
      null
    );

  const today = todayKST();

  const scale = settings.value?.gradeScale ?? 4.5;
  const maxGpa = GRADE_MAX[scale];

  const currentGpa = calcGpa(
    courses.value,
    scale
  );

  const earnedCredits = sumEarnedCredits(
    courses.value
  );

  const requiredCredits =
    requirement.value?.totalCredits ?? 0;

  const creditProgress = calcProgress(
    earnedCredits,
    requiredCredits
  );

  const targetGpa = goal.value.targetGpa;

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

  const chapelProgress = calcProgress(
    chapelCount,
    requiredChapel
  );

  const certificationEnabled =
    certification.value?.requirement.enabled ?? false;

  const certificationResult =
    certification.value && certificationEnabled
      ? calcCertification(certification.value)
      : null;

  const graduationResult = requirement.value
    ? evaluateGraduation(
        courses.value,
        requirement.value,
        certificates.value,
        scale,
        certification.value ?? undefined
      )
    : null;

  const graduationStatus =
    graduationResult?.status ?? "unknown";

  const graduationLabel =
    graduationStatus === "eligible"
      ? "졸업 요건 충족"
      : graduationStatus === "ineligible"
      ? "추가 이수 필요"
      : "졸업 요건 확인 필요";

  // 학기별 성적 계산
  const semesters = Array.from(
    new Map(
      courses.value
        .filter((course) => course.status === "completed")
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

  // 성적 그래프 좌표 계산
  const chartWidth = Math.max(
    640,
    semesterGpas.length * 110 + 100
  );

  const chartHeight = 250;
  const chartLeft = 48;
  const chartRight = 35;
  const chartTop = 25;
  const chartBottom = 50;

  const plotWidth =
    chartWidth - chartLeft - chartRight;

  const plotHeight =
    chartHeight - chartTop - chartBottom;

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
      {/* 상단 소개 */}
      <section className="gc-hero">
        <div>
          <span className="gc-brand">
            GRADCOMPASS · 졸업나침반
          </span>

          <h1>나의 대학생활, 졸업까지 한눈에</h1>

          <p>
            학점부터 성적, 자격증, 졸업인증,
            일정까지 체계적으로 관리하세요.
          </p>

          <span className="gc-today">
            📅 {today}
          </span>
        </div>

        <div className="gc-hero-icon">🎓</div>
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
      <div className="gc-summary-grid">
        <section className="gc-card">
          <div className="gc-card-label">
            📊 현재 평균 평점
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

          <p className="gc-muted">
            목표 평점:{" "}
            {targetGpa === undefined
              ? "미설정"
              : targetGpa.toFixed(2)}
          </p>

          <Link className="gc-link" to="/goal">
            목표 성적 관리 →
          </Link>
        </section>

        <section className="gc-card">
          <div className="gc-card-label">
            🎓 졸업 학점 충족률
          </div>

          <div className="gc-big-number">
            {creditProgress.applicable
              ? `${creditProgress.percent}%`
              : "-"}
          </div>

          <ProgressBar
            value={creditProgress.percent}
            color="#2563eb"
          />

          <p className="gc-muted">
            {earnedCredits} /{" "}
            {requiredCredits || "-"}학점
          </p>

          <Link className="gc-link" to="/status">
            졸업 현황 확인 →
          </Link>
        </section>

        <section className="gc-card">
          <div className="gc-card-label">
            🏅 취득 자격증
          </div>

          <div className="gc-big-number">
            {acquiredCertificates.length}
            <small>개</small>
          </div>

          <p className="gc-muted">
            준비 중인 자격증{" "}
            {preparingCertificates.length}개
          </p>

          <p className="gc-muted">
            목표 취득 개수:{" "}
            {requirement.value?.requiredCertCount ??
              "미설정"}
          </p>

          <Link className="gc-link" to="/certs">
            자격증 관리 →
          </Link>
        </section>

        <section className="gc-card">
          <div className="gc-card-label">
            📅 다가오는 일정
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
            기한이 지난 미완료 일정 {overdueCount}개
          </p>

          <Link className="gc-link" to="/calendar">
            일정 관리 →
          </Link>
        </section>
      </div>

      {/* 졸업 가능 여부 */}
      <section
        className={`gc-card gc-status-${graduationStatus}`}
      >
        <div className="gc-section-heading">
          <div>
            <div className="gc-card-label">
              졸업 가능 여부
            </div>

            <h2>{graduationLabel}</h2>

            <p className="gc-muted">
              등록된 이수 과목과 졸업 요건을
              기준으로 계산한 결과입니다.
            </p>
          </div>

          <Link
            className="gc-button"
            to="/status"
          >
            상세 현황 보기 →
          </Link>
        </div>
      </section>

      {/* 성적 그래프 */}
      <section className="gc-card">
        <div className="gc-section-heading">
          <div>
            <h2>학기별 평균 평점 변화</h2>
            <p className="gc-muted">
              학기별 성적과 목표 평점을 비교해 보세요.
            </p>
          </div>

          <Link className="gc-link" to="/courses">
            성적 관리 →
          </Link>
        </div>

        {points.length === 0 ? (
          <div className="gc-empty">
            <span>📈</span>
            <p>아직 등록된 성적이 없습니다.</p>
            <Link to="/courses">
              이수 과목 등록하기 →
            </Link>
          </div>
        ) : (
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
              {[0, 1, 2, 3, 4].map((index) => {
                const value =
                  maxGpa - (index * maxGpa) / 4;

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
                      fontSize="12"
                      fill="#64748b"
                    >
                      {value.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {targetGpa !== undefined &&
                targetGpa > 0 &&
                targetGpa <= maxGpa && (
                  <g>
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
                      strokeWidth="2"
                      strokeDasharray="7 5"
                    />
                  </g>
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
                    r="6"
                    fill="#6366f1"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />

                  <text
                    x={point.x}
                    y={point.y - 12}
                    textAnchor="middle"
                    fill="#4338ca"
                    fontSize="13"
                    fontWeight="bold"
                  >
                    {point.gpa.toFixed(2)}
                  </text>

                  <text
                    x={point.x}
                    y={chartHeight - 20}
                    textAnchor="middle"
                    fill="#64748b"
                    fontSize="12"
                  >
                    {point.year} {point.term}
                  </text>
                </g>
              ))}
            </svg>

            <div className="gc-chart-legend">
              <span style={{ color: "#6366f1" }}>
                ● 학기별 평균 평점
              </span>

              {targetGpa !== undefined && (
                <span style={{ color: "#d97706" }}>
                  ┄ 목표 평점 {targetGpa.toFixed(2)}
                </span>
              )}
            </div>
          </div>
        )}
      </section>

      <div className="gc-two-columns">
        {/* 구분별 학점 */}
        <section className="gc-card">
          <div className="gc-section-heading">
            <h2>구분별 학점 이수 현황</h2>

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
              (category) => {
                const earned = sumEarnedCredits(
                  courses.value,
                  category.id
                );

                const progress = calcProgress(
                  earned,
                  category.requiredCredits
                );

                return (
                  <div
                    className="gc-category"
                    key={category.id}
                  >
                    <div className="gc-between">
                      <strong>{category.name}</strong>

                      <span>
                        {earned} /{" "}
                        {category.requiredCredits}학점
                      </span>
                    </div>

                    <ProgressBar
                      value={progress.percent}
                      color={
                        progress.applicable &&
                        progress.shortage === 0
                          ? "#16a34a"
                          : "#6366f1"
                      }
                    />

                    <p className="gc-muted">
                      {!progress.applicable
                        ? "필수 이수 기준 없음"
                        : progress.shortage === 0
                        ? "이수 요건 충족"
                        : `${progress.shortage}학점 추가 이수 필요`}
                    </p>
                  </div>
                );
              }
            )
          )}
        </section>

        {/* 채플 및 졸업인증 */}
        <section className="gc-card">
          <h2>추가 졸업 요건</h2>

          <div className="gc-category">
            <div className="gc-between">
              <strong>채플 이수 현황</strong>

              <span>
                {chapelCount} /{" "}
                {requiredChapel || "-"}학기
              </span>
            </div>

            <ProgressBar
              value={chapelProgress.percent}
              color="#0891b2"
            />

            <p className="gc-muted">
              {!chapelProgress.applicable
                ? "필수 채플 기준 미설정"
                : chapelProgress.shortage === 0
                ? "채플 이수 요건 충족"
                : `${chapelProgress.shortage}학기 추가 이수 필요`}
            </p>
          </div>

          <div className="gc-category">
            <div className="gc-between">
              <strong>졸업인증제</strong>

              <span>
                {certificationEnabled
                  ? "사용 중"
                  : "미사용"}
              </span>
            </div>

            {certificationResult &&
            certification.value ? (
              <>
                <p className="gc-muted">
                  필수 목표:{" "}
                  {
                    certification.value.requirement
                      .mandatoryPoints
                  }
                  점
                </p>

                <p className="gc-muted">
                  선택 목표:{" "}
                  {
                    certification.value.requirement
                      .optionalPoints
                  }
                  점
                </p>

                <p className="gc-muted">
                  등록 활동:{" "}
                  {certification.value.activities.length}개
                </p>

                <Link
                  className="gc-link"
                  to="/certification"
                >
                  인정 점수 및 충족률 확인 →
                </Link>
              </>
            ) : (
              <>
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
              </>
            )}
          </div>

          <div className="gc-category">
            <div className="gc-between">
              <strong>자격증 취득 현황</strong>

              <span>
                {acquiredCertificates.length}개 취득
              </span>
            </div>

            <ProgressBar
              value={
                calcProgress(
                  acquiredCertificates.length,
                  requirement.value?.requiredCertCount ?? 0
                ).percent
              }
              color="#f59e0b"
            />

            <p className="gc-muted">
              준비 중 {preparingCertificates.length}개
            </p>

            <Link className="gc-link" to="/certs">
              자격증 관리 →
            </Link>
          </div>
        </section>
      </div>

      {/* 다가오는 일정 */}
      <section className="gc-card">
        <div className="gc-section-heading">
          <div>
            <h2>다가오는 일정</h2>
            <p className="gc-muted">
              시험, 과제 및 개인 일정을 확인하세요.
            </p>
          </div>

          <Link
            className="gc-button"
            to="/calendar"
          >
            캘린더 보기 →
          </Link>
        </div>

        {upcomingSchedules.length === 0 ? (
          <div className="gc-empty">
            <span>📅</span>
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
                  className="gc-schedule-dot"
                  style={{
                    backgroundColor:
                      SCHEDULE_COLORS[item.type],
                  }}
                />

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
      </section>

      {/* 주요 기능 바로가기 */}
      <section className="gc-card">
        <h2>주요 기능 바로가기</h2>

        <div className="gc-shortcut-grid">
          {SHORTCUTS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="gc-shortcut"
            >
              <span className="gc-shortcut-icon">
                {item.icon}
              </span>

              <strong>{item.title}</strong>

              <small>{item.description}</small>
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
          제공되며, 실제 졸업 가능 여부는 학교의
          공식 기준을 확인해야 합니다.
        </small>
      </footer>
    </div>
  );
}