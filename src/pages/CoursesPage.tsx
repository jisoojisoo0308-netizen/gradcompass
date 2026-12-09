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
  const categories = DEFAULT_CATEGORIES; // 이후 졸업 요건 설정과 연결함
  const scale = settings.value.gradeScale;

  const handleAdd = (course: Course): boolean =>
    courses.update([...courses.value, course]);

  const categoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name ?? "-";

  return (
    <div>
      <h2>이수 과목</h2>

      {courses.error && (
        <p style={{ color: "crimson" }}>{STORAGE_MESSAGES[courses.error]}</p>
      )}

      <h3>과목 추가</h3>
      <CourseForm
        scale={scale}
        categories={categories}
        existing={courses.value}
        onSubmit={handleAdd}
      />

      <h3 style={{ marginTop: 32 }}>
        과목 목록 (이수 학점 합계: {sumEarnedCredits(courses.value)}학점)
      </h3>

      {courses.value.length === 0 ? (
        <p>아직 등록된 과목이 없습니다. 과목을 추가해 보세요.</p>
      ) : (
        <ul>
          {courses.value.map((c) => (
            <li key={c.id}>
              {c.name} · {c.credits}학점 · {categoryName(c.categoryId)} ·{" "}
              {c.year}년 {c.term} ·{" "}
              {c.status === "completed" ? `이수 완료(${c.grade})` : "수강 중"}
              {c.isRetake ? " · 재수강" : ""}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}