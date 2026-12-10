import { useState } from "react";
import type { UserProfile } from "../types";
import {
  getSmartRequirements,
} from "../data/smartRequirements";

interface Props {
  profile?: UserProfile;
  onApply: (values: Record<string, number>) => void;
}

export default function SmartRequirementPanel({
  profile,
  onApply,
}: Props) {
  const items = getSmartRequirements(profile);

  const [selected, setSelected] =
    useState<string[]>([]);

  const [message, setMessage] = useState("");

  if (items.length === 0) return null;

  const available = items.filter(
    (item) => item.value !== null
  );

  const missing = items.filter(
    (item) => item.value === null
  );

  const toggle = (key: string) => {
    setSelected((prev) =>
      prev.includes(key)
        ? prev.filter((item) => item !== key)
        : [...prev, key]
    );

    setMessage("");
  };

  const apply = () => {
    if (
      !window.confirm(
        "조사 자료의 적용 범위를 확인하셨나요? 선택한 항목만 입력값에 반영됩니다."
      )
    ) return;

    const values: Record<string, number> = {};

    available.forEach((item) => {
      if (
        selected.includes(item.key) &&
        item.value !== null
      ) {
        values[item.key] = item.value;
      }
    });

    onApply(values);

    setMessage(
      "선택한 항목을 불러왔습니다. 확인 후 저장해 주세요."
    );
  };

  return (
    <section className="smart-req">
      <div className="smart-req-tag">
        SMART SETUP
      </div>

      <h3>맞춤형 졸업요건 불러오기</h3>

      <p>
        {profile?.university} · {profile?.department}
        {" · "}{profile?.admissionYear}학번
      </p>

      <div className="smart-req-notice">
        조사 자료를 바탕으로 추천하는 값입니다.
        학교 공식 졸업요건과 비교한 후 선택하세요.
      </div>

      <div className="smart-req-summary">
        <div>
          <strong>{available.length}개</strong>
          <span>추천 항목</span>
        </div>
        <div>
          <strong>{missing.length}개</strong>
          <span>추가 확인 필요</span>
        </div>
      </div>

      <div className="smart-req-list">
        {available.map((item) => (
          <label
            key={item.key}
            className="smart-req-row"
          >
            <input
              type="checkbox"
              checked={selected.includes(item.key)}
              onChange={() => toggle(item.key)}
            />

            <div>
              <strong>{item.label}</strong>
              <small>
                {item.note ?? "조사 자료 · 확인 필요"}
              </small>
            </div>

            <b>{item.value}학점</b>
          </label>
        ))}
      </div>

      <div className="smart-req-missing">
        <strong>추가 확인이 필요한 항목</strong>

        {missing.map((item) => (
          <p key={item.key}>
            · {item.label}
          </p>
        ))}
      </div>

      <button
        type="button"
        className="cp-primary"
        disabled={selected.length === 0}
        onClick={apply}
      >
        선택한 {selected.length}개 항목 불러오기
      </button>

      {message && <p role="status">{message}</p>}
    </section>
  );
}