
import { useState } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import type {
  Certificate,
  CertStatus,
  Requirement,
} from "../types";

export default function CertificatesPage() {
  const certs = useLocalStorage<Certificate[]>(
    STORAGE_KEYS.certs,
    []
  );

  const requirement = useLocalStorage<Requirement | null>(
    STORAGE_KEYS.requirement,
    null
  );

  const [name, setName] = useState("");
  const [status, setStatus] = useState<CertStatus>("preparing");
  const [acquiredDate, setAcquiredDate] = useState("");
  const [examDate, setExamDate] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const acquiredCount = certs.value.filter(
    (c) => c.status === "acquired"
  ).length;

  const requiredCount = requirement.value?.requiredCertCount;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const resetForm = () => {
    setName("");
    setStatus("preparing");
    setAcquiredDate("");
    setExamDate("");
    setEditingId(null);
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    const found: Record<string, string> = {};

    if (!name.trim()) {
      found.name = "자격증명을 입력해 주세요.";
    }

    if (status === "acquired") {
      if (!acquiredDate) {
        found.acquiredDate = "취득일을 입력해 주세요.";
      } else if (acquiredDate > today) {
        found.acquiredDate =
          "취득일은 오늘 이후일 수 없습니다.";
      } else if (examDate && acquiredDate < examDate) {
        found.acquiredDate =
          "취득일은 시험일보다 이전일 수 없습니다.";
      }
    }

    setErrors(found);

    if (Object.keys(found).length > 0) return;

    const next: Certificate = {
      id: editingId ?? crypto.randomUUID(),
      name: name.trim(),
      status,
      acquiredDate:
        status === "acquired"
          ? acquiredDate
          : undefined,
      examDate: examDate || undefined,
    };

    const updated = editingId
      ? certs.value.map((c) =>
          c.id === editingId ? next : c
        )
      : [...certs.value, next];

    if (certs.update(updated)) {
      setMessage(
        editingId
          ? "자격증 정보가 수정되었습니다."
          : "자격증이 등록되었습니다."
      );
      resetForm();
    } else {
      setMessage("저장하지 못했습니다.");
    }
  };

  const handleEdit = (cert: Certificate) => {
    setEditingId(cert.id);
    setName(cert.name);
    setStatus(cert.status);
    setAcquiredDate(cert.acquiredDate ?? "");
    setExamDate(cert.examDate ?? "");
    setErrors({});
    setMessage("");
  };

  const handleDelete = (id: string) => {
    if (
      !window.confirm(
        "자격증을 삭제하시겠습니까? 졸업 요건 충족 여부에 영향을 줄 수 있습니다."
      )
    ) {
      return;
    }

    if (
      certs.update(
        certs.value.filter((c) => c.id !== id)
      )
    ) {
      if (editingId === id) resetForm();
      setMessage("자격증이 삭제되었습니다.");
    } else {
      setMessage("삭제하지 못했습니다.");
    }
  };

  return (
    <div>
      <h2>자격증 관리</h2>

      <p>
        취득한 자격증과 준비 중인 자격증을 관리할 수 있습니다.
      </p>

      {(certs.error || requirement.error) && (
        <p style={{ color: "crimson" }}>
          저장소 상태를 확인해 주세요.
          일부 데이터를 정상적으로 처리하지 못했습니다.
        </p>
      )}

      <div
        style={{
          border: "1px solid #ddd",
          borderRadius: 10,
          padding: 16,
          marginBottom: 24,
        }}
      >
        <h3>자격증 충족 현황</h3>

        <p>
          취득 자격증: <strong>{acquiredCount}개</strong>
        </p>

        <p>
          필수 자격증:{" "}
          <strong>
            {requiredCount === undefined
              ? "미설정"
              : `${requiredCount}개`}
          </strong>
        </p>

        {!certs.error &&
          !requirement.error &&
          requiredCount !== undefined && (
            <p
              style={{
                color:
                  acquiredCount >= requiredCount
                    ? "green"
                    : "#b45309",
              }}
            >
              {acquiredCount >= requiredCount
                ? "자격증 요건 충족"
                : `${requiredCount - acquiredCount}개 부족`}
            </p>
          )}
      </div>

      <h3>
        {editingId ? "자격증 수정" : "자격증 등록"}
      </h3>

      <form
        onSubmit={handleSubmit}
        noValidate
        style={{
          display: "grid",
          gap: 12,
          maxWidth: 480,
        }}
      >
        <label>자격증명</label>

        <input
          value={name}
          placeholder="예: SQLD"
          onChange={(e) => setName(e.target.value)}
        />

        {errors.name && (
          <span style={{ color: "crimson" }}>
            {errors.name}
          </span>
        )}

        <label>상태</label>

        <select
          value={status}
          onChange={(e) =>
            setStatus(e.target.value as CertStatus)
          }
        >
          <option value="preparing">준비 중</option>
          <option value="acquired">취득 완료</option>
        </select>

        <label>시험일 (선택)</label>

        <input
          type="date"
          value={examDate}
          onChange={(e) => setExamDate(e.target.value)}
        />

        {status === "acquired" && (
          <>
            <label>취득일</label>

            <input
              type="date"
              value={acquiredDate}
              onChange={(e) =>
                setAcquiredDate(e.target.value)
              }
            />

            {errors.acquiredDate && (
              <span style={{ color: "crimson" }}>
                {errors.acquiredDate}
              </span>
            )}
          </>
        )}

        <button type="submit">
          {editingId ? "수정 완료" : "자격증 등록"}
        </button>

        {editingId && (
          <button type="button" onClick={resetForm}>
            수정 취소
          </button>
        )}
      </form>

      {message && (
        <p
          role="status"
          style={{
            color: certs.error ? "crimson" : "green",
          }}
        >
          {message}
        </p>
      )}

      <h3 style={{ marginTop: 32 }}>
        등록된 자격증 ({certs.value.length}개)
      </h3>

      {certs.value.length === 0 ? (
        <p>등록된 자격증이 없습니다.</p>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {certs.value.map((cert) => (
            <div
              key={cert.id}
              style={{
                border: "1px solid #ddd",
                borderRadius: 8,
                padding: 16,
              }}
            >
              <h4>{cert.name}</h4>

              <p
                style={{
                  color:
                    cert.status === "acquired"
                      ? "green"
                      : "#b45309",
                }}
              >
                {cert.status === "acquired"
                  ? "취득 완료"
                  : "준비 중"}
              </p>

              {cert.examDate && (
                <p>시험일: {cert.examDate}</p>
              )}

              {cert.acquiredDate && (
                <p>취득일: {cert.acquiredDate}</p>
              )}

              <div
                style={{
                  display: "flex",
                  gap: 8,
                }}
              >
                <button
                  onClick={() => handleEdit(cert)}
                >
                  수정
                </button>

                <button
                  onClick={() => handleDelete(cert.id)}
                >
                  삭제
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
