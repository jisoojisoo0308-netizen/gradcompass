import { useState } from "react";
import {
  searchCatalogCourses,
  type CatalogCourse,
} from "../data/courseCatalog";

interface Props {
  university: string;
  department: string;
  admissionYear?: number;
  onSelect: (course: CatalogCourse) => void;
}

export default function CourseCatalogSearch({
  university,
  department,
  admissionYear,
  onSelect,
}: Props) {
  const [query, setQuery] = useState("");

  const results = searchCatalogCourses(
    university,
    department,
    query,
    admissionYear
  );

  if (
    university.replace(/\s+/g, "") !== "한남대학교" ||
    department.replace(/\s+/g, "") !== "경영정보학과" ||
    admissionYear !== 2026
  ) {
    return null;
  }

  return (
    <section className="catalog-search">
      <div className="catalog-title">
        2026학년도 교육과정 과목 검색
      </div>

      <p className="catalog-description">
        한남대학교 경영정보학과 2026학번 전용
        과목 검색입니다.
        과목명이나 과목코드를 검색하면 학점과
        이수 구분을 불러올 수 있습니다.
      </p>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="예: 데이터베이스, 10990"
      />

      {query.trim() && results.length === 0 && (
        <p className="catalog-description">
          등록된 교육과정 자료에서 검색 결과를
          찾지 못했습니다. 직접 등록해 주세요.
        </p>
      )}

      {results.length > 0 && (
        <div className="catalog-results">
          {results.map((course) => (
            <button
              type="button"
              className="catalog-result"
              key={course.code}
              onClick={() => {
                onSelect(course);
                setQuery("");
              }}
            >
              <strong>{course.name}</strong>
              <span>
                {course.code} · {course.credits}학점
                · {course.year}학년 {course.term}
              </span>
            </button>
          ))}
        </div>
      )}

      <small className="catalog-description">
        2026학년도 일부 조사 자료입니다.
        전체 교육과정이 포함된 것은 아니며,
        실제 학점과 이수 구분을 확인한 후
        등록해 주세요.
      </small>
    </section>
  );
}