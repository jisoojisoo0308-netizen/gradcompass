
import { Link } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import type { Course, Requirement, Settings } from "../types";
import {
  sumEarnedCredits,
  calcProgress,
  calcGpa,
} from "../utils/calc";

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

interface ProgressProps {
  name: string;
  earned: number;
  required: number;
}

function ProgressItem({
  name,
  earned,
  required,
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
            : `${progress.shortage}학점 부족`}
        </span>
      </div>

      <p>
        {earned} / {required}학점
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

  const earned = sumEarnedCredits(courses.value);
  const scale = settings.value.gradeScale;
  const gpa = calcGpa(courses.value, scale);
  const req = requirement.value;

  if (courses.error || requirement.error || settings.error) {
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

  return (
    <div>
      <h2>졸업 현황</h2>

      <p>
        현재까지 이수한 학점과 설정한 졸업 요건을
        비교할 수 있습니다.
      </p>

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
            졸업 요건을 먼저 설정해 주세요.
          </p>

          <Link to="/requirements">
            졸업 요건 설정하기 →
          </Link>
        </div>
      ) : (
        <>
          <h3>전체 졸업 학점</h3>

          <ProgressItem
            name="총 이수 학점"
            earned={earned}
            required={req.totalCredits}
          />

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
        </>
      )}

      <h3 style={{ marginTop: 28 }}>평균 평점 현황</h3>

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
              : `${gpa.toFixed(2)} / ${scale}`}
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

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          marginTop: 24,
        }}
      >
        <Link to="/courses">이수 과목 관리 →</Link>
        <Link to="/requirements">졸업 요건 수정 →</Link>
      </div>

      <p style={{ fontSize: 13, color: "#666" }}>
        ※ 입력한 과목과 졸업 요건을 바탕으로 계산한
        참고용 결과입니다. 실제 졸업 요건은 소속 대학에
        확인해 주세요.
      </p>
    </div>
  );
}
