import type { BulkDraft } from "../utils/bulkCourses";
import readXlsxFile from "read-excel-file/browser";
import { useState, useEffect } from "react";
import { createWorker } from "tesseract.js";
import type {
  Course,
  Category,
  GradeScale,
  Settings,
} from "../types";
import { parseBulkCourses } from "../utils/bulkCourses";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import { TERMS } from "../data/categories";

interface Props {
  categories: Category[];
  scale: GradeScale;
  existing: Course[];
  onImport: (courses: Course[]) => boolean;
}

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

export default function BulkCourseImport({
  categories,
  scale,
  existing,
  onImport,
}: Props) {
  const settings = useLocalStorage<Settings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );

  const profile = settings.value.profile;

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ocrRaw, setOcrRaw] = useState("");
  const [ocrReview, setOcrReview] = useState(false);
  const [ocrConfirmed, setOcrConfirmed] = useState(false);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<Course[]>([]);
  const [drafts, setDrafts] = useState<BulkDraft[]>([]);

const [overrides, setOverrides] = useState<
  Record<number, Partial<BulkDraft>>
>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const [year, setYear] = useState("");

  const [term, setTerm] = useState("");
  const [defaultCategory, setDefaultCategory] =
    useState("");
const [showOptions, setShowOptions] = useState(false);
  const example =
  `2026,1학기,경영학원론,${categories[0]?.name ?? ""},3,A+\n` +
  `2026,2학기,경영정보론,${categories[0]?.name ?? ""},3,B+`;

  const clearPreview = () => {
    setOverrides({});
    setPreview([]);
    setDrafts([]);
    setErrors([]);
    setSuggestions([]);
    setMessage("");
  };

  const parse = () =>
    parseBulkCourses(
      text,
      categories,
      scale,
      existing,
      {
        year,
        term,
        profile,
        defaultCategory,
        overrides,
      }
    );
  const handleFileUpload = async (file: File) => {
    if (busy) return;
    setBusy(true);
    setProgress(0);
    setOcrRaw("");
    setOcrReview(false);
    setOcrConfirmed(false);
    setText("");
    clearPreview();

    try {
      let content = "";

      if (/\.(png|jpe?g|webp)$/i.test(file.name)) {
        if (file.size > 15 * 1024 * 1024) {
          setMessage("15MB 이하의 이미지를 선택해 주세요.");
          return;
        }
        setOcrReview(true);
        setYear("");
        setTerm("");
        setDefaultCategory("");
        setShowOptions(true);
        const worker = await createWorker("kor+eng", 1, {
          logger: (m) => {
            if (m.status === "recognizing text") {
              setProgress(Math.round(m.progress * 100));
            }
          },
        });
        try {
          const bitmap = await createImageBitmap(file);
          const canvas = document.createElement("canvas");
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const ctx = canvas.getContext("2d");
          if (!ctx) { bitmap.close(); throw new Error("Canvas unavailable"); }
          ctx.drawImage(bitmap, 0, 0);
          bitmap.close();
          const { data } = await worker.recognize(canvas);
          setOcrRaw(data.text);
          const rows: string[] = [];
          // Detect the Everytime table from its horizontal grid lines.
          const w = canvas.width, h = canvas.height;
          const pixels = ctx.getImageData(0, 0, w, h).data;
          const lines: number[] = [];
          for (let y = Math.floor(h * .15); y < h * .98; y++) {
            let count = 0;
            for (let x = Math.floor(w * .06); x < w * .94; x += 3) {
              const i = (y * w + x) * 4;
              const r = pixels[i], g = pixels[i+1], b = pixels[i+2];
              if (r >= 210 && r <= 242 && Math.abs(r-g)<8 && Math.abs(r-b)<8) count++;
            }
            if (count > w * .88 / 3 * .78 && (!lines.length || y-lines[lines.length-1]>h*.008)) lines.push(y);
          }
          const bands = lines.slice(0,-1).map((y,i)=>[y,lines[i+1]]).filter(([y,z])=>z-y>h*.025 && z-y<h*.075);
          if (/학점계산기|시간표|더 입력하기/.test(data.text) && bands.length >= 4) {
            const readCell = async (x1:number,x2:number,y1:number,y2:number) => {
              const cell = document.createElement("canvas");
              cell.width = Math.ceil((x2-x1)*w*2);
              cell.height = Math.ceil((y2-y1)*2);
              const c = cell.getContext("2d");
              if (!c) return "";
              c.fillStyle = "white"; c.fillRect(0,0,cell.width,cell.height);
              c.drawImage(canvas,x1*w,y1,(x2-x1)*w,y2-y1,0,0,cell.width,cell.height);
              const result = await worker.recognize(cell);
              return result.data.text.trim().replace(/\s+/g," ");
            };
            await worker.setParameters({ tessedit_pageseg_mode: "7" as import("tesseract.js").PSM });
            for (let i=0;i<bands.length;i++) {
              const [y,z]=bands[i];
              const name=await readCell(.045,.515,y+3,z-3);
              if (!/[가-힣a-z]/i.test(name) || /^(과목명|더 입력하기|초기화)$/.test(name)) continue;
              const credits=await readCell(.54,.66,y+3,z-3);
              const grade=await readCell(.69,.79,y+3,z-3);
              rows.push(`${name.replace(/,/g," ")},${credits},${grade.replace(/−|–/g,"-").replace(/＋/g,"+")}`);
              setProgress(Math.round((i+1)/bands.length*100));
            }
          }
          if (!rows.length) {
            for (const line of data.text.split(/\r?\n/)) {
              const match=line.trim().match(/^(.+?)\s+(\d(?:\.\d)?)\s+([ABCD][+0-]?|F|NP|P)(?:\s+.*)?$/i);
              if (match && /[가-힣a-z]/i.test(match[1]) && Number(match[2])<=6) rows.push(`${match[1].replace(/,/g," ")},${match[2]},${match[3]}`);
            }
          }
          setText(rows.join("\n"));
          setMessage(rows.length ? `이미지에서 ${rows.length}개 후보를 찾았습니다. 원본과 비교하고 학년도·학기를 선택하세요.` : "자동 추출된 과목이 없습니다. 아래 인식 원문을 참고해 입력하거나 더 선명한 이미지를 선택하세요.");
        } finally {
          await worker.terminate();
        }
        return;
      } else if (file.name.toLowerCase().endsWith(".xlsx")) {
       const sheets = await readXlsxFile(file);
const rows = sheets[0]?.data ?? [];

        content = rows
          .map((row) =>
            row.map((cell) => String(cell ?? "")).join("\t")
          )
          .join("\n");

      } else if (
        file.name.toLowerCase().endsWith(".csv") ||
        file.name.toLowerCase().endsWith(".txt")
      ) {
        const buffer = await file.arrayBuffer();

        content = new TextDecoder("utf-8").decode(buffer);

        if (content.includes("\uFFFD")) {
          content = new TextDecoder("euc-kr").decode(buffer);
        }
      } else {
        setMessage("XLSX, CSV, TXT 또는 PNG, JPG, WEBP 파일을 선택해 주세요.");
        return;
      }

      setText(content);

      const result = parseBulkCourses(
        content,
        categories,
        scale,
        existing,
        {
          year,
          term,
          profile,
          defaultCategory,
          overrides: {},
        }
      );

      setPreview(result.courses);
      setDrafts(result.drafts);
      setErrors(result.errors);
      setSuggestions(result.suggestions);

      setMessage(
        `${file.name} 파일을 불러왔습니다. 등록 내용을 확인해 주세요.`
      );
    } catch {
      setMessage(
        "파일을 읽지 못했습니다. 파일 형식 또는 OCR 언어 데이터 연결을 확인해 주세요."
      );
    } finally {
      setBusy(false);
    }
  };
    useEffect(() => {
    if (!text.trim()) {
      setPreview([]);
      setDrafts([]);
      setErrors([]);
      setSuggestions([]);
      return;
    }

    const timer = window.setTimeout(() => {
      const result = parseBulkCourses(
        text,
        categories,
        scale,
        existing,
        {
          year,
          term,
          profile,
          defaultCategory,
          overrides,
        }
      );

      setPreview(result.courses);
      setDrafts(result.drafts);
      setErrors(result.errors);
      setSuggestions(result.suggestions);
    }, 500);

    return () => window.clearTimeout(timer);
  }, [
  text,
  year,
  term,
  defaultCategory,
  categories,
  scale,
  existing,
  profile,
  overrides,
]);
useEffect(() => {
  if (
    drafts.some(
      (draft) => !draft.year || !draft.term
    )
  ) {
    setShowOptions(true);
  }
}, [drafts]);
  const updateDraft = (
  line: number,
  field: keyof Omit<BulkDraft, "line">,
  value: string
) => {
  setOcrConfirmed(false);
  setOverrides((prev) => ({
    ...prev,
    [line]: {
      ...prev[line],
      [field]: value,
    },
  }));
};
  const handleImport = () => {
    if (busy || (ocrReview && (!ocrConfirmed || !year || !term))) return;
    const result = parse();

    setErrors(result.errors);
    setPreview(result.courses);
    setDrafts(result.drafts);
    setSuggestions(result.suggestions);

    if (result.courses.length === 0) return;

    if (
  !window.confirm(
    `${result.courses.length}개 과목을 등록합니다.\n` +
    `총 ${result.courses.reduce(
      (sum, course) => sum + course.credits,
      0
    )}학점입니다.\n` +
    (
      result.errors.length > 0
        ? `오류가 있는 ${result.errors.length}개 행은 제외됩니다.\n`
        : ""
    ) +
    `등록하시겠습니까?`
  )
) {
  return;
}

    if (onImport(result.courses)) {
  if (result.errors.length === 0) {
    setText("");
    clearPreview();
    setMessage(
      `${result.courses.length}개 과목이 등록되었습니다.`
    );
  } else {
    setMessage(
      `${result.courses.length}개 과목이 등록되었습니다. ` +
      `나머지 과목은 수정 후 등록해 주세요.`
    );
  }
} else {
  setMessage("저장에 실패했습니다.");
}
  };

  return (
    <section className="bulk-import">
      <div className="bulk-header">
        <div>
          <h3>성적표 일괄 등록</h3>
          <p>
            과목을 하나씩 입력하지 않고
            여러 과목을 한 번에 등록하세요.
          </p>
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
<button
  type="button"
  className="cp-secondary"
  onClick={() => setShowOptions(!showOptions)}
  style={{ marginBottom: "12px" }}
>
  {showOptions
    ? "상세 설정 닫기 ▲"
    : "학년도·학기·이수 구분 설정 ▼"}
</button>

{showOptions && (
  <div>
          <h4>공통 학년도 및 학기</h4>

          <div style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap",
            margin: "12px 0",
          }}>
            <label>
              학년도
              <input
                type="number"
                value={year}
                onChange={(e) => {
                  setOcrConfirmed(false);
                  setYear(e.target.value);
                }}
                style={{
                  display: "block",
                  padding: "10px",
                  width: "120px",
                }}
              />
            </label>

            <label>
              학기
              <select
                value={term}
                onChange={(e) => {
                  setOcrConfirmed(false);
                  setTerm(e.target.value);
                }}
                style={{
                  display: "block",
                  padding: "10px",
                }}
              >
                <option value="">학기 선택</option>
                {TERMS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <h4>이수 구분 설정</h4>

          <select
            value={defaultCategory}
            onChange={(e) => {
            setOcrConfirmed(false);
                  setDefaultCategory(e.target.value);
            }}
            style={{
              padding: "10px",
              width: "100%",
              marginBottom: "12px",
            }}
          >
            <option value="">
              자동 추천 또는 직접 입력
            </option>

            {categories.map((category) => (
              <option
                key={category.id}
                value={category.id}
              >
                미분류 과목: {category.name}
              </option>
            ))}
          </select>

          <p>
            등록된 교육과정에서 과목명이 일치하면
            이수 구분을 추천합니다.
            추천되지 않은 과목은 직접 확인해 주세요.
          </p>
  </div>
)}
                    <h4>성적표 불러오기</h4>

          <div className="bulk-upload">
            <strong>성적표 파일로 한 번에 등록</strong>

            <p>
              학교 포털 성적표 파일 또는 에브리타임 학점계산기 캡처를 선택하세요. 이미지 한 장에는 한 학기만 담아 주세요.
            </p>

            <label className="bulk-upload-button">
              성적표 파일 선택
              <input
                type="file"
                accept=".xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp"
                disabled={busy}
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];

                  if (file) {
                    void handleFileUpload(file);
                  }

                  e.target.value = "";
                }}
              />
            </label>

            <small>
              XLSX · CSV · TXT · PNG · JPG · WEBP 지원
              / 파일은 외부 서버로 전송되지 않습니다.
            </small>
          </div>

          {busy && <p role="status">파일 분석 중… {progress}%</p>}
          {ocrReview && !busy && (
            <div className="bulk-format">
              <p>이미지 인식은 일부 과목을 누락하거나 잘못 읽을 수 있습니다. 원본과 모든 과목을 비교하세요.</p>
              <details>
                <summary>OCR 인식 원문 보기</summary>
                <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{ocrRaw}</pre>
              </details>
              <label>
                <input type="checkbox" checked={ocrConfirmed} onChange={(e) => setOcrConfirmed(e.target.checked)} />
                원본과 과목명·학점·성적 및 학년도·학기를 비교했습니다.
              </label>
            </div>
          )}
          <h4>또는 성적표 복사·붙여넣기</h4>

          <div className="bulk-format">
            <p>간편 입력: 과목명, 학점, 성적</p>
            <p>기본 입력: 과목명, 학점, 이수구분, 성적</p>
            <p>
              상세 입력: 과목명, 학점, 이수구분,
              학년도, 학기, 성적
            </p>
          </div>

          <p>
            엑셀에서 복사한 내용을 붙여넣거나
            쉼표로 구분해 입력하세요.
          </p>

          <p>
            이수 구분:{" "}
            {categories.map((c) => c.name).join(", ")}
          </p>

          <div style={{
            display: "flex",
            gap: "8px",
            marginBottom: "12px",
          }}>
            <button
              type="button"
              className="cp-secondary"
              onClick={() => {
                setOcrConfirmed(false);
                  setText(example);
                clearPreview();
              }}
            >
              예시 불러오기
            </button>

            <button
              type="button"
              className="cp-secondary"
              onClick={() => {
                setOcrConfirmed(false);
                  setText("");
                clearPreview();
              }}
            >
              초기화
            </button>
          </div>

          <textarea
            rows={8}
            disabled={busy}
            value={text}
            placeholder={example}
            onChange={(e) => {
              setOcrConfirmed(false);
                  setText(e.target.value);
              clearPreview();
            }}
          />

          <p style={{
  fontSize: "12px",
  color: "#64748b",
  margin: "8px 0 16px",
}}>
  성적표를 붙여넣으면 자동으로 분석됩니다.
  아래 등록 예정 과목을 확인해 주세요.
