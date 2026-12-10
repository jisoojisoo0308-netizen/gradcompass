import BulkCourseImport from "../components/BulkCourseImport";
import { useState } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import { getCourseCategories, TERMS } from "../data/categories";
import { GRADE_MAX } from "../data/grades";
import type { Course, Settings } from "../types";
import CourseForm from "../components/CourseForm";
import { sumEarnedCredits, calcGpa } from "../utils/calc";
import "./CoursesPage.css";

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

const STORAGE_MESSAGES = {
  unavailable: "이 환경에서는 데이터가 저장되지 않습니다.",
  corrupted: "데이터를 읽을 수 없습니다.",
  quota: "저장 공간이 부족합니다. 백업 후 데이터를 정리하세요.",
};

export default function CoursesPage() {
  const courses = useLocalStorage<Course[]>(
    STORAGE_KEYS.courses,
    []
  );

  const settings = useLocalStorage<Settings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [termFilter, setTermFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [message, setMessage] = useState("");

const categories = getCourseCategories(
  settings.value.profile?.majorType
);
  const scale = settings.value.gradeScale;

  const editingCourse = courses.value.find(
    (c) => c.id === editingId
  );

  const earnedCredits = sumEarnedCredits(courses.value);
  const gpa = calcGpa(courses.value, scale);

  const inProgressCount = courses.value.filter(
    (c) => c.status === "inProgress"
  ).length;

  const years = Array.from(
    new Set(courses.value.map((c) => c.year))
  ).sort((a, b) => b - a);

  const categoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name ?? "-";

  const filteredCourses = courses.value
    .filter((c) => {
      const matchesSearch = c.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      return (
        matchesSearch &&
        (!yearFilter || String(c.year) === yearFilter) &&
        (!termFilter || c.term === termFilter) &&
        (!categoryFilter || c.categoryId === categoryFilter) &&
        (!statusFilter || c.status === statusFilter)
      );
    })
    .sort(
      (a, b) =>
        b.year - a.year ||
        TERMS.indexOf(b.term) - TERMS.indexOf(a.term) ||
        a.name.localeCompare(b.name, "ko")
    );

  const filteredGpa = calcGpa(filteredCourses, scale);

  const resetFilters = () => {
    setSearch("");
    setYearFilter("");
    setTermFilter("");
    setCategoryFilter("");
    setStatusFilter("");
  };

  const openAdd = () => {
    setEditingId(null);
    setMessage("");
    setFormOpen(true);
  };

  const closeForm = () => {
    setEditingId(null);
    setFormOpen(false);
  };

  const handleAdd = (course: Course): boolean => {
    const ok = courses.update([...courses.value, course]);

    if (ok) {
      setMessage(`"${course.name}" 과목이 등록되었습니다.`);
      resetFilters();
    }

    return ok;
  };

  const handleEdit = (course: Course): boolean => {
    const ok = courses.update(
      courses.value.map((c) =>
        c.id === course.id ? course : c
      )
    );

    if (ok) {
      closeForm();
      setMessage(`"${course.name}" 과목이 수정되었습니다.`);
    }

    return ok;
  };

  const handleDelete = (course: Course) => {
    const confirmed = window.confirm(
      `"${course.name}" 과목을 삭제하시겠습니까?\n\n` +
      "삭제하면 이수 학점, 평균 평점 및 졸업 판정에 영향을 줄 수 있습니다.\n\n" +
      "삭제한 과목은 자동으로 복구되지 않습니다."
    );

    if (!confirmed) return;

    const ok = courses.update(
      courses.value.filter((c) => c.id !== course.id)
    );

    if (ok) {
      if (editingId === course.id) closeForm();
      setMessage(`"${course.name}" 과목이 삭제되었습니다.`);
    } else {
      setMessage("");
    }
  };

  const startEdit = (course: Course) => {
    setEditingId(course.id);
    setFormOpen(true);
    setMessage("");

    window.requestAnimationFrame(() => {
      document
        .getElementById("course-form-section")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    });
  };

  const gradeClass = (grade?: string) => {
    if (!grade) return "neutral";
    if (grade.startsWith("A") || grade === "P") return "good";
    if (grade.startsWith("B")) return "blue";
    if (grade === "F" || grade === "NP") return "bad";
    return "neutral";
  };

  const metrics = [
    {
      label: "전체 등록 과목",
      value: courses.value.length,
      unit: "개",
      description: "등록된 전체 과목",
      color: "purple",
      icon: "▤",
    },
    {
      label: "총 이수 학점",
      value: earnedCredits,
      unit: "학점",
      description: "취득 완료 학점",
      color: "blue",
      icon: "✓",
    },
    {
      label: "현재 평균 평점",
      value: gpa === null ? "-" : gpa.toFixed(2),
      unit: `/ ${GRADE_MAX[scale]}`,
      description: "전체 학기 누적 평점",
      color: "green",
      icon: "↗",
    },
    {
      label: "수강 중인 과목",
      value: inProgressCount,
      unit: "개",
      description: "현재 수강 중인 과목",
      color: "orange",
      icon: "◷",
    },
  ];

  return (
    <div className="gc-courses">
      <header className="cp-header">
        <div>
          <span className="cp-eyebrow">
            ACADEMIC MANAGEMENT
          </span>
          <h2>이수 과목</h2>
          <p>수강 과목과 성적을 체계적으로 관리하세요.</p>
        </div>

        <button
          type="button"
          className="cp-primary"
          onClick={openAdd}
        >
          + 과목 추가
        </button>
      </header>

      {courses.error && (
        <div className="cp-error" role="alert">
          {STORAGE_MESSAGES[courses.error]}
        </div>
      )}

      {settings.error && (
        <div className="cp-error" role="alert">
          성적 체계 설정을 불러오지 못했습니다.
        </div>
      )}

      {message && (
        <div className="cp-success" role="status">
          ✓ {message}
        </div>
      )}

      <div className="cp-summary">
        {metrics.map((item) => (
          <section className="cp-card cp-metric" key={item.label}>
            <div className="cp-metric-heading">
              <span className={`cp-icon ${item.color}`}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </div>

            <div className="cp-number">
              {item.value}
              <small>{item.unit}</small>
            </div>

            <p>{item.description}</p>
          </section>
        ))}
      </div>

      {formOpen && (
        <section
          className="cp-card cp-form-section"
          id="course-form-section"
        >
          <div className="cp-section-heading">
            <div>
              <h3>{editingCourse ? "과목 수정" : "새 과목 등록"}</h3>
              <p>과목 정보와 성적을 입력해 주세요.</p>
            </div>

            <button
              type="button"
              className="cp-secondary"
              onClick={closeForm}
            >
              닫기 ×
            </button>
          </div>

          <CourseForm
          university={settings.value.profile?.university ?? ""}
department={settings.value.profile?.department ?? ""}
            key={editingCourse?.id ?? "add"}
            scale={scale}
            categories={categories}
            existing={courses.value}
            initial={editingCourse}
            onSubmit={editingCourse ? handleEdit : handleAdd}
            onCancel={closeForm}
          />
        </section>
      )}

      <section className="cp-card">
        <div className="cp-section-heading">
          <div>
            <BulkCourseImport
  categories={categories}
  scale={scale}
  existing={courses.value}
  onImport={(newCourses) =>
    courses.update([
      ...courses.value,
      ...newCourses,
    ])
  }
/>
            <h3>과목 목록</h3>
            <p>학기 및 이수 구분별로 과목을 확인하세요.</p>
          </div>

          <span className="cp-count">
            총 {courses.value.length}개 과목
          </span>
        </div>

        <div className="cp-filters">
          <input
            aria-label="과목명 검색"
            placeholder="과목명 검색..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            aria-label="학년도 필터"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
          >
            <option value="">전체 학년도</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}년
              </option>
            ))}
          </select>

          <select
            aria-label="학기 필터"
            value={termFilter}
            onChange={(e) => setTermFilter(e.target.value)}
          >
            <option value="">전체 학기</option>
            {TERMS.map((term) => (
              <option key={term} value={term}>
                {term}
              </option>
            ))}
          </select>

          <select
            aria-label="이수 구분 필터"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">전체 이수 구분</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            aria-label="이수 상태 필터"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">전체 상태</option>
            <option value="completed">이수 완료</option>
            <option value="inProgress">수강 중</option>
          </select>

          <button
            type="button"
            className="cp-secondary"
            onClick={resetFilters}
          >
            초기화
          </button>
        </div>

        <div className="cp-result-summary">
          <span>
            검색 결과 <strong>{filteredCourses.length}개</strong>
          </span>
          <span>
            이수 학점 <strong>{sumEarnedCredits(filteredCourses)}학점</strong>
          </span>
          <span>
            평균 평점{" "}
            <strong>
              {filteredGpa === null ? "-" : filteredGpa.toFixed(2)}
            </strong>
          </span>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="cp-empty">
            <div className="cp-empty-icon">▤</div>
            <h3>
              {courses.value.length === 0
                ? "등록된 과목이 없습니다."
                : "검색 조건에 맞는 과목이 없습니다."}
            </h3>
            <p>
              {courses.value.length === 0
                ? "첫 번째 과목을 등록하고 성적 관리를 시작하세요."
                : "검색어나 필터 조건을 변경해 주세요."}
            </p>

            <button
              type="button"
              className="cp-primary"
              onClick={
                courses.value.length === 0
                  ? openAdd
                  : resetFilters
              }
            >
              {courses.value.length === 0
                ? "+ 과목 등록하기"
                : "필터 초기화"}
            </button>
          </div>
        ) : (
          <div className="cp-table-wrap">
            <table className="cp-table">
              <thead>
                <tr>
                  <th>과목명</th>
                  <th>학년도·학기</th>
                  <th>이수 구분</th>
                  <th>학점</th>
                  <th>성적</th>
                  <th>상태</th>
                  <th>관리</th>
                </tr>
              </thead>

              <tbody>
                {filteredCourses.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong className="cp-course-name">
                        {c.name}
                      </strong>
                      {c.isRetake && (
                        <span className="cp-retake">재수강</span>
                      )}
                    </td>

                    <td>{c.year}년 {c.term}</td>

                    <td>
                      <span className="cp-category">
                        {categoryName(c.categoryId)}
                      </span>
                    </td>

                    <td>{c.credits}</td>

                    <td>
                      <span className={`cp-grade ${gradeClass(c.grade)}`}>
                        {c.status === "completed" ? c.grade ?? "-" : "-"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`cp-status ${
                          c.status === "completed"
                            ? "completed"
                            : "progress"
                        }`}
                      >
                        {c.status === "completed"
                          ? "이수 완료"
                          : "수강 중"}
                      </span>
                    </td>

                    <td>
                      <div className="cp-actions">
                        <button
                          type="button"
                          className="cp-edit"
                          onClick={() => startEdit(c)}
                          disabled={editingId === c.id}
                        >
                          수정
                        </button>

                        <button
                          type="button"
                          className="cp-delete"
                          onClick={() => handleDelete(c)}
                        >
                          삭제
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="cp-note">
        <strong>성적 계산 안내</strong>
        <p>
          설정에서 선택한 성적 체계를 기준으로 평균 평점이 계산됩니다.
          P/NP 과목은 평균 평점 계산에서 제외됩니다.
          재수강 표시는 관리용이며 기존 성적을 자동으로 대체하지 않습니다.
        </p>
      </div>
    </div>
  );
}