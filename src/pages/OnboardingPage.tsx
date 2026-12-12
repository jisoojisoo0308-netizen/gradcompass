import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import { GRADE_MAX, GRADE_POINTS } from "../data/grades";

import {
  UNIVERSITIES_WITH_RESEARCH,
  DEFAULT_FEATURES,
  ADMISSION_YEARS,
  ACADEMIC_STATUS_OPTIONS,
  MAJOR_TYPE_OPTIONS,
} from "../data/universities";

import type {
  Settings,
  UserProfile,
  GradeScale,
  AcademicStatus,
  MajorType,
  FeatureSettings,
  Course,
  Requirement,
  Goal,
} from "../types";

import "./OnboardingPage.css";

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

const STEPS = [
  "학교 정보",
  "학업 정보",
  "맞춤 설정",
  "설정 완료",
];

const FEATURE_OPTIONS: {
  key: keyof FeatureSettings;
  icon: string;
  name: string;
  description: string;
}[] = [
  {
    key: "chapel",
    icon: "✓",
    name: "채플 이수 관리",
    description: "필수 채플 이수 학기 및 충족 여부 관리",
  },
  {
    key: "certification",
    icon: "▤",
    name: "졸업인증제",
    description: "필수·선택 영역별 졸업인증점수 관리",
  },
  {
    key: "certificates",
    icon: "◇",
    name: "자격증 관리",
    description: "자격증 취득 현황 및 시험 일정 관리",
  },
  {
    key: "calendar",
    icon: "▦",
    name: "캘린더·일정",
    description: "시험, 과제 및 개인 일정 관리",
  },
];

function CompassIcon() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M16 8l-3 5-5 3 3-5z" />
    </svg>
  );
}

