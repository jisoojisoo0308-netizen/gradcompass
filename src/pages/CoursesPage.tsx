
import { useState } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import { DEFAULT_CATEGORIES } from "../data/categories";
import type { Course, Settings } from "../types";
import CourseForm from "../components/CourseForm";
import { sumEarnedCredits } from "../utils/calc";

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

const STORAGE_MESSAGES = {
  unavailable: "이 환경에서는 데이터가 저장되지 않습니다",
  corrupted: "데이터를 읽을 수 없습니다",
  quota: "저장 공간이 부족합니다. 백업 후 데이터를 정리하세요",
};

export default function CoursesPage() {
  const courses = useLocalStorage<Course[]>(STORAGE_KEYS.courses, []);
  const settings = useLocalStorage<Settings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );

  const [editingId, setEditingId] = useState<string | null>(null);

  const categories = DEFAULT_CATEGORIES;
  const scale = settings.value.gradeScale;

  const editingCourse = courses.value.find(
    (c) => c.id === editingId
  );

  // 과목 추가
  const handleAdd = (course: Course): boolean =>
    courses.update([...courses.value, course]);

  // 과목 수정
  const handleEdit = (course: Course): boolean => {
    const next = courses.value.map((c) =>
      c.id === course.id ? course : c
    );

    const ok = courses.update(next);

    if (ok) {
      setEditingId(null);
    }

    return ok;
  };

  // 과목 삭제
  const handleDelete = (course: Course) => {
    const confirmed = window.confirm(
      `"${course.name}" 과목을 삭제하시겠습니까?\n\n` +
      "삭제하면 이수 학점, 평균 평점, 졸업 요건 충족률 및 " +
      "졸업 가능 여부 판정에 영향을 줄 수 있습니다.\n\n" +
      "삭제한 과목은 자동으로 복구되지 않습니다."
    );

    if (!confirmed) return;

    const next = courses.value.filter(
      (c) => c.id !== course.id
    );

    const ok = courses.update(next);

    if (ok && editingId === course.id) {
      setEditingId(null);
    }
  };

  const categoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name ?? "-";

  return (
    <div>
      <h2>이수 과목</h2>

      {courses.error && (
        <p style={{ color: "crimson" }}>
          {STORAGE_MESSAGES[courses.error]}
        </p>
      )}

      <h3>{editingCourse ? "과목 수정" : "과목 추가"}</h3>

      <CourseForm
        key={editingCourse?.id ?? "add"}
        scale={scale}
        categories={categories}
        existing={courses.value}
        initial={editingCourse}
        onSubmit={editingCourse ? handleEdit : handleAdd}
        onCancel={
          editingCourse
            ? () => setEditingId(null)
            : undefined
        }
      />

      <h3 style={{ marginTop: 32 }}>
        과목 목록 (이수 학점 합계:{" "}
        {sumEarnedCredits(courses.value)}학점)
      </h3>

      {courses.value.length === 0 ? (
        <p>아직 등록된 과목이 없습니다. 과목을 추가해 보세요.</p>
      ) : (
        <ul>
          {courses.value.map((c) => (
            <li key={c.id} style={{ marginBottom: 12 }}>
              {c.name} · {c.credits}학점 ·{" "}
              {categoryName(c.categoryId)} ·{" "}
              {c.year}년 {c.term} ·{" "}
              {c.status === "completed"
                ? `이수 완료(${c.grade})`
                : "수강 중"}
              {c.isRetake ? " · 재수강" : ""}

              <span
                style={{
                  display: "inline-flex",
                  gap: 8,
                  marginLeft: 12,
                }}
              >
                <button
                  type="button"
                  onClick={() => setEditingId(c.id)}
                  disabled={editingId === c.id}
                >
                  수정
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(c)}
                  style={{ color: "crimson" }}
                >
                  삭제
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
