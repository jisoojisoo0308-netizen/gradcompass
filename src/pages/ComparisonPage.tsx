import { UNIVERSITIES } from "../data/universities";
import { useState } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import { UNIVERSITY_BASIC_REQUIREMENTS } from "../data/universityBasicRequirements";
import type { Course, Settings } from "../types";
import "./ComparisonPage.css";

type Mode = "transfer" | "change" | "double" | "minor";

const MODES: { id: Mode; name: string; desc: string }[] = [
  { id: "transfer", name: "편입", desc: "다른 대학으로 이동" },
  { id: "change", name: "전과", desc: "교내 전공 변경" },
  { id: "double", name: "복수전공", desc: "두 개의 전공 이수" },
  { id: "minor", name: "부전공", desc: "추가 전공 이수" },
];

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

interface ComparisonResult {
  id: number;
  mode: string;
  university: string;
  department: string;
  earned: number;
  recognized: number;
  lost: number;
  remaining: number;
  semesters: number;
  extraSemesters: number;
  cost: number;
  extraCost: number;
}

export default function ComparisonPage() {
  const courses = useLocalStorage<Course[]>(
    STORAGE_KEYS.courses,
    []
  );

  const settings = useLocalStorage<Settings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );

  const profile = settings.value.profile;

  const earnedCredits = courses.value
    .filter(
      (course) =>
        course.status === "completed" &&
        course.grade !== "F" &&
        course.grade !== "NP" &&
        Boolean(course.grade)
    )
    .reduce((sum, course) => sum + course.credits, 0);

  const [mode, setMode] = useState<Mode>("transfer");
  const [university, setUniversity] = useState("");
  const [department, setDepartment] = useState("");
  const [requiredCredits, setRequiredCredits] = useState("");
  const [recognizedCredits, setRecognizedCredits] = useState("");
  const [creditsPerSemester, setCreditsPerSemester] = useState("18");
  const [remainingSemesters, setRemainingSemesters] = useState("");
  const [tuition, setTuition] = useState("");
  const comparisonStorage =
  useLocalStorage<ComparisonResult[]>(
    "gc_comparison_results",
    []
  );

const results = comparisonStorage.value;
  const [error, setError] = useState("");
  const [premium, setPremium] = useState(false);
  const [recognizedCourseIndexes, setRecognizedCourseIndexes] =
  useState<number[]>([]);

const eligibleCourses = courses.value.filter(
  (course) =>
    course.status === "completed" &&
    course.grade !== "F" &&
    course.grade !== "NP" &&
    Boolean(course.grade) &&
    course.credits > 0
);

