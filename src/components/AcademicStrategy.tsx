import { useState } from "react";
interface Props {
  earned: number;
  required: number;
  gpa: number | null;
}

export default function AcademicStrategy({
  earned,
  required,
  gpa,
}: Props) {
  const remaining = Math.max(0, required - earned);
const [targetSemesters, setTargetSemesters] = useState(4);

const neededPerSemester =
  Math.ceil((remaining / targetSemesters) * 2) / 2;
  const plans = [15, 18, 21].map((credits) => ({
    credits,
    semesters: Math.ceil(remaining / credits),
  }));

  return (
    <section
      style={{
        padding: 24,
        marginBottom: 24,
        border: "1px solid #c7d2fe",
        borderRadius: 16,
      }}
    >
      <small style={{ color: "#6366f1", fontWeight: 700 }}>
        PREMIUM ACADEMIC STRATEGY
      </small>

      <h2>맞춤형 학업 전략</h2>

      {required <= 0 ? (
        <p>졸업 목표 학점을 먼저 설정해 주세요.</p>
      ) : (
        <>
          <p>졸업까지 남은 총 학점: {remaining}학점</p>

          <h3>학기별 수강 계획 시뮬레이션</h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 16,
            }}
          >
            {plans.map((plan) => (
              <div
                key={plan.credits}
                style={{
                  padding: 20,
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                }}
              >
                <small>학기당 {plan.credits}학점</small>
                <h2>{plan.semesters}학기</h2>
                <p>예상 학점 충족 기간</p>
              </div>
            ))}
          </div>
<div
  style={{
    padding: 24,
    marginTop: 24,
    marginBottom: 24,
    border: "1px solid #c7d2fe",
    borderRadius: 16,
  }}
>
  <h3>목표 졸업 시기 설계</h3>

  <p>앞으로 몇 학기 안에 졸업하고 싶으신가요?</p>

  <select
    value={targetSemesters}
    onChange={(e) =>
      setTargetSemesters(Number(e.target.value))
    }
    style={{
      width: "100%",
      padding: 12,
      borderRadius: 8,
      border: "1px solid #cbd5e1",
    }}
  >
    {Array.from({ length: 8 }, (_, i) => i + 1).map(
      (semester) => (
        <option key={semester} value={semester}>
          {semester}학기 이내
        </option>
      )
    )}
  </select>

  <div style={{ marginTop: 24 }}>
    <small>학기당 필요한 평균 이수 학점</small>

    <h2 style={{ color: "#4f46e5" }}>
      {neededPerSemester}학점
    </h2>

    <p>
      {neededPerSemester === 0
        ? "총 졸업학점 목표를 충족했습니다."
        : neededPerSemester > 21
        ? "학기당 필요한 학점이 많습니다. 대학별 수강신청 제한과 계절학기 활용 가능 여부를 확인하세요."
        : neededPerSemester > 18
        ? "비교적 많은 학점을 이수해야 하는 계획입니다."
        : "필수 과목 개설 일정과 함께 수강 계획을 세워 보세요."}
    </p>

    <small>
      실제 졸업 가능 여부는 필수 과목,
      수강 제한 및 기타 졸업 요건에 따라 달라집니다.
    </small>
  </div>
</div>
          <h3>학업 관리 제안</h3>

          <p>
            {remaining === 0
              ? "총 학점 목표를 충족했습니다. 필수 과목과 기타 졸업 요건을 확인하세요."
              : remaining <= 18
              ? "남은 필수 과목과 개설 학기를 우선 확인하세요."
              : "남은 학점을 여러 학기에 분산하고 전공필수 과목을 우선 계획하세요."}
          </p>

          <p>
            {gpa === null
              ? "성적을 등록하면 평점 관리 제안을 확인할 수 있습니다."
              : `현재 평균 평점은 ${gpa.toFixed(2)}입니다. 목표 평점 메뉴에서 향후 필요한 성적을 확인하세요.`}
          </p>

          <small style={{ color: "#64748b" }}>
            수강 가능 학점, 필수 과목 개설 여부,
            편입 인정 학점 및 대학별 규정에 따라
            실제 졸업 시기는 달라질 수 있습니다.
          </small>
        </>
      )}
    </section>
  );
}