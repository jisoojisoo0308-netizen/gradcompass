import { useState } from "react";
import {
  searchCatalogCourses,
  type CatalogCourse,
} from "../data/courseCatalog";

interface Props {
  university: string;
  department: string;
  onSelect: (course: CatalogCourse) => void;
}

export default function CourseCatalogSearch({
  university,
  department,
  onSelect,
}: Props) {
  const [query, setQuery] = useState("");

  const results = searchCatalogCourses(
    university,
    department,
    query
  );

  if (
    university !== "한남대학교" ||
    department !== "경영정보학과"
  ) {
    return null;
  }

  return (
    <section className="catalog-search">
      <div className="catalog-title">
        교육과정 과목 검색
      </div>

      <p className="catalog-description">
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
          검색 결과가 없습니다. 직접 등록해 주세요.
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
              </span>
            </button>
          ))}
        </div>
      )}

      <small className="catalog-description">
        2026학년도 일부 조사 자료입니다.
        실제 이수 구분을 확인한 후 등록해 주세요.
      </small>
    </section>
  );
}