function toggleRecognizedCourse(index: number) {
  const next = recognizedCourseIndexes.includes(index)
    ? recognizedCourseIndexes.filter(
        (item) => item !== index
      )
    : [...recognizedCourseIndexes, index];

  setRecognizedCourseIndexes(next);

  setRecognizedCredits(
    String(
      eligibleCourses.reduce(
        (sum, course, i) =>
          sum + (next.includes(i) ? course.credits : 0),
        0
      )
    )
  );
}

  const universityNames = Array.from(
    new Set(
      UNIVERSITIES
        .filter((item) => item.id !== "other")
        .map((item) => item.name)
    )
  ).sort((a, b) => a.localeCompare(b, "ko"));

  const departmentNames =
    UNIVERSITIES.find(
      (item) => item.name === university
    )?.departments ?? [];

  const basicRequirement =
    UNIVERSITY_BASIC_REQUIREMENTS.find(
      (item) => item.university === university
    );

  function changeMode(next: Mode) {
    setMode(next);
    setUniversity(
      next === "transfer" ? "" : profile?.university ?? ""
    );
    setDepartment("");
    setRequiredCredits("");
    setRecognizedCredits("");
    setRecognizedCourseIndexes([]);
    setError("");
  }

  function analyze() {
    setError("");

    const required = Number(requiredCredits);
    const recognized = Number(recognizedCredits);
    const perSemester = Number(creditsPerSemester);
    const normalSemesters = Number(remainingSemesters);
    const semesterTuition = Number(tuition);

    if (
      !university.trim() ||
      !department.trim() ||
      requiredCredits.trim() === "" ||
      recognizedCredits.trim() === "" ||
      remainingSemesters.trim() === "" ||
      tuition.trim() === "" ||
      ![
        required,
        recognized,
        perSemester,
        normalSemesters,
        semesterTuition,
      ].every(Number.isFinite) ||
      required <= 0 ||
      recognized < 0 ||
      recognized > earnedCredits ||
      recognized > required ||
      perSemester <= 0 ||
      normalSemesters < 0 ||
      !Number.isInteger(normalSemesters) ||
      semesterTuition < 0
    ) {
      setError("입력 항목과 학점 범위를 확인해 주세요.");
      return;
    }

    const remaining = Math.max(0, required - recognized);
    const semesters = Math.ceil(remaining / perSemester);
    const extraSemesters = Math.max(
      0,
      semesters - normalSemesters
    );

    const result: ComparisonResult = {
      id: Date.now(),
      mode: MODES.find((item) => item.id === mode)?.name ?? "",
      university,
      department,
      earned: earnedCredits,
      recognized,
      lost:
        mode === "transfer" || mode === "change"
          ? earnedCredits - recognized
          : 0,
      remaining,
      semesters,
      extraSemesters,
      cost: semesters * semesterTuition,
      extraCost: extraSemesters * semesterTuition,
    };

  comparisonStorage.update([...results, result]);
  }

  function downloadReport() {
    const content = [
      "GradCompass 학적 변경 비교 보고서",
      "※ 사용자 입력값 기반 예상 분석입니다.",
      "",
      ...results.map(
        (result) =>
          [
            `${result.mode} | ${result.university} ${result.department}`,
            `예상 인정 학점: ${result.recognized}학점`,
            `예상 미인정 학점: ${result.lost}학점`,
            `추가 이수 필요 학점: ${result.remaining}학점`,
            `예상 필요 학기: ${result.semesters}학기`,
            `예상 초과 학기: ${result.extraSemesters}학기`,
            `예상 추가 등록금: ${result.extraCost.toLocaleString()}원`,
            "",
          ].join("\n")
      ),
    ].join("\n");

    const blob = new Blob(["\uFEFF", content], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "GradCompass_비교분석보고서.txt";
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="cp-page">
      <header className="cp-header">
        <span className="cp-eyebrow">ACADEMIC PLANNING</span>
        <h1>진로·학적 비교</h1>
        <p>
          새로운 선택이 졸업 시기와 학업 비용에
          어떤 영향을 미치는지 비교해 보세요.
        </p>
      </header>

      <section className="cp-profile">
        <div>
          <span>현재 소속</span>
          <h3>{profile?.university ?? "학교 미설정"}</h3>
          <p>{profile?.department ?? "학과 미설정"}</p>
        </div>
        <div>
          <span>현재 취득 학점 합계</span>
          <h2>{earnedCredits}학점</h2>
        </div>
      </section>

      {courses.error && (
        <div className="cp-error">
          기존 이수 과목을 불러오지 못했습니다.
        </div>
      )}

      <section className="cp-modes">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`cp-mode ${
              mode === item.id ? "selected" : ""
            }`}
            onClick={() => changeMode(item.id)}
          >
            <strong>{item.name}</strong>
            <span>{item.desc}</span>
          </button>
        ))}
      </section>

      <section className="cp-card">
        <h2>비교 대상 설정</h2>
        <p className="cp-muted">
          비교하고 싶은 대학과 전공의 정보를 입력하세요.
        </p>

        <div className="cp-form">
          <label>
            대상 대학교
            <input
              list="cp-universities"
              value={university}
              onChange={(e) => {
  setUniversity(e.target.value);
  setDepartment("");
  setRequiredCredits("");
  setRecognizedCredits("");
  setRecognizedCourseIndexes([]);
}}
              placeholder="대학교 검색 또는 직접 입력"
            />
            <datalist id="cp-universities">
              {universityNames.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </label>

<label>
  대상 학과
  <input
    list="cp-departments"
    value={department}
    onChange={(e) => {
      setDepartment(e.target.value);
      setRequiredCredits("");
      setRecognizedCredits("");
      setRecognizedCourseIndexes([]);
    }}
    placeholder="학과 검색 또는 직접 입력"
  />

  <datalist id="cp-departments">
    {departmentNames.map((name) => (
      <option key={name} value={name} />
    ))}
  </datalist>
</label>
        </div>

        {basicRequirement ? (
          <div className="cp-source">
            <strong>대학 기본 졸업 요건 참고 자료</strong>

            <p>
              검증 상태: {
                basicRequirement.verification === "verified"
                  ? "검증 완료"
                  : basicRequirement.verification === "partial"
                  ? "부분 검증"
                  : "미검증"
              }
            </p>

            <p>
              기본 졸업학점: {
                basicRequirement.totalCredits ?? "미확인"
              }
            </p>

            {basicRequirement.notes.map((note, i) => (
              <p key={i}>· {note}</p>
            ))}

            {basicRequirement.sources.map((source, i) => (
              <p key={i}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {source.title} ↗
                </a>
              </p>
            ))}

            <small>
              입학 연도와 학과별 적용 여부를 확인한 뒤
              아래 학점을 직접 입력하세요.
            </small>
          </div>
        ) : (
          <div className="cp-source">
            공식 상세 자료가 아직 등록되지 않았습니다.
            직접 입력하여 비교할 수 있습니다.
          </div>
        )}

        <div className="cp-form">
          <label>
            {mode === "double" || mode === "minor"
              ? "현재 전공 포함 전체 필요 학점"
              : "목표 졸업 필요 학점"}
            <input
              type="number"
              min="1"
              value={requiredCredits}
              onChange={(e) =>
                setRequiredCredits(e.target.value)
              }
              placeholder="예: 130"
            />
          </label>

          <label>
            예상 인정 학점
            <input
              type="number"
              min="0"
              max={earnedCredits}
              value={recognizedCredits}
              onChange={(e) =>
                setRecognizedCredits(e.target.value)
              }
              placeholder="예: 60"
            />
          </label>

          <label>
            학기당 이수 가능 학점
            <input
              type="number"
              min="1"
              value={creditsPerSemester}
              onChange={(e) =>
                setCreditsPerSemester(e.target.value)
              }
            />
          </label>

          <label>
            정상 졸업까지 남은 학기
            <input
              type="number"
              min="0"
              value={remainingSemesters}
              onChange={(e) =>
                setRemainingSemesters(e.target.value)
              }
              placeholder="예: 4"
            />
          </label>

          <label>
            학기당 등록금 (원)
            <input
              type="number"
              min="0"
              value={tuition}
              onChange={(e) => setTuition(e.target.value)}
              placeholder="예: 3500000"
            />
          </label>
        </div>
<div className="cp-source" style={{ marginBottom: 20 }}>
  <h3>과목별 예상 학점 인정</h3>

  <p>
    대상 대학에서 인정받을 것으로 예상하는
    과목을 선택하세요.
  </p>

  <p>
    ※ 실제 대학의 학점 인정 심사 결과가 아닌
    사용자 설정 기반 시뮬레이션입니다.
  </p>

  <div style={{ margin: "15px 0" }}>
    <button
      type="button"
      onClick={() => {
        setRecognizedCourseIndexes(
          eligibleCourses.map((_, index) => index)
        );
        setRecognizedCredits(
          String(
            eligibleCourses.reduce(
              (sum, course) => sum + course.credits,
              0
            )
          )
        );
      }}
    >
      전체 선택
    </button>

    <button
      type="button"
      style={{ marginLeft: 10 }}
      onClick={() => {
        setRecognizedCourseIndexes([]);
        setRecognizedCredits("0");
      }}
    >
      전체 해제
    </button>
  </div>

  {eligibleCourses.length === 0 && (
    <p>등록된 이수 과목이 없습니다.</p>
  )}

  <div style={{ maxHeight: 300, overflowY: "auto" }}>
    {eligibleCourses.map((course, index) => (
      <label
        key={course.id}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "12px 5px",
          borderBottom: "1px solid #e2e8f0",
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          checked={recognizedCourseIndexes.includes(index)}
          onChange={() => toggleRecognizedCourse(index)}
        />

        <span style={{ flex: 1 }}>
          {course.name}
        </span>

        <strong>{course.credits}학점</strong>
      </label>
    ))}
  </div>

  <h3 style={{ marginTop: 15 }}>
    예상 인정 학점: {recognizedCredits || "0"}학점
  </h3>
</div>
        {error && <div className="cp-error">{error}</div>}

        <button
          type="button"
          className="cp-primary"
          onClick={analyze}
          disabled={Boolean(courses.error)}
        >
          비교 분석 추가
        </button>
      </section>

      <section className="cp-card">
        <div className="cp-section-head">
          <h2>비교 분석 결과</h2>
          <span>{results.length}개 시나리오</span>
        </div>

        {results.length === 0 ? (
          <div className="cp-empty">
            비교 대상을 설정하면 분석 결과가 표시됩니다.
          </div>
        ) : (
          <div className="cp-results">
            {results.map((result) => (
              <article className="cp-result" key={result.id}>
                <div className="cp-section-head">
                  <span className="cp-tag">{result.mode}</span>
                  <button
                    className="cp-remove"
                    onClick={() =>
comparisonStorage.update(
  results.filter(
    (item) => item.id !== result.id
  )
)
                    }
                  >
                    삭제
                  </button>
                </div>

                <h3>{result.university}</h3>
                <p>{result.department}</p>

                <div className="cp-metrics">
                  <div>
                    <span>예상 인정 학점</span>
                    <strong>{result.recognized}학점</strong>
                  </div>

                  {(result.mode === "편입" ||
                    result.mode === "전과") && (
                    <div>
                      <span>예상 미인정 학점</span>
                      <strong>{result.lost}학점</strong>
                    </div>
                  )}

                  <div>
                    <span>남은 이수 학점</span>
                    <strong>{result.remaining}학점</strong>
                  </div>

                  <div>
                    <span>예상 필요 학기</span>
                    <strong>{result.semesters}학기</strong>
                  </div>

                  <div>
                    <span>예상 초과 학기</span>
                    <strong>{result.extraSemesters}학기</strong>
                  </div>

                  <div>
                    <span>예상 추가 등록금</span>
                    <strong>
                      {result.extraCost.toLocaleString()}원
                    </strong>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="cp-muted">
          ※ 사용자 입력값에 기반한 예상 결과입니다.
          실제 학점 인정, 필수과목, 중복 이수 제한,
          개설 학기 및 등록금 정책에 따라 달라질 수 있습니다.
        </p>
      </section>

      <section className="cp-premium">
        <span className="cp-eyebrow">GRADCOMPASS PREMIUM</span>
        <h2>프리미엄 비교 분석 보고서</h2>
        <p>
          여러 대학과 전공의 예상 학점 및 비용을
          하나의 보고서로 정리하세요.
        </p>

        <div className="cp-price">
          4,900원 <small>/ 1회 분석 보고서 · 가격 예시</small>
        </div>

        <button
          type="button"
          className="cp-premium-button"
          disabled={results.length === 0}
          onClick={() => setPremium(true)}
        >
          프리미엄 체험하기
        </button>

        {premium && results.length > 0 && (
          <button
            type="button"
            className="cp-premium-button"
            onClick={downloadReport}
          >
            비교 분석 보고서 다운로드
          </button>
        )}

        <small>
          현재는 서비스 시연용으로 실제 결제가 발생하지 않습니다.
        </small>
      </section>
    </div>
  );
}