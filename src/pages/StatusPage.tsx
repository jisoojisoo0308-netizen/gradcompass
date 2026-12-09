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
}

function ProgressItem({
  name,
  earned,
  required,
  unit = "학점",
}: ProgressProps) {
  const progress = calcProgress(earned, required);

  return (
    <div
      style={{
        border: "1px solid #ddd",
        borderRadius: 10,
        padding: 16,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <strong>{name}</strong>

        <span
          style={{
            color: !progress.applicable
              ? "#666"
              : progress.shortage === 0
              ? "#15803d"
              : "#b45309",
          }}
        >
          {!progress.applicable
            ? "해당 없음"
            : progress.shortage === 0
            ? "충족"
            : `${progress.shortage}${unit} 부족`}
        </span>
      </div>

      <p>
        {earned.toLocaleString()} /{" "}
        {required.toLocaleString()}{unit}
      </p>

      {progress.applicable && (
        <>
          <progress
            value={progress.percent}
            max={100}
            aria-label={`${name} 충족률`}
            style={{
              width: "100%",
              height: 16,
              accentColor:
                progress.shortage === 0
                  ? "#16a34a"
                  : "#2563eb",
            }}
          />

          <p style={{ marginBottom: 0 }}>
            충족률: <strong>{progress.percent}%</strong>
          </p>
        </>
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

  // 졸업인증제 데이터 불러오기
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
      <div>
        <h2>졸업 현황</h2>

        <p style={{ color: "crimson" }}>
          저장된 데이터를 정상적으로 읽을 수 없습니다.
          저장소 상태를 확인해 주세요.
        </p>
      </div>
    );
  }

  const earned = sumEarnedCredits(courses.value);
  const scale = settings.value.gradeScale;
  const maxGpa = GRADE_MAX[scale];
  const gpa = calcGpa(courses.value, scale);
  const req = requirement.value;

  const completedChapel = countChapelSemesters(
    courses.value
  );

  const requiredChapel =
    req?.requiredChapelSemesters ?? 0;

  const acquiredCount = certificates.value.filter(
    (certificate) => certificate.status === "acquired"
  ).length;

  // 졸업인증점수 계산
  const certificationResult = calcCertification(
    certification.value
  );

  const certificationRequirement =
    certification.value.requirement;

  // 졸업인증제를 포함한 최종 졸업 판정
  const graduation = evaluateGraduation(
    courses.value,
    req,
    certificates.value,
    scale,
    certification.value
  );

  const graduationColor =
    graduation.status === "eligible"
      ? "#15803d"
      : graduation.status === "ineligible"
      ? "#b45309"
      : "#666";

  const graduationBackground =
    graduation.status === "eligible"
      ? "#f0fdf4"
      : graduation.status === "ineligible"
      ? "#fffbeb"
      : "#f5f5f5";

  return (
    <div>
      <h2>졸업 현황</h2>

      <p>
        현재까지 이수한 학점, 평균 평점, 채플,
        자격증 및 졸업인증점수를 설정한 졸업 요건과
        비교할 수 있습니다.
      </p>

      {/* 졸업 가능 여부 판정 */}
      <div
        style={{
          border: `1px solid ${graduationColor}`,
          borderRadius: 12,
          padding: 20,
          backgroundColor: graduationBackground,
          color: graduationColor,
          marginBottom: 24,
        }}
      >
        <h3 style={{ marginTop: 0 }}>
          {graduation.status === "eligible"
            ? "✓ 설정된 졸업 요건 충족"
            : graduation.status === "ineligible"
            ? "졸업 불가 — 미충족 요건 있음"
            : "졸업 판정 불가"}
        </h3>

        {graduation.status === "eligible" && (
          <p>
            현재 설정한 모든 졸업 요건을 충족했습니다.
          </p>
        )}

        {graduation.status === "ineligible" && (
          <>
            <p>
              아직 충족하지 못한 졸업 요건이 있습니다.
            </p>

            <ul>
              {graduation.unmet.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </>
        )}

        {graduation.status === "unknown" && (
          <>
            <p>
              졸업 요건을 먼저 설정해 주세요.
            </p>

            <Link to="/requirements">
              졸업 요건 설정하기 →
            </Link>
          </>
        )}

        <p
          style={{
            fontSize: 12,
            marginBottom: 0,
            color: "#666",
          }}
        >
          ※ 입력한 졸업 요건을 기준으로 계산한
          참고용 결과이며, 실제 졸업 가능 여부는
          소속 대학에 확인해야 합니다.
        </p>
      </div>

      {!req ? (
        <div
          style={{
            border: "1px solid #ddd",
            borderRadius: 10,
            padding: 20,
          }}
        >
          <h3>졸업 요건 미설정</h3>

          <p>
            아직 졸업 요건이 설정되지 않았습니다.
          </p>

          <Link to="/requirements">
            졸업 요건 설정하기 →
          </Link>
        </div>
      ) : (
        <>
          {/* 전체 졸업 학점 */}
          <h3>전체 졸업 학점</h3>

          <ProgressItem
            name="총 이수 학점"
            earned={earned}
            required={req.totalCredits}
          />

          {/* 이수 구분별 학점 */}
          <h3 style={{ marginTop: 28 }}>
            이수 구분별 충족 현황
          </h3>

          <div style={{ display: "grid", gap: 12 }}>
            {req.categories.map((category) => (
              <ProgressItem
                key={category.id}
                name={category.name}
                earned={sumEarnedCredits(
                  courses.value,
                  category.id
                )}
                required={category.requiredCredits}
              />
            ))}
          </div>

          {/* 채플 이수 현황 */}
          {requiredChapel > 0 && (
            <>
              <h3 style={{ marginTop: 28 }}>
                채플 이수 현황
              </h3>

              <ProgressItem
                name="필수 채플 이수"
                earned={completedChapel}
                required={requiredChapel}
                unit="학기"
              />

              <p
                style={{
                  fontSize: 13,
                  color: "#666",
                }}
              >
                이수 완료 상태에서 P 성적을 받은
                채플만 인정됩니다. 동일 학기의
                중복 이수는 한 번만 인정합니다.
              </p>
            </>
          )}

          {/* 자격증 충족 현황 */}
          <h3 style={{ marginTop: 28 }}>
            자격증 취득 현황
          </h3>

          <ProgressItem
            name="필수 자격증"
            earned={acquiredCount}
            required={req.requiredCertCount ?? 0}
            unit="개"
          />

          <p>
            <Link to="/certs">
              자격증 관리 →
            </Link>
          </p>
        </>
      )}

      {/* 졸업인증제 충족 현황 */}
      <h3 style={{ marginTop: 28 }}>
        졸업인증제 현황
      </h3>

      {certificationResult.enabled ? (
        <>
          <div
            style={{
              border: `1px solid ${
                certificationResult.fulfilled
                  ? "#16a34a"
                  : "#d97706"
              }`,
              borderRadius: 12,
              padding: 20,
              marginBottom: 12,
              backgroundColor:
                certificationResult.fulfilled
                  ? "#f0fdf4"
                  : "#fffbeb",
              color:
                certificationResult.fulfilled
                  ? "#15803d"
                  : "#b45309",
            }}
          >
            <p style={{ marginTop: 0 }}>
              {certificationRequirement.preset ===
              "hannam-mis"
                ? "한남대학교 경영정보학과"
                : "직접 설정한 졸업인증제"}
            </p>

            <h2>
              {certificationResult.totalPoints.toLocaleString()}
              {" / "}
              {certificationResult.requiredTotal.toLocaleString()}
              점
            </h2>

            <strong>
              {certificationResult.fulfilled
                ? "✓ 졸업인증 요건 충족"
                : "졸업인증 요건 미충족"}
            </strong>

            {certificationResult.excludedPoints > 0 && (
              <p>
                인정 한도 또는 중복 기준으로{" "}
                {certificationResult.excludedPoints}
                점이 제외되었습니다.
              </p>
            )}
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            <ProgressItem
              name="졸업인증 필수 영역"
              earned={
                certificationResult.mandatoryPoints
              }
              required={
                certificationRequirement.mandatoryPoints
              }
              unit="점"
            />

            <ProgressItem
              name="졸업인증 선택 영역"
              earned={
                certificationResult.optionalPoints
              }
              required={
                certificationRequirement.optionalPoints
              }
              unit="점"
            />
          </div>

          <p style={{ fontSize: 13, color: "#666" }}>
            총 인증점수가 목표 점수 이상이어도
            필수 영역과 선택 영역의 기준을
            각각 충족해야 합니다.
          </p>

          <p>
            <Link to="/certification">
              졸업인증제 관리 →
            </Link>
          </p>
        </>
      ) : (
        <div
          style={{
            border: "1px solid #ddd",
            borderRadius: 10,
            padding: 16,
          }}
        >
          <strong>졸업인증제 미사용</strong>

          <p>
            졸업인증제를 사용하지 않는 상태입니다.
            현재 졸업 가능 여부 판정에는
            졸업인증제 조건이 포함되지 않습니다.
          </p>

          <Link to="/certification">
            졸업인증제 설정하기 →
          </Link>
        </div>
      )}

      {/* 평균 평점 현황 */}
      <h3 style={{ marginTop: 28 }}>
        평균 평점 현황
      </h3>

      <div
        style={{
          border: "1px solid #ddd",
          borderRadius: 10,
          padding: 16,
        }}
      >
        <p>
          현재 평균 평점:{" "}
          <strong>
            {gpa === null
              ? "평점 없음"
              : `${gpa.toFixed(2)} / ${maxGpa}`}
          </strong>
        </p>

        <p>
          졸업 최저 평균 평점:{" "}
          <strong>
            {req?.minGpa === undefined
              ? "미설정"
              : req.minGpa.toFixed(2)}
          </strong>
        </p>

        {req?.minGpa !== undefined && (
          <p
            style={{
              color:
                gpa !== null && gpa >= req.minGpa
                  ? "#15803d"
                  : "#b45309",
            }}
          >
            {gpa === null
              ? "평점 계산 대상 과목이 없습니다."
              : gpa >= req.minGpa
              ? "최저 평균 평점 충족"
              : "최저 평균 평점 미충족"}
          </p>
        )}
      </div>

      {/* 관련 메뉴 바로가기 */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          marginTop: 24,
        }}
      >
        <Link to="/courses">
          이수 과목 관리 →
        </Link>

        <Link to="/requirements">
          졸업 요건 수정 →
        </Link>

        <Link to="/certs">
          자격증 관리 →
        </Link>

        <Link to="/certification">
          졸업인증제 관리 →
        </Link>
      </div>

      <p style={{ fontSize: 13, color: "#666" }}>
        ※ 입력한 과목과 졸업 요건을 바탕으로 계산한
        참고용 결과입니다. 실제 졸업 요건은 소속 대학에
        확인해 주세요.
      </p>
    </div>
  );
}