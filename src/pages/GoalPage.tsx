import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";

import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import { GRADE_MAX } from "../data/grades";

import type {
  Course,
  Requirement,
  Settings,
  Goal,
} from "../types";

import {
  sumEarnedCredits,
  calcGpa,
  calcGpaParts,
  defaultRemainingCredits,
  calcRequiredGpa,
} from "../utils/calc";

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

const DEFAULT_GOAL: Goal = {};

const cardStyle = {
  border: "1px solid #ddd",
  borderRadius: 12,
  padding: 20,
  marginBottom: 20,
};

const fieldStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: 6,
};

export default function GoalPage() {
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

  const goal = useLocalStorage<Goal>(
    STORAGE_KEYS.goal,
    DEFAULT_GOAL
  );

  const [targetInput, setTargetInput] = useState(
    goal.value.targetGpa !== undefined
      ? String(goal.value.targetGpa)
      : ""
  );

  const [remainingInput, setRemainingInput] = useState(
    goal.value.remainingCreditsOverride !== undefined
      ? String(goal.value.remainingCreditsOverride)
      : ""
  );

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  if (
    courses.error ||
    requirement.error ||
    settings.error ||
    goal.error
  ) {
    return (
      <div>
        <h2>목표 성적 관리</h2>

        <p style={{ color: "crimson" }}>
          저장된 데이터를 정상적으로 읽을 수 없습니다.
        </p>
      </div>
    );
  }

  const scale = settings.value.gradeScale;
  const maxGpa = GRADE_MAX[scale];

  const currentGpa = calcGpa(
    courses.value,
    scale
  );

  const gpaParts = calcGpaParts(
    courses.value,
    scale
  );

  const earnedCredits = sumEarnedCredits(
    courses.value
  );

  const totalCredits =
    requirement.value?.totalCredits ?? 0;

  const hasRequirement = totalCredits > 0;

  const automaticRemaining =
    defaultRemainingCredits(
      totalCredits,
      earnedCredits
    );

  const remainingCredits =
    goal.value.remainingCreditsOverride ??
    automaticRemaining;

  const targetGpa = goal.value.targetGpa;

  const validTarget =
    targetGpa !== undefined &&
    Number.isFinite(targetGpa) &&
    targetGpa > 0 &&
    targetGpa <= maxGpa;

  const canCalculate =
    hasRequirement ||
    goal.value.remainingCreditsOverride !== undefined;

  const result =
    validTarget && canCalculate
      ? calcRequiredGpa(
          courses.value,
          scale,
          targetGpa,
          remainingCredits
        )
      : null;

  const maximumFinalGpa =
    gpaParts.credits + remainingCredits > 0
      ? (
          gpaParts.weightedSum +
          remainingCredits * maxGpa
        ) /
        (gpaParts.credits + remainingCredits)
      : null;

  // 목표 평점 저장
  const saveGoal = (e: FormEvent) => {
    e.preventDefault();

    setError("");
    setMessage("");

    const target = Number(targetInput);

    if (
      !targetInput.trim() ||
      !Number.isFinite(target) ||
      target <= 0 ||
      target > maxGpa
    ) {
      setError(
        `목표 평점은 0보다 크고 ${maxGpa} 이하여야 합니다.`
      );
      return;
    }

    if (
      Math.abs(
        target * 100 - Math.round(target * 100)
      ) > 1e-8
    ) {
      setError(
        "목표 평점은 소수점 둘째 자리까지 입력해 주세요."
      );
      return;
    }

    let remaining: number | undefined;

    if (remainingInput.trim()) {
      remaining = Number(remainingInput);

      if (
        !Number.isFinite(remaining) ||
        remaining < 0 ||
        !Number.isInteger(remaining * 2)
      ) {
        setError(
          "남은 학점은 0 이상의 0.5학점 단위로 입력해 주세요."
        );
        return;
      }
    }

    if (!hasRequirement && remaining === undefined) {
      setError(
        "졸업 요건을 설정하거나 남은 학점을 직접 입력해 주세요."
      );
      return;
    }

    const ok = goal.update({
      targetGpa: target,
      remainingCreditsOverride: remaining,
    });

    if (ok) {
      setMessage(
        "목표 성적이 저장되었습니다."
      );
    } else {
      setError(
        "목표 성적을 저장하지 못했습니다."
      );
    }
  };

  // 남은 학점 자동 계산으로 변경
  const resetRemaining = () => {
    setError("");
    setMessage("");

    const ok = goal.update({
      ...goal.value,
      remainingCreditsOverride: undefined,
    });

    if (ok) {
      setRemainingInput("");

      setMessage(
        "남은 학점을 자동 계산 방식으로 변경했습니다."
      );
    } else {
      setError(
        "설정을 변경하지 못했습니다."
      );
    }
  };

  // 목표 성적 초기화
  const resetGoal = () => {
    if (
      !window.confirm(
        "저장된 목표 성적을 초기화할까요?"
      )
    ) {
      return;
    }

    const ok = goal.update({});

    if (ok) {
      setTargetInput("");
      setRemainingInput("");
      setError("");
      setMessage(
        "목표 성적이 초기화되었습니다."
      );
    } else {
      setError(
        "목표 성적을 초기화하지 못했습니다."
      );
    }
  };

  return (
    <div>
      <h2>목표 성적 관리</h2>

      <p>
        목표 졸업 평점을 설정하고 남은 학점에서
        받아야 하는 평균 평점을 계산할 수 있습니다.
      </p>

      {/* 현재 성적 및 학점 현황 */}
      <section style={cardStyle}>
        <h3>현재 성적 현황</h3>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 12,
          }}
        >
          <div style={cardStyle}>
            <p>현재 평균 평점</p>

            <h2>
              {currentGpa === null
                ? "미산출"
                : `${currentGpa.toFixed(2)} / ${maxGpa}`}
            </h2>
          </div>

          <div style={cardStyle}>
            <p>현재 이수 학점</p>
            <h2>{earnedCredits}학점</h2>
          </div>

          <div style={cardStyle}>
            <p>총 졸업 필요 학점</p>

            <h2>
              {hasRequirement
                ? `${totalCredits}학점`
                : "미설정"}
            </h2>
          </div>

          <div style={cardStyle}>
            <p>졸업까지 남은 학점</p>

            <h2>
              {hasRequirement
                ? `${automaticRemaining}학점`
                : "미설정"}
            </h2>
          </div>
        </div>

        <p>
          현재 평점 산출 대상 학점:{" "}
          <strong>
            {gpaParts.credits}학점
          </strong>
        </p>

        <p>
          적용 성적 체계:{" "}
          <strong>
            {scale === "hannam"
              ? "한남대학교 성적 체계 (4.5)"
              : `${scale} 만점`}
          </strong>
        </p>

        {!hasRequirement && (
          <p style={{ color: "#b45309" }}>
            졸업 요건이 설정되지 않았습니다.{" "}
            <Link to="/requirements">
              졸업 요건 설정하기 →
            </Link>
          </p>
        )}
      </section>

      {/* 목표 평점 설정 */}
      <section style={cardStyle}>
        <h3>목표 평점 설정</h3>

        <form
          onSubmit={saveGoal}
          noValidate
          style={{
            display: "grid",
            gap: 14,
            maxWidth: 480,
          }}
        >
          <label style={fieldStyle}>
            목표 졸업 평점

            <input
              type="number"
              min={0.01}
              max={maxGpa}
              step={0.01}
              placeholder={`예: ${Math.min(
                4,
                maxGpa
              ).toFixed(2)}`}
              value={targetInput}
              onChange={(e) => {
                setTargetInput(e.target.value);
                setError("");
                setMessage("");
              }}
            />
          </label>

          <small style={{ color: "#666" }}>
            현재 성적 체계의 만점은
            {" "}{maxGpa}점입니다.
          </small>

          <label style={fieldStyle}>
            남은 평점 산출 대상 학점 (선택)

            <input
              type="number"
              min={0}
              step={0.5}
              placeholder={
                hasRequirement
                  ? `자동 계산: ${automaticRemaining}학점`
                  : "남은 학점을 입력해 주세요."
              }
              value={remainingInput}
              onChange={(e) => {
                setRemainingInput(e.target.value);
                setError("");
                setMessage("");
              }}
            />
          </label>

          <small style={{ color: "#666" }}>
            비워 두면 졸업 필요 학점에서 현재
            이수 학점을 뺀 값으로 자동 계산합니다.
            앞으로 수강할 P/NP 과목이 있다면
            해당 학점을 제외한 값을 직접 입력해 주세요.
          </small>

          <button type="submit">
            목표 저장 및 필요 평점 계산
          </button>

          {goal.value.remainingCreditsOverride !==
            undefined && (
            <button
              type="button"
              onClick={resetRemaining}
            >
              남은 학점 자동 계산으로 변경
            </button>
          )}

          {targetGpa !== undefined && (
            <button
              type="button"
              onClick={resetGoal}
            >
              목표 성적 초기화
            </button>
          )}

          {error && (
            <p style={{ color: "crimson" }}>
              {error}
            </p>
          )}

          {message && (
            <p style={{ color: "#15803d" }}>
              {message}
            </p>
          )}
        </form>
      </section>

      {/* 목표 달성 계산 결과 */}
      <section style={cardStyle}>
        <h3>목표 달성 분석</h3>

        {targetGpa === undefined ? (
          <p>
            목표 졸업 평점을 설정하면
            계산 결과가 표시됩니다.
          </p>
        ) : !validTarget ? (
          <p style={{ color: "crimson" }}>
            저장된 목표 평점이 현재 성적 체계의
            허용 범위를 벗어났습니다.
            목표 평점을 다시 설정해 주세요.
          </p>
        ) : !canCalculate ? (
          <p style={{ color: "#b45309" }}>
            남은 학점을 계산할 수 없습니다.
            졸업 요건 또는 남은 학점을 설정해 주세요.
          </p>
        ) : (
          <>
            <p>
              목표 졸업 평점:{" "}
              <strong>
                {targetGpa.toFixed(2)} / {maxGpa}
              </strong>
            </p>

            <p>
              계산에 적용된 남은 학점:{" "}
              <strong>
                {remainingCredits}학점
              </strong>
            </p>

            <p>
              남은 학점 계산 방식:{" "}
              {goal.value.remainingCreditsOverride ===
              undefined
                ? "자동 계산"
                : "직접 입력"}
            </p>

            {maximumFinalGpa !== null && (
              <p>
                이론상 최대 졸업 평점:{" "}
                <strong>
                  {maximumFinalGpa.toFixed(2)}
                </strong>
              </p>
            )}

            {result?.type === "needed" && (
              <div
                style={{
                  border: "1px solid #16a34a",
                  backgroundColor: "#f0fdf4",
                  color: "#15803d",
                  borderRadius: 12,
                  padding: 20,
                }}
              >
                <strong>목표 달성 가능</strong>

                <p>
                  목표 달성에 필요한 평균 평점
                </p>

                <h1>
                  {result.value.toFixed(2)} / {maxGpa}
                </h1>

                <p>
                  남은 {remainingCredits}학점에서
                  평균 {result.value.toFixed(2)}점
                  이상을 받아야 목표 평점에
                  도달할 수 있습니다.
                </p>
              </div>
            )}

            {result?.type === "impossible" && (
              <div
                style={{
                  border: "1px solid #dc2626",
                  backgroundColor: "#fef2f2",
                  color: "#b91c1c",
                  borderRadius: 12,
                  padding: 20,
                }}
              >
                <h3>목표 달성 불가</h3>

                <p>
                  남은 학점에서 모두 만점을
                  받아도 현재 목표 평점에
                  도달할 수 없습니다.
                </p>

                {maximumFinalGpa !== null && (
                  <p>
                    이론상 최대 졸업 평점은
                    {" "}
                    {maximumFinalGpa.toFixed(2)}점입니다.
                  </p>
                )}

                <p>
                  목표 평점 또는 남은 학점 설정을
                  다시 확인해 주세요.
                </p>
              </div>
            )}

            {result?.type === "alreadyAchieved" && (
              <div
                style={{
                  border: "1px solid #16a34a",
                  backgroundColor: "#f0fdf4",
                  color: "#15803d",
                  borderRadius: 12,
                  padding: 20,
                }}
              >
                <h3>목표 평점 확보</h3>

                <p>
                  현재 누적 평점만으로도 설정한
                  남은 학점을 포함한 목표 평점을
                  충족할 수 있습니다.
                </p>

                <p>
                  단, 졸업에 필요한 학점은 별도로
                  이수해야 합니다.
                </p>
              </div>
            )}

            {result?.type === "noRemaining" && (
              <div
                style={{
                  border: "1px solid #ddd",
                  borderRadius: 12,
                  padding: 20,
                }}
              >
                <h3>남은 평점 산출 대상 학점 없음</h3>

                <p>
                  추가로 계산할 남은 학점이 없습니다.
                </p>

                {gpaParts.credits === 0 ? (
                  <p>
                    현재 평균 평점을 산출할 수 없습니다.
                  </p>
                ) : (
                  <p
                    style={{
                      color:
                        gpaParts.weightedSum /
                          gpaParts.credits >= targetGpa
                          ? "#15803d"
                          : "#b45309",
                    }}
                  >
                    {gpaParts.weightedSum /
                      gpaParts.credits >= targetGpa
                      ? "현재 목표 평점을 충족했습니다."
                      : "현재 목표 평점에 도달하지 못했습니다."}
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </section>

      {/* 계산 기준 안내 */}
      <section style={cardStyle}>
        <h3>계산 기준 안내</h3>

        <ul>
          <li>
            현재 평균 평점은 이수 완료 과목을
            기준으로 계산합니다.
          </li>

          <li>
            P/NP 성적은 평균 평점 계산에서
            제외합니다.
          </li>

          <li>
            F 성적은 평점 산출에는 포함되지만
            이수 학점에는 포함되지 않습니다.
          </li>

          <li>
            필요 평균 평점은 소수점 둘째 자리까지
            올림하여 표시합니다.
          </li>

          <li>
            남은 학점은 모두 평점 산출 대상 과목이라고
            가정합니다.
          </li>

          <li>
            재수강에 따른 기존 성적 대체는
            현재 계산에 반영되지 않습니다.
          </li>
        </ul>
      </section>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          marginTop: 20,
        }}
      >
        <Link to="/courses">
          이수 과목 관리 →
        </Link>

        <Link to="/requirements">
          졸업 요건 설정 →
        </Link>

        <Link to="/status">
          졸업 현황 →
        </Link>

        <Link to="/settings">
          성적 체계 설정 →
        </Link>
      </div>

      <p style={{ color: "#666", fontSize: 13 }}>
        ※ 본 계산 결과는 입력한 성적과 학점을
        바탕으로 산출한 참고용 결과입니다.
        실제 대학의 성적 산출 및 재수강 기준에
        따라 달라질 수 있습니다.
      </p>
    </div>
  );
}