</p>

          {suggestions.length > 0 && (
            <div style={{
              padding: "14px",
              background: "#eff6ff",
              color: "#1d4ed8",
              borderRadius: "10px",
              margin: "12px 0",
            }}>
              <strong>이수 구분 자동 추천</strong>

              {suggestions.map((item, index) => (
                <p key={index}>{item}</p>
              ))}

              <small>
                부분 확인된 교육과정 자료를 기반으로
                추천하므로 실제 성적표와 비교해 주세요.
              </small>
            </div>
          )}

          {errors.length > 0 && (
            <div className="bulk-errors">
              <strong>
                확인이 필요한 항목 {errors.length}개
              </strong>

              {errors.map((error, index) => (
                <p key={index}>{error}</p>
              ))}
            </div>
          )}
{(errors.length > 0 || ocrReview) && (
  <div className="bulk-preview">
    <h4>{ocrReview ? "인식된 과목 확인 및 수정" : "확인이 필요한 과목 수정"}</h4>

    {drafts
      .filter((draft) =>
        ocrReview || errors.some((error) =>
          error.startsWith(`${draft.line}행`)
        )
      )
      .map((draft) => (
        <div
          key={draft.line}
          style={{
            display: "grid",
            gap: "10px",
            padding: "16px",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            marginBottom: "12px",
          }}
        >
          <strong>{draft.line}행 · {draft.name}</strong>

          <label>
            과목명
            <input
              value={overrides[draft.line]?.name ?? draft.name}
              onChange={(e) =>
                updateDraft(draft.line, "name", e.target.value)
              }
            />
          </label>

          <label>
            이수 구분
            <select
              value={
                overrides[draft.line]?.categoryName ??
                draft.categoryName
              }
              onChange={(e) =>
                updateDraft(
                  draft.line,
                  "categoryName",
                  e.target.value
                )
              }
            >
              <option value="">이수 구분 선택</option>
              {categories.map((category) => (
                <option
                  key={category.id}
                  value={category.name}
                >
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            학점
            <input
              type="number"
              step="0.5"
              min="0"
              value={
                overrides[draft.line]?.credits ??
                draft.credits
              }
              onChange={(e) =>
                updateDraft(draft.line, "credits", e.target.value)
              }
            />
          </label>

          <label>
            학년도
            <input
              type="number"
              value={overrides[draft.line]?.year ?? draft.year}
              onChange={(e) =>
                updateDraft(draft.line, "year", e.target.value)
              }
            />
          </label>

          <label>
            학기
            <select
              value={overrides[draft.line]?.term ?? draft.term}
              onChange={(e) =>
                updateDraft(draft.line, "term", e.target.value)
              }
            >
              <option value="">학기 선택</option>
              {TERMS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label>
            성적
            <input
              value={overrides[draft.line]?.grade ?? draft.grade}
              onChange={(e) =>
                updateDraft(draft.line, "grade", e.target.value)
              }
            />
          </label>
        </div>
      ))}
  </div>
)}
          {preview.length > 0 && (
            <div className="bulk-preview">
              <strong>
                등록 예정 {preview.length}개 과목
              </strong>

              <p>
                총 {preview.reduce(
                  (sum, course) => sum + course.credits,
                  0
                )}학점
              </p>

              {preview.map((course) => (
                <div
                  className="bulk-preview-row"
                  key={course.id}
                  style={{
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  <strong>{course.name}</strong>

                  <span>
                    {categories.find(
                      (c) => c.id === course.categoryId
                    )?.name}
                  </span>

                  <span>{course.credits}학점</span>

                  <span>
                    {course.year}년 {course.term}
                  </span>

                  <span>
                    {course.grade ?? "수강 중"}
                  </span>
                </div>
              ))}

              {errors.length > 0 && preview.length > 0 && (
  <p style={{ color: "#b45309", fontSize: "13px" }}>
    정상 인식된 {preview.length}개 과목만 등록됩니다.
    오류가 있는 과목은 등록되지 않습니다.
  </p>
)}

<button
  type="button"
  className="cp-primary"
  disabled={busy || preview.length === 0 || (ocrReview && (!ocrConfirmed || !year || !term))}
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