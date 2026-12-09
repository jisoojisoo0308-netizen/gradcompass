
import { useState } from "react";
import type { Category, Course, GradeScale } from "../types";
import { GRADE_OPTIONS } from "../data/grades";
import { TERMS, CHAPEL_CATEGORY_ID } from "../data/categories";
import { validateCourse } from "../utils/validate";
import type { CourseInput, CourseErrors } from "../utils/validate";

interface Props {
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

const errorStyle = {
  color: "crimson",
  fontSize: 12,
  marginTop: 2,
};

const fieldStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: 2,
};

export default function CourseForm({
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

  const isChapel = input.categoryId === CHAPEL_CATEGORY_ID;

  const gradeOptions = isChapel
    ? ["P", "NP"]
    : GRADE_OPTIONS[scale];

  const set = <K extends keyof CourseInput>(
    key: K,
    value: CourseInput[K]
  ) =>
    setInput((prev) => ({
      ...prev,
      [key]: value,
    }));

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

    const { errors: found, duplicateWarning } =
      validateCourse(input, existing, initial?.id);

    setErrors(found);

    if (Object.keys(found).length > 0) return;

    if (
      duplicateWarning &&
      !window.confirm(duplicateWarning)
    ) return;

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
      setInput(toInput());
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      style={{
        display: "grid",
        gap: 12,
        maxWidth: 420,
      }}
    >
      <div style={fieldStyle}>
        <label>과목명</label>
        <input
          value={input.name}
          onChange={(e) => set("name", e.target.value)}
        />
        {errors.name && (
          <div style={errorStyle}>{errors.name}</div>
        )}
      </div>

      <div style={fieldStyle}>
        <label>이수 구분</label>
        <select
          value={input.categoryId}
          onChange={(e) => changeCategory(e.target.value)}
        >
          <option value="">선택</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {errors.categoryId && (
          <div style={errorStyle}>{errors.categoryId}</div>
        )}
      </div>

      <div style={fieldStyle}>
        <label>학점</label>
        <input
          type="text"
          inputMode="decimal"
          value={input.credits}
          disabled={isChapel}
          onChange={(e) => set("credits", e.target.value)}
        />
        {isChapel && (
          <small>채플은 0학점 과목입니다.</small>
        )}
        {errors.credits && (
          <div style={errorStyle}>{errors.credits}</div>
        )}
      </div>

      <div style={{ display: "flex", gap: 12 }}>
        <div style={fieldStyle}>
          <label>연도</label>
          <input
            type="text"
            inputMode="numeric"
            value={input.year}
            onChange={(e) => set("year", e.target.value)}
            style={{ width: 80 }}
          />
          {errors.year && (
            <div style={errorStyle}>{errors.year}</div>
          )}
        </div>

        <div style={fieldStyle}>
          <label>학기</label>
          <select
            value={input.term}
            onChange={(e) => set("term", e.target.value)}
          >
            {TERMS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          {errors.term && (
            <div style={errorStyle}>{errors.term}</div>
          )}
        </div>
      </div>

      <div style={fieldStyle}>
        <label>상태</label>
        <select
          value={input.status}
          onChange={(e) => {
            const status =
              e.target.value as CourseInput["status"];

            setInput((prev) => ({
              ...prev,
              status,
              grade:
                status === "inProgress" ? "" : prev.grade,
            }));
          }}
        >
          <option value="completed">이수 완료</option>
          <option value="inProgress">수강 중</option>
        </select>
      </div>

      <div style={fieldStyle}>
        <label>성적</label>
        <select
          value={input.grade}
          disabled={input.status === "inProgress"}
          onChange={(e) => set("grade", e.target.value)}
        >
          <option value="">선택</option>
          {gradeOptions.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        {errors.grade && (
          <div style={errorStyle}>{errors.grade}</div>
        )}
      </div>

      <label>
        <input
          type="checkbox"
          checked={input.isRetake}
          onChange={(e) => set("isRetake", e.target.checked)}
        />{" "}
        재수강
      </label>

      {saveFailed && (
        <div style={errorStyle}>
          저장하지 못했습니다. 다시 시도해 주세요.
        </div>
      )}

      <div style={{ display: "flex", gap: 8 }}>
        <button type="submit">
          {initial ? "수정" : "추가"}
        </button>

        {onCancel && (
          <button type="button" onClick={onCancel}>
            취소
          </button>
        )}
      </div>
    </form>
  );
}
