import CourseCatalogSearch from "./CourseCatalogSearch";
import { useState } from "react";
import type { Category, Course, GradeScale } from "../types";
import { GRADE_OPTIONS } from "../data/grades";
import { TERMS, CHAPEL_CATEGORY_ID } from "../data/categories";
import { validateCourse } from "../utils/validate";
import type { CourseInput, CourseErrors } from "../utils/validate";

interface Props {
  university?: string;
  department?: string;
  admissionYear?: number;
  scale: GradeScale;
  categories: Category[];
  existing: Course[];
  initial?: Course;
  onSubmit: (course: Course) => boolean;
  onCancel?: () => void;
}

function toInput(initial?: Course): CourseInput {
  if (initial) {
    return {
      name: initial.name,
      credits: String(initial.credits),
      categoryId: initial.categoryId,
      year: String(initial.year),
      term: initial.term,
      status: initial.status,
      grade: initial.grade ?? "",
      isRetake: initial.isRetake,
    };
  }

  return {
    name: "",
    credits: "",
    categoryId: "",
    year: String(new Date().getFullYear()),
    term: "1학기",
    status: "completed",
    grade: "",
    isRetake: false,
  };
}

export default function CourseForm({
  university = "",
  department = "",
  admissionYear,
  scale,
  categories,
  existing,
  initial,
  onSubmit,
  onCancel,
}: Props) {
  const [input, setInput] = useState<CourseInput>(
    toInput(initial)
  );

  const [errors, setErrors] = useState<CourseErrors>({});
  const [saveFailed, setSaveFailed] = useState(false);

  const isChapel =
    input.categoryId === CHAPEL_CATEGORY_ID;

  const gradeOptions = isChapel
    ? ["P", "NP"]
    : GRADE_OPTIONS[scale];

  const set = <K extends keyof CourseInput>(
    key: K,
    value: CourseInput[K]
  ) => {
    setInput((prev) => ({
      ...prev,
      [key]: value,
    }));
    setSaveFailed(false);
  };

  const changeCategory = (categoryId: string) => {
    setInput((prev) => ({
      ...prev,
      categoryId,
      credits:
        categoryId === CHAPEL_CATEGORY_ID
          ? "0"
          : prev.categoryId === CHAPEL_CATEGORY_ID
          ? ""
          : prev.credits,
      grade:
        categoryId === CHAPEL_CATEGORY_ID
          ? ["P", "NP"].includes(prev.grade)
            ? prev.grade
            : ""
          : prev.grade,
    }));

    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveFailed(false);

    const { errors: found, duplicateWarning } =
      validateCourse(input, existing, initial?.id);

    setErrors(found);

    if (Object.keys(found).length > 0) return;

    if (
      input.status === "completed" &&
      !gradeOptions.some((grade) => grade === input.grade)
    ) {
      setErrors({
        ...found,
        grade: "현재 성적 체계에 맞는 성적을 선택해 주세요.",
      });
      return;
    }

    if (
      duplicateWarning &&
      !window.confirm(duplicateWarning)
    ) {
      return;
    }

    const course: Course = {
      id: initial?.id ?? crypto.randomUUID(),
      name: input.name.trim(),
      credits: Number(input.credits),
      categoryId: input.categoryId,
      year: Number(input.year),
      term: input.term as Course["term"],
      status: input.status,
      grade:
        input.status === "completed"
          ? (input.grade as Course["grade"])
          : undefined,
      isRetake: input.isRetake,
    };

    const ok = onSubmit(course);

    setSaveFailed(!ok);

    if (ok && !initial) {
      setInput({
        ...toInput(),
        year: input.year,
        term: input.term,
        status: input.status,
      });
      setErrors({});
    }
  };

  return (
    <form
      className="cp-form"
      onSubmit={handleSubmit}
      noValidate
    >
  <CourseCatalogSearch
  university={university}
  department={department}
  admissionYear={admissionYear}
  onSelect={(course) => {
    setInput((prev) => ({
      ...prev,
      name: course.name,
      credits: String(course.credits),
      categoryId: categories.some(
        (c) => c.id === course.categoryId
      )
        ? course.categoryId
        : "",
      grade: "",
    }));

    setErrors({});
    setSaveFailed(false);
  }}
/>
      
      <div className="cp-form-grid">
        <div className="cp-field cp-field-wide">
          <label htmlFor="course-name">
            과목명 <span>*</span>
          </label>

          <input
            id="course-name"
            placeholder="예: 경영학원론"
            value={input.name}
            onChange={(e) => set("name", e.target.value)}
          />

          {errors.name && (
            <small className="cp-field-error">
              {errors.name}
            </small>
          )}
        </div>

        <div className="cp-field">
          <label htmlFor="course-category">
            이수 구분 <span>*</span>
          </label>

          <select
            id="course-category"
            value={input.categoryId}
            onChange={(e) => changeCategory(e.target.value)}
          >
            <option value="">이수 구분 선택</option>

            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {errors.categoryId && (
            <small className="cp-field-error">
              {errors.categoryId}
            </small>
          )}
        </div>

        <div className="cp-field">
          <label htmlFor="course-credits">
            학점 <span>*</span>
          </label>

          <input
            id="course-credits"
            type="text"
            inputMode="decimal"
            placeholder="예: 3"
            value={input.credits}
            disabled={isChapel}
            onChange={(e) => set("credits", e.target.value)}
          />

          {isChapel && (
            <small className="cp-field-hint">
              채플은 0학점 과목입니다.
            </small>
          )}

          {errors.credits && (
            <small className="cp-field-error">
              {errors.credits}
            </small>
          )}
        </div>

        <div className="cp-field">
          <label htmlFor="course-year">
            학년도 <span>*</span>
          </label>

          <input
            id="course-year"
            type="text"
            inputMode="numeric"
            value={input.year}
            onChange={(e) => set("year", e.target.value)}
          />

          {errors.year && (
            <small className="cp-field-error">
              {errors.year}
            </small>
          )}
        </div>

        <div className="cp-field">
          <label htmlFor="course-term">
            학기 <span>*</span>
          </label>

          <select
            id="course-term"
            value={input.term}
            onChange={(e) => set("term", e.target.value)}
          >
            {TERMS.map((term) => (
              <option key={term} value={term}>
                {term}
              </option>
            ))}
          </select>

          {errors.term && (
            <small className="cp-field-error">
              {errors.term}
            </small>
          )}
        </div>

        <div className="cp-field">
          <label htmlFor="course-status">
            이수 상태
          </label>

          <select
            id="course-status"
            value={input.status}
            onChange={(e) => {
              const status =
                e.target.value as CourseInput["status"];

              setInput((prev) => ({
                ...prev,
                status,
                grade:
                  status === "inProgress"
                    ? ""
                    : prev.grade,
              }));
            }}
          >
            <option value="completed">이수 완료</option>
            <option value="inProgress">수강 중</option>
          </select>
        </div>

        <div className="cp-field">
          <label htmlFor="course-grade">
            성적
            {input.status === "completed" && (
              <span> *</span>
            )}
          </label>

          <select
            id="course-grade"
            value={input.grade}
            disabled={input.status === "inProgress"}
            onChange={(e) => set("grade", e.target.value)}
          >
            <option value="">성적 선택</option>

            {gradeOptions.map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </select>

          {input.status === "inProgress" && (
            <small className="cp-field-hint">
              수강 완료 후 성적을 입력할 수 있습니다.
            </small>
          )}

          {errors.grade && (
            <small className="cp-field-error">
              {errors.grade}
            </small>
          )}
        </div>
      </div>

      <div className="cp-retake-box">
        <label>
          <input
            type="checkbox"
            checked={input.isRetake}
            onChange={(e) =>
              set("isRetake", e.target.checked)
            }
          />
          <div>
            <strong>재수강 과목</strong>
            <small>
              이전에 수강했던 과목을 다시 수강하는 경우 선택하세요.
            </small>
          </div>
        </label>
      </div>

      {saveFailed && (
        <div className="cp-error" role="alert">
          저장하지 못했습니다. 다시 시도해 주세요.
        </div>
      )}

      <div className="cp-form-actions">
        {onCancel && (
          <button
            type="button"
            className="cp-secondary"
            onClick={onCancel}
          >
            취소
          </button>
        )}

        <button type="submit" className="cp-primary">
          {initial ? "변경 사항 저장" : "+ 과목 등록"}
        </button>
      </div>
    </form>
  );
}