export default function OnboardingPage() {
  const navigate = useNavigate();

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

  const saved = settings.value;
  const profile = saved.profile;

  const knownUniversity = UNIVERSITIES_WITH_RESEARCH.find(
    (u) =>
      u.id !== "other" &&
      u.name === profile?.university
  );

  const [step, setStep] = useState(0);
  const [universitySearch, setUniversitySearch] = useState("");

  const [universityId, setUniversityId] = useState(
    profile
      ? knownUniversity?.id ?? "other"
      : ""
  );

  const [customUniversity, setCustomUniversity] =
    useState(
      profile && !knownUniversity
        ? profile.university
        : ""
    );
const [campus, setCampus] = useState(
  profile?.campus ?? ""
);

const [college, setCollege] = useState(
  profile?.college ?? ""
);
  const [department, setDepartment] = useState(
    profile?.department ?? ""
  );

  const [admissionYear, setAdmissionYear] = useState(
    profile?.admissionYear ??
      new Date().getFullYear()
  );

  const [currentGrade, setCurrentGrade] = useState(
    profile?.currentGrade ?? 1
  );

  const [academicStatus, setAcademicStatus] =
    useState<AcademicStatus>(
      profile?.academicStatus ?? "enrolled"
    );

  const [majorType, setMajorType] =
    useState<MajorType>(
      profile?.majorType ?? "single"
    );

  const [additionalMajor, setAdditionalMajor] =
    useState(profile?.additionalMajor ?? "");
    const [admissionType, setAdmissionType] =
  useState<"freshman" | "transfer">(
    profile?.admissionType ?? "freshman"
  );

const [previousDepartment, setPreviousDepartment] =
  useState(profile?.previousDepartment ?? "");

const [recognizedCredits, setRecognizedCredits] =
  useState(String(profile?.recognizedCredits ?? 0));
  const [recognizedMajorCredits, setRecognizedMajorCredits] =
  useState(String(profile?.recognizedMajorCredits ?? 0));

const [recognizedGeneralCredits, setRecognizedGeneralCredits] =
  useState(String(profile?.recognizedGeneralCredits ?? 0));
const [includeRecognizedCredits, setIncludeRecognizedCredits] =
  useState(profile?.includeRecognizedCredits ?? false);
  const [gradeScale, setGradeScale] =
    useState<GradeScale>(saved.gradeScale);

  const [features, setFeatures] =
    useState<FeatureSettings>(
      saved.features ?? DEFAULT_FEATURES
    );

  const [error, setError] = useState("");

  const selectedUniversity = UNIVERSITIES_WITH_RESEARCH.find(
    (u) => u.id === universityId
  );

  const universityName =
    universityId === "other"
      ? customUniversity.trim()
      : selectedUniversity?.name ?? "";

  const isEditing = Boolean(profile);
  const filteredUniversities = UNIVERSITIES_WITH_RESEARCH.filter(
  (university) =>
    university.id !== "other" &&
    university.name
      .replace(/\s/g, "")
      .toLowerCase()
      .includes(
        universitySearch
          .replace(/\s/g, "")
          .toLowerCase()
      )
);

const visibleUniversities = Array.from(
  new Set([
    ...UNIVERSITIES_WITH_RESEARCH.filter(
      (university) =>
        university.id === universityId
    ),
    ...filteredUniversities.slice(0, 6),
    ...UNIVERSITIES_WITH_RESEARCH.filter(
      (university) =>
        university.id === "other"
    ),
  ])
);

  const storageError =
    settings.error ||
    courses.error ||
    requirement.error ||
    goal.error;
const changeUniversity = (id: string) => {
  if (id === universityId) return;

  setUniversityId(id);
  setCampus("");
  setCollege("");
  setDepartment("");
  setError("");

    const university = UNIVERSITIES_WITH_RESEARCH.find(
      (u) => u.id === id
    );

    if (university?.gradeScale) {
      setGradeScale(university.gradeScale);
    }

    if (!isEditing) {
      setFeatures({
        ...DEFAULT_FEATURES,
        ...university?.recommendedFeatures,
      });
    }
  };

  const validateStep = (currentStep: number) => {
    if (currentStep === 0) {
      if (!universityName) {
        return "대학교를 선택하거나 입력해 주세요.";
      }

      if (!department.trim()) {
        return "학과명을 입력해 주세요.";
      }

      if (
        !Number.isInteger(admissionYear) ||
        admissionYear < 1900 ||
        admissionYear > new Date().getFullYear() + 1
      ) {
        return "올바른 입학 연도를 선택해 주세요.";
      }
    }

    if (currentStep === 1) {
      if (admissionType === "transfer") {
  const total = Number(recognizedCredits);
  const major = Number(recognizedMajorCredits);
  const general = Number(recognizedGeneralCredits);

  if (
    !recognizedMajorCredits.trim() ||
    !recognizedGeneralCredits.trim() ||
    [major, general].some(
      (value) =>
        !Number.isFinite(value) ||
        value < 0 ||
        !Number.isInteger(value * 2)
    )
  ) {
    return "전공·교양 인정 학점을 올바르게 입력해 주세요.";
  }

  if (major + general > total) {
    return "전공·교양 인정 학점의 합계가 전체 인정 학점을 초과할 수 없습니다.";
  }
}
      if (admissionType === "transfer") {
  const credits = Number(recognizedCredits);

  if (
    !recognizedCredits.trim() ||
    !Number.isFinite(credits) ||
    credits < 0 ||
    !Number.isInteger(credits * 2)
  ) {
    return "인정 학점을 0 이상의 0.5학점 단위로 입력해 주세요.";
  }
}
      if (
        majorType !== "single" &&
        !additionalMajor.trim()
      ) {
        return "추가 전공명을 입력해 주세요.";
      }
    }

    if (currentStep === 2) {
      const incompatibleCourses =
        courses.value.filter((course) => {
          if (
            course.status !== "completed" ||
            !course.grade ||
            course.grade === "P" ||
            course.grade === "NP"
          ) {
            return false;
          }

          return (
            GRADE_POINTS[gradeScale][course.grade] ===
            undefined
          );
        });

      if (incompatibleCourses.length > 0) {
        return `선택한 성적 체계에서 사용할 수 없는 기존 성적이 ${incompatibleCourses.length}개 있습니다. 기존 성적 체계를 유지해 주세요.`;
      }

      const max = GRADE_MAX[gradeScale];

      if (
        requirement.value?.minGpa !== undefined &&
        requirement.value.minGpa > max
      ) {
        return "기존 졸업 최저 평점이 선택한 성적 체계의 만점을 초과합니다.";
      }

      if (
        goal.value.targetGpa !== undefined &&
        goal.value.targetGpa > max
      ) {
        return "기존 목표 평점이 선택한 성적 체계의 만점을 초과합니다.";
      }
    }

    return "";
  };

  const handleNext = () => {
    const validationError = validateStep(step);

    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setStep((prev) => Math.min(3, prev + 1));
  };

  const handleFinish = () => {
    if (storageError) {
      setError(
        "기존 데이터를 읽을 수 없습니다. 저장소 상태를 확인해 주세요."
      );
      return;
    }

    for (let i = 0; i < 3; i++) {
      const validationError = validateStep(i);

      if (validationError) {
        setStep(i);
        setError(validationError);
        return;
      }
    }

    const nextProfile: UserProfile = {
      includeRecognizedCredits:
  admissionType === "transfer" &&
  includeRecognizedCredits,
      recognizedMajorCredits:
  admissionType === "transfer"
    ? Number(recognizedMajorCredits)
    : 0,

recognizedGeneralCredits:
  admissionType === "transfer"
    ? Number(recognizedGeneralCredits)
    : 0,
      admissionType,
previousDepartment: previousDepartment.trim() || undefined,
recognizedCredits:
  admissionType === "transfer"
    ? Number(recognizedCredits)
    : 0,
      university: universityName,
campus: campus.trim() || undefined,
college: college.trim() || undefined,
department: department.trim(),
      admissionYear,
      currentGrade,
      academicStatus,
      majorType,
      additionalMajor:
        majorType === "single"
          ? undefined
          : additionalMajor.trim(),
    };

    const nextSettings: Settings = {
      ...saved,
      onboardingDone: true,
      profile: nextProfile,
      gradeScale,
      features,
    };

    const ok = settings.update(nextSettings);

    if (!ok) {
      setError(
        "설정을 저장하지 못했습니다. 다시 시도해 주세요."
      );
      return;
    }

    navigate("/", { replace: true });
  };

  const handleSkip = () => {
    if (isEditing) {
      navigate("/settings");
      return;
    }

    if (storageError) {
      setError(
        "저장소 오류가 발생했습니다. 데이터를 확인해 주세요."
      );
      return;
    }

    const ok = settings.update({
      ...saved,
      onboardingDone: true,
    });

    if (!ok) {
      setError("설정을 저장하지 못했습니다.");
      return;
    }

    navigate("/", { replace: true });
  };

  return (
    <div className="gc-onboarding">

      <aside className="ob-intro">

        <div className="ob-brand">
          <div className="ob-brand-icon">
            <CompassIcon />
          </div>

          <div>
            <strong>GradCompass</strong>
            <span>졸업나침반</span>
          </div>
        </div>

        <div className="ob-intro-content">

          <span className="ob-eyebrow">
            YOUR JOURNEY, YOUR DIRECTION
          </span>

          <h1>
            대학생활의 시작부터
            <br />
            졸업하는 그날까지.
          </h1>

          <p>
            나의 학점과 성적을 관리하고,
            <br />
            졸업까지의 여정을 계획해 보세요.
          </p>

          <div className="ob-intro-features">

            {[
              ["01", "나에게 맞는 학업 관리"],
              ["02", "한눈에 확인하는 졸업 현황"],
              ["03", "목표를 향한 체계적인 계획"],
            ].map(([number, title]) => (
              <div key={number}>
                <span>{number}</span>
                <strong>{title}</strong>
              </div>
            ))}

          </div>

        </div>

        <div className="ob-decoration">
          <CompassIcon />
        </div>

        <footer>
          GradCompass · University Life Planner
        </footer>

      </aside>

      <main className="ob-main">

        <div className="ob-container">

          <div className="ob-topline">
            <span>
              {isEditing
                ? "EDIT YOUR PROFILE"
                : "GETTING STARTED"}
            </span>

            <button
              type="button"
              className="ob-skip"
              onClick={handleSkip}
            >
              {isEditing ? "수정 취소" : "건너뛰기 →"}
            </button>
          </div>

          <div className="ob-steps">

            {STEPS.map((title, index) => (
              <div
                key={title}
                className={`ob-step ${
                  index === step
                    ? "active"
                    : index < step
                    ? "completed"
                    : ""
                }`}
              >
                <span>
                  {index < step ? "✓" : index + 1}
                </span>

                <small>{title}</small>
              </div>
            ))}

          </div>

          <div className="ob-progress">
            <div
              style={{
                width: `${(step + 1) * 25}%`,
              }}
            />
          </div>

          {/* STEP 1. 학교 정보 */}

          {step === 0 && (
            <section className="ob-section">

              <div className="ob-heading">
                <span>STEP 01</span>
                <h2>어느 학교에 다니고 있나요?</h2>

                <p>
                  학교와 학과 정보를 바탕으로
                  맞춤형 학업 환경을 설정합니다.
                </p>
              </div>

              <div className="ob-field">

<label htmlFor="ob-university-search">
  대학교 검색
</label>

<input
  id="ob-university-search"
  type="search"
  value={universitySearch}
  placeholder="대학교 이름을 검색하세요"
  onChange={(e) =>
    setUniversitySearch(e.target.value)
  }
/>

<small>
  {universitySearch.trim()
    ? `검색 결과 ${filteredUniversities.length}개`
    : `총 ${UNIVERSITIES_WITH_RESEARCH.length - 1}개 학교 검색 가능`}
</small>

{filteredUniversities.length === 0 && (
  <small>
    검색 결과가 없습니다. 기타 대학교를 선택해 주세요.
  </small>
)}

<small>
  출처: 한국대학교육협의회 · 데이터 기준일 2026.03.18
</small>

<div className="ob-school-grid">

  {visibleUniversities.map((university) => (
                    <button
                      key={university.id}
                      type="button"
                      aria-pressed={
                        universityId === university.id
                      }
                      className={`ob-choice ${
                        universityId === university.id
                          ? "selected"
                          : ""
                      }`}
                      onClick={() =>
                        changeUniversity(university.id)
                      }
                    >
                      <span className="ob-choice-icon">
                        {university.id === "hannam"
                          ? "H"
                          : "U"}
                      </span>

                      <strong>
  {university.name}
  {university.hasResearch && (
    <small
      style={{
        marginLeft: "8px",
        color: "#16a34a",
        fontSize: "11px",
        fontWeight: 600,
      }}
    >
      조사 자료 있음
    </small>
  )}
</strong>

                      <small>
                        {university.id === "hannam"
                          ? "한남대학교 학생"
                        : university.id === "other"
? "학교 정보 직접 입력"
: "대학교 선택"}
                      </small>

                    </button>
                  ))}

                </div>

              </div>

              {universityId === "other" && (
                <div className="ob-field">
                  <label htmlFor="ob-university">
                    대학교 이름
                  </label>

                  <input
                    id="ob-university"
                    value={customUniversity}
                    placeholder="대학교 이름을 입력하세요"
                    onChange={(e) => {
                      setCustomUniversity(e.target.value);
                      setError("");
                    }}
                  />
                </div>
              )}
<details
  style={{
    marginBottom: "20px",
    padding: "14px",
    border: "1px solid #dbe3ed",
    borderRadius: "12px",
  }}
>
  <summary
    style={{
      cursor: "pointer",
      fontSize: "14px",
      fontWeight: 600,
    }}
  >
    캠퍼스·단과대학 추가 설정 (선택)
  </summary>

  <div
    className="ob-field"
    style={{ marginTop: "16px" }}
  >
    <label htmlFor="ob-campus">
      캠퍼스
    </label>

    <input
      id="ob-campus"
      value={campus}
      placeholder="소속 캠퍼스"
      onChange={(e) => {
        setCampus(e.target.value);
        setCollege("");
        setError("");
      }}
    />
  </div>

  <div className="ob-field">
    <label htmlFor="ob-college">
      단과대학
    </label>

    <input
      id="ob-college"
      value={college}
      placeholder="소속 단과대학"
      onChange={(e) => {
        setCollege(e.target.value);
        setError("");
      }}
    />
  </div>

  <small>
    캠퍼스나 단과대학에 따라 졸업요건이
    다른 경우에만 입력해 주세요.
  </small>
</details>
              <div className="ob-field">

                <label htmlFor="ob-department">
                  학과
                </label>

                <input
                  id="ob-department"
                  list="ob-department-list"
                  value={department}
                  placeholder="학과명을 검색하거나 입력하세요"
                  onChange={(e) => {
                    setDepartment(e.target.value);
                    setError("");
                  }}
                />

                <datalist id="ob-department-list">
                  {selectedUniversity?.departments
                    .filter((name) => name !== "기타 학과")
                    .map((name) => (
                      <option key={name} value={name} />
                    ))}
                </datalist>

                <small>
                  목록에 없는 학과는 직접 입력할 수 있습니다.
                </small>

              </div>

              <div className="ob-field">
                <label htmlFor="ob-year">
                  입학 연도
                </label>

                <select
                  id="ob-year"
                  value={admissionYear}
                  onChange={(e) =>
                    setAdmissionYear(Number(e.target.value))
                  }
                >
                  {Array.from(
                    new Set([
                      ...ADMISSION_YEARS,
                      admissionYear,
                    ])
                  )
                    .sort((a, b) => b - a)
                    .map((year) => (
                      <option key={year} value={year}>
                        {year}학년도
                      </option>
                    ))}
                </select>

              </div>

            </section>
          )}

          {/* STEP 2. 학업 정보 */}

          {step === 1 && (
            <section className="ob-section">

              <div className="ob-heading">
                <span>STEP 02</span>
                <h2>현재 학업 상태를 알려주세요.</h2>
                <p>
                  나의 대학생활에 맞는 학업 정보를 설정합니다.
                </p>
              </div>

<div className="ob-field">
  <label>입학 유형</label>
  <select
    value={admissionType}
    onChange={(e) =>
      setAdmissionType(
        e.target.value as "freshman" | "transfer"
      )
    }
  >
    <option value="freshman">신입학</option>
    <option value="transfer">편입학</option>
  </select>
</div>

{admissionType === "transfer" && (
  <div className="ob-field">
    <label>편입 인정 학점</label>
    <input
      type="number"
      min={0}
      step={0.5}
      value={recognizedCredits}
      onChange={(e) =>
        setRecognizedCredits(e.target.value)
      }
      placeholder="대학에서 인정받은 학점"
    />
    <small>
      대학에서 공식적으로 인정받은 학점을 입력해 주세요.
    </small>
  </div>
)}

{admissionType === "transfer" && (
  <>
  <div className="ob-field">
  <label>인정 학점 계산 방식</label>

  <select
    value={includeRecognizedCredits ? "include" : "exclude"}
    onChange={(e) =>
      setIncludeRecognizedCredits(
        e.target.value === "include"
      )
    }
  >
    <option value="exclude">
      기존 이수 과목에 이미 포함되어 있음
    </option>

    <option value="include">
      기존 이수 과목과 별도로 합산
    </option>
  </select>

  <small>
    학점이 중복 계산되지 않도록 선택해 주세요.
  </small>
</div>
    <div className="ob-field">
      <label>전공 인정 학점</label>
      <input
        type="number"
        min={0}
        step={0.5}
        value={recognizedMajorCredits}
        onChange={(e) =>
          setRecognizedMajorCredits(e.target.value)
        }
      />
    </div>

    <div className="ob-field">
      <label>교양 인정 학점</label>
      <input
        type="number"
        min={0}
        step={0.5}
        value={recognizedGeneralCredits}
        onChange={(e) =>
          setRecognizedGeneralCredits(e.target.value)
        }
      />
    </div>

    <small>
      전공 및 교양 인정 학점은 전체 인정 학점에
      포함되는 학점입니다.
    </small>
  </>
)}

<div className="ob-field">
  <label>전과 이전 학과 (선택)</label>
  <input
    type="text"
    value={previousDepartment}
    onChange={(e) =>
      setPreviousDepartment(e.target.value)
    }
    placeholder="전과 경험이 있는 경우 입력"
  />
</div>

              <div className="ob-field">
                <label>현재 학년</label>

                <div className="ob-grade-grid">
                  {[1, 2, 3, 4, 5, 6].map((grade) => (
                    <button
                      key={grade}
                      type="button"
                      aria-pressed={currentGrade === grade}
                      className={`ob-small-choice ${
                        currentGrade === grade
                          ? "selected"
                          : ""
                      }`}
                      onClick={() => setCurrentGrade(grade)}
                    >
                      {grade}학년
                    </button>
                  ))}
                </div>
              </div>

              <div className="ob-field">
                <label>학적 상태</label>

                <div className="ob-option-grid">

                  {ACADEMIC_STATUS_OPTIONS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={
                        academicStatus === item.value
                      }
                      className={`ob-small-choice ${
                        academicStatus === item.value
                          ? "selected"
                          : ""
                      }`}
                      onClick={() =>
                        setAcademicStatus(item.value)
                      }
                    >
                      {item.label}
                    </button>
                  ))}

                </div>
              </div>

              <div className="ob-field">
                <label>전공 유형</label>

                <div className="ob-option-grid">

                  {MAJOR_TYPE_OPTIONS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={
                        majorType === item.value
                      }
                      className={`ob-small-choice ${
                        majorType === item.value
                          ? "selected"
                          : ""
                      }`}
                      onClick={() => {
                        setMajorType(item.value);
                        setError("");
                      }}
                    >
                      {item.label}
                    </button>
                  ))}

                </div>
              </div>

              {majorType !== "single" && (
                <div className="ob-field">
                  <label htmlFor="ob-major">
                    {majorType === "double"
                      ? "복수전공"
                      : "부전공"}
                  </label>

                  <input
                    id="ob-major"
                    value={additionalMajor}
                    placeholder="추가 전공명을 입력하세요"
                    onChange={(e) => {
                      setAdditionalMajor(e.target.value);
                      setError("");
                    }}
                  />
                </div>
              )}

              <div className="ob-notice">
                학업 정보는 프로필에 저장됩니다.
                복수전공 및 부전공의 별도 졸업 요건은
                직접 확인하여 설정해야 합니다.
              </div>

            </section>
          )}

          {/* STEP 3. 맞춤 설정 */}

          {step === 2 && (
            <section className="ob-section">

              <div className="ob-heading">
                <span>STEP 03</span>
                <h2>나에게 필요한 기능을 선택하세요.</h2>

                <p>
                  대학별 성적 체계와 필요한 관리 기능을
                  선택할 수 있습니다.
                </p>
              </div>

              <div className="ob-field">

                <label htmlFor="ob-scale">
                  성적 체계
                </label>

                <select
                  id="ob-scale"
                  value={String(gradeScale)}
                  onChange={(e) => {
                    const value = e.target.value;

                    setGradeScale(
                      value === "hannam"
                        ? "hannam"
                        : value === "4.3"
                        ? 4.3
                        : 4.5
                    );

                    setError("");
                  }}
                >
                  <option value="4.5">
                    일반 4.5 만점
                  </option>

                  <option value="4.3">
                    일반 4.3 만점
                  </option>

                  <option value="hannam">
                    한남대학교 성적 체계
                  </option>
                </select>

                <small>
                  소속 대학의 공식 성적 환산 기준을
                  확인해 주세요.
                </small>

              </div>

              <div className="ob-feature-list">

                {FEATURE_OPTIONS.map((feature) => (
                  <label
                    className="ob-feature"
                    key={feature.key}
                  >

                    <span className="ob-feature-icon">
                      {feature.icon}
                    </span>

                    <span className="ob-feature-text">
                      <strong>{feature.name}</strong>
                      <small>{feature.description}</small>
                    </span>

                    <span className="ob-switch">
                      <input
                        type="checkbox"
                        checked={features[feature.key]}
                        onChange={(e) =>
                          setFeatures((prev) => ({
                            ...prev,
                            [feature.key]: e.target.checked,
                          }))
                        }
                      />

                      <span className="ob-slider" />
                    </span>

                  </label>
                ))}

              </div>

              <div className="ob-notice">
                기능 선택은 맞춤형 화면 구성에 사용됩니다.
                기존 졸업 요건과 등록 데이터는 변경하거나
                삭제하지 않습니다.
              </div>

            </section>
          )}

          {/* STEP 4. 최종 확인 */}

          {step === 3 && (
            <section className="ob-section">

              <div className="ob-complete-icon">
                ✓
              </div>

              <div className="ob-heading centered">
                <span>READY TO START</span>
                <h2>나만의 졸업나침반이 준비됐어요!</h2>

                <p>
                  설정 내용을 확인하고 대학생활 관리를
                  시작해 보세요.
                </p>
              </div>

              <div className="ob-profile-card">

                <div className="ob-profile-avatar">
                  {universityName.slice(0, 1)}
                </div>

                <div>
                  <strong>{universityName}</strong>

{campus && <p>{campus} 캠퍼스</p>}

{college && <p>{college}</p>}

<p>{department}</p>

                  <small>
                    {admissionYear}학번 · {currentGrade}학년
                  </small>
                </div>

              </div>

              <div className="ob-review">

                {[
                  [
                    "학적 상태",
                    ACADEMIC_STATUS_OPTIONS.find(
                      (item) =>
                        item.value === academicStatus
                    )?.label ?? "",
                  ],
                  [
                    "전공 유형",
                    MAJOR_TYPE_OPTIONS.find(
                      (item) =>
                        item.value === majorType
                    )?.label ?? "",
                  ],
                  [
                    "성적 체계",
                    gradeScale === "hannam"
                      ? "한남대학교"
                      : `${gradeScale} 만점`,
                  ],
                  ...FEATURE_OPTIONS.map((feature) => [
                    feature.name,
                    features[feature.key]
                      ? "사용"
                      : "미사용",
                  ]),
                ].map(([label, value]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}

              </div>

              <div className="ob-notice">
                기존 과목, 성적, 졸업 요건 및 일정 데이터는
                그대로 유지됩니다. 졸업 요건은 이후 별도로
                설정할 수 있습니다.
              </div>

            </section>
          )}

          {error && (
            <div className="ob-error" role="alert">
              {error}
            </div>
          )}

          <div className="ob-actions">

            {step > 0 && (
              <button
                type="button"
                className="ob-secondary"
                onClick={() => {
                  setStep((prev) => prev - 1);
                  setError("");
                }}
              >
                ← 이전
              </button>
            )}

            <button
              type="button"
              className="ob-primary"
              onClick={
                step === 3
                  ? handleFinish
                  : handleNext
              }
            >
              {step === 3
                ? isEditing
                  ? "프로필 저장하기 ✓"
                  : "GradCompass 시작하기 →"
                : "다음 단계 →"}
            </button>

          </div>

          <p className="ob-bottom-note">
            설정은 언제든지 변경할 수 있습니다.
          </p>

        </div>

      </main>

    </div>
  );
}