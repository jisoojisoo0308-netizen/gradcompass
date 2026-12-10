import { useState } from "react";
import type {
  Course,
  Category,
  GradeScale,
} from "../types";
import { parseBulkCourses } from "../utils/bulkCourses";

interface Props {
  categories: Category[];
  scale: GradeScale;
  existing: Course[];
  onImport: (courses: Course[]) => boolean;
}

export default function BulkCourseImport({
  categories,
  scale,
  existing,
  onImport,
}: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<Course[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const example =
    "과목명,학점,이수구분,학년도,학기,성적\n" +
    "경영학원론,3,전공기초,2026,1학기,A+\n" +
    "데이터베이스,3,전공필수,2026,2학기,A0";

  const handlePreview = () => {
    const result = parseBulkCourses(
      text,
      categories,
      scale,
      existing
    );

    setPreview(result.courses);
    setErrors(result.errors);
    setMessage("");
  };

  const handleImport = () => {
    const result = parseBulkCourses(
      text,
      categories,
      scale,
      existing
    );

    setErrors(result.errors);
    setPreview(result.courses);

    if (
      result.errors.length > 0 ||
      result.courses.length === 0
    ) {
      return;
    }

    if (onImport(result.courses)) {
      setMessage(
        `${result.courses.length}개 과목이 등록되었습니다.`
      );
      setText("");
      setPreview([]);
      setErrors([]);
    } else {
      setMessage("저장에 실패했습니다.");
    }
  };

  return (
    <section className="bulk-import">
      <div className="bulk-header">
        <div>
          <h3>성적표 일괄 등록</h3>
          <p>여러 과목을 한 번에 등록하세요.</p>
        </div>

        <button
          type="button"
          className="cp-primary"
          onClick={() => setOpen(!open)}
        >
          {open ? "닫기" : "일괄 등록"}
        </button>
      </div>

      {open && (
        <div className="bulk-content">
          <p>
            엑셀에서 6개 열을 복사하거나
            아래 형식으로 입력해 주세요.
          </p>

          <div className="bulk-format">
            과목명 · 학점 · 이수구분 · 학년도 · 학기 · 성적
          </div>

          <p>
            이수 구분:{" "}
            {categories.map((c) => c.name).join(", ")}
          </p>

          <button
            type="button"
            className="cp-secondary"
            onClick={() => {
              setText(example);
              setPreview([]);
              setErrors([]);
              setMessage("");
            }}
          >
            예시 불러오기
          </button>

          <textarea
            rows={8}
            value={text}
            placeholder={example}
            onChange={(e) => {
              setText(e.target.value);
              setPreview([]);
              setErrors([]);
              setMessage("");
            }}
          />

          <button
            type="button"
            className="cp-primary"
            onClick={handlePreview}
            disabled={!text.trim()}
          >
            등록 내용 확인
          </button>

          {errors.length > 0 && (
            <div className="bulk-errors">
              {errors.map((error, index) => (
                <p key={index}>{error}</p>
              ))}
            </div>
          )}

          {preview.length > 0 && (
            <div className="bulk-preview">
              <strong>
                등록 예정 {preview.length}개 과목
              </strong>

              {preview.map((course) => (
                <div
                  className="bulk-preview-row"
                  key={course.id}
                >
                  <strong>{course.name}</strong>
                  <span>{course.credits}학점</span>
                  <span>
                    {course.grade ?? "수강 중"}
                  </span>
                </div>
              ))}

              <button
                type="button"
                className="cp-primary"
                disabled={errors.length > 0}
                onClick={handleImport}
              >
                {preview.length}개 과목 일괄 등록
              </button>
            </div>
          )}

          {message && (
            <p className="bulk-message" role="status">
              {message}
            </p>
          )}
        </div>
      )}
    </section>
  );
}