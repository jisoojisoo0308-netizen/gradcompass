
import { useState } from "react";

export default function PremiumPage() {
  const [plan, setPlan] = useState<"monthly" | "yearly">("monthly");
  const [checkout, setCheckout] = useState(false);
  const [subscribed, setSubscribed] = useState(
    localStorage.getItem("gradcompass-demo-premium") === "true"
  );

  const price = plan === "monthly" ? "4,900원" : "39,000원";

  return (
    <main style={{ maxWidth: 1000, margin: "40px auto", padding: 24 }}>
      <p style={{ color: "#6366f1", fontWeight: 700 }}>
        GRADCOMPASS PREMIUM
      </p>

      <h1>더 스마트한 대학생활의 시작</h1>
      <p>졸업 준비부터 학업 계획까지, 나만의 대학생활을 설계하세요.</p>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        gap: 24,
        marginTop: 32
      }}>
        <section style={{
          border: "1px solid #cbd5e1",
          borderRadius: 20,
          padding: 28
        }}>
          <h2>Free</h2>
          <h1>0원</h1>
          <p>기본적인 대학생활 관리</p>
          <hr />
          <p>✓ 과목 및 학점 관리</p>
          <p>✓ 졸업요건 설정</p>
          <p>✓ 기본 졸업 현황 확인</p>
          <p>✓ 일정 및 자격증 관리</p>
        </section>

        <section style={{
          border: "2px solid #6366f1",
          borderRadius: 20,
          padding: 28
        }}>
          <h2 style={{ color: "#6366f1" }}>Premium</h2>
          <h1>{price}</h1>
          <p>{plan === "monthly" ? "월간 이용권" : "연간 이용권"}</p>

          <button onClick={() => setPlan("monthly")}>
            월간
          </button>{" "}
          <button onClick={() => setPlan("yearly")}>
            연간
          </button>

          <hr />
          <p>✓ Free의 모든 기능</p>
          <p>✓ 맞춤형 졸업 전략 추천 (예정)</p>
          <p>✓ 심화 학업 분석 리포트 (예정)</p>
          <p>✓ 개인별 수강 계획 추천 (예정)</p>
          <p>✓ 복수전공·부전공 심화 분석 (예정)</p>

          <button
            disabled={subscribed}
            onClick={() => setCheckout(true)}
            style={{
              width: "100%",
              padding: 14,
              background: "#4f46e5",
              color: "white",
              border: "none",
              borderRadius: 10,
              cursor: "pointer"
            }}
          >
            {subscribed ? "시연용 구독 활성화됨" : "프리미엄 시작하기"}
          </button>
        </section>
      </div>

      {checkout && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999
        }}>
          <section style={{
            background: "white",
            color: "#1e293b",
            padding: 32,
            borderRadius: 20,
            width: "min(420px, 90vw)"
          }}>
            <h2>프리미엄 결제</h2>
            <p>GradCompass Premium</p>
            <p>이용권: {plan === "monthly" ? "월간" : "연간"}</p>
            <hr />
            <h3>결제 금액: {price}</h3>
            <p style={{ color: "#64748b", fontSize: 14 }}>
              본 화면은 발표 및 서비스 시연용입니다.
              실제 결제나 개인정보 수집은 이루어지지 않습니다.
            </p>

            <button
              onClick={() => {
                localStorage.setItem(
                  "gradcompass-demo-premium",
                  "true"
                );
                setSubscribed(true);
                setCheckout(false);
              }}
              style={{
                width: "100%",
                padding: 14,
                background: "#4f46e5",
                color: "white",
                border: "none",
                borderRadius: 10,
                cursor: "pointer"
              }}
            >
              시연용 결제 완료
            </button>

            <button
              onClick={() => setCheckout(false)}
              style={{ width: "100%", marginTop: 12 }}
            >
              취소
            </button>
          </section>
        </div>
      )}

      {subscribed && (
        <section style={{ marginTop: 24 }}>
          <h3>프리미엄 구독 시연이 완료되었습니다.</h3>
          <button onClick={() => {
            localStorage.removeItem("gradcompass-demo-premium");
            setSubscribed(false);
          }}>
            시연용 구독 초기화
          </button>
        </section>
      )}
    </main>
  );
}
