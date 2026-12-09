
import { useState } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import {
  GRADE_OPTIONS,
  GRADE_POINTS,
  GRADE_MAX,
  GRADE_SCALE_LABELS,
} from "../data/grades";
import { calcGpa } from "../utils/calc";

import type {
  Course,
  Settings,
  GradeScale,
  Requirement,
  Goal,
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

export default function SettingsPage() {
  const settings = useLocalStorage<Settings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );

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

  const [scale, setScale] = useState<GradeScale>(
    settings.value.gradeScale
  );

  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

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

  const handleSave = () => {
    setMessage("");

    if (
      settings.error ||
      courses.error ||
      requirement.error ||
      goal.error
    ) {
      fail(
        "저장된 데이터를 확인할 수 없습니다. 저장소 상태를 확인해 주세요."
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

    if ((requirement.value?.minGpa ?? 0) > maxGpa) {
      fail(
        "변경할 수 없습니다. 졸업 요건의 최저 평균 평점이 새로운 만점을 초과합니다."
      );
      return;
    }

    if ((goal.value.targetGpa ?? 0) > maxGpa) {
      fail(
        "변경할 수 없습니다. 목표 평점이 새로운 만점을 초과합니다."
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
      fail("저장하지 못했습니다. 다시 시도해 주세요.");
    }
  };

  return (
    <div>
      <h2>설정·데이터</h2>

      <h3>성적 체계 설정</h3>

      <p>
        소속 대학에서 사용하는 성적 체계를 선택해 주세요.
      </p>

      <div
        style={{
          display: "grid",
          gap: 12,
          maxWidth: 480,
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
            border: "1px solid #ddd",
            borderRadius: 8,
            padding: 16,
          }}
        >
          <p>
            현재 성적 체계:{" "}
            <strong>
              {GRADE_SCALE_LABELS[
                settings.value.gradeScale
              ]}
            </strong>
          </p>

          <p>
            현재 평균 평점:{" "}
            <strong>
              {currentGpa === null
                ? "평점 없음"
                : `${currentGpa.toFixed(2)} / ${
                    GRADE_MAX[settings.value.gradeScale]
                  }`}
            </strong>
          </p>

          <p>
            변경 후 예상 평균 평점:{" "}
            <strong>
              {courses.value.some(
                (c) =>
                  c.grade !== undefined &&
                  !GRADE_OPTIONS[scale].includes(c.grade)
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
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 8,
            }}
          >
            {GRADE_OPTIONS[scale].map((grade) => (
              <div
                key={grade}
                style={{
                  border: "1px solid #ccc",
                  borderRadius: 6,
                  padding: 8,
                  textAlign: "center",
                }}
              >
                <strong>{grade}</strong>

                <div style={{ fontSize: 13 }}>
                  {GRADE_POINTS[scale][grade] === undefined
                    ? "평점 제외"
                    : GRADE_POINTS[scale][grade]?.toFixed(1)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <button type="button" onClick={handleSave}>
          성적 체계 저장
        </button>

        {message && (
          <p
            role="status"
            style={{
              color: isError ? "crimson" : "green",
            }}
          >
            {message}
          </p>
        )}

        <p style={{ fontSize: 13, color: "#666" }}>
          ※ 성적 체계를 변경하면 등록된 과목의 평균 평점이
          새로운 성적 체계를 기준으로 다시 계산됩니다.
        </p>
      </div>
    </div>
  );
}
