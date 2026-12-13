import { useState } from "react";
import { Link } from "react-router-dom";
import {
  isPremiumUser,
  activatePremium,
  deactivatePremium,
} from "../utils/premium";
import "./PremiumPage.css";

const FREE_FEATURES = [
  "이수 과목 및 학점 관리",
  "대학별 졸업요건 자동 설정",
  "졸업 현황 및 충족률 확인",
  "목표 평점 계산",
  "자격증 및 졸업인증 관리",
  "캘린더 및 일정 관리",
];

const PREMIUM_FEATURES = [
  "Free의 모든 기능",
  "졸업 위험 요소 정밀 진단",
  "개인별 맞춤형 학업 전략",
  "남은 학기별 학점 이수 계획",
];

export default function PremiumPage() {
  const [plan, setPlan] =
    useState<"monthly" | "yearly">("monthly");

  const [checkout, setCheckout] = useState(false);
  const [subscribed, setSubscribed] =
    useState(isPremiumUser);

  const [method, setMethod] = useState("card");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");

  const price = plan === "monthly" ? 4900 : 39000;

  const formattedPrice =
    price.toLocaleString("ko-KR") + "원";

  function handlePayment() {
    if (!agreed) return;

    if (activatePremium()) {
      setSubscribed(true);
      setCheckout(false);
      setError("");
    } else {
      setError("이용권 저장에 실패했습니다.");
    }
  }

  function handleReset() {
    if (deactivatePremium()) {
      setSubscribed(false);
      setError("");
    } else {
      setError("이용권 초기화에 실패했습니다.");
    }
  }

  return (
    <main className="gp-page">
      <header className="gp-hero">
        <span>GRADCOMPASS PREMIUM</span>
        <h1>더 체계적인 대학생활의 시작</h1>
        <p>
          단순한 학점 관리를 넘어,
          나에게 맞는 졸업 전략을 설계하세요.
        </p>
      </header>

      {error && (
        <p role="alert" className="gp-error">
          {error}
        </p>
      )}

      {subscribed && (
        <div className="gp-active">
          <div>
            <strong>Premium 이용 중</strong>
            <p>모든 프리미엄 기능을 이용할 수 있습니다.</p>
          </div>

          <Link to="/" className="gp-primary">
            대시보드 이동 →
          </Link>
        </div>
      )}

      <div className="gp-plan-toggle">
        <button
          className={plan === "monthly" ? "selected" : ""}
          onClick={() => setPlan("monthly")}
        >
          월간 이용권
        </button>

        <button
          className={plan === "yearly" ? "selected" : ""}
          onClick={() => setPlan("yearly")}
        >
          연간 이용권
          <small>33% 절약</small>
        </button>
      </div>

      <div className="gp-plan-grid">
        <section className="gp-plan">
          <span className="gp-plan-label">FREE</span>

          <h2>기본 이용권</h2>
          <p>대학생에게 필요한 기본 학업 관리</p>

          <div className="gp-price">
            0원 <small>/ 무료</small>
          </div>

          <ul>
            {FREE_FEATURES.map((feature) => (
              <li key={feature}>
                <span>✓</span>
                {feature}
              </li>
            ))}
          </ul>

          <Link to="/" className="gp-secondary">
            {subscribed ? "대시보드 이동" : "무료로 이용하기"}
          </Link>
        </section>

        <section className="gp-plan gp-premium">
          <div className="gp-recommend">추천 이용권</div>

          <span className="gp-plan-label">PREMIUM</span>

          <h2>프리미엄 이용권</h2>
          <p>효율적인 졸업을 위한 맞춤형 학업 전략</p>

          <div className="gp-price">
            {formattedPrice}
            <small>
              / {plan === "monthly" ? "월" : "년"}
            </small>
          </div>

          {plan === "yearly" && (
            <p className="gp-saving">
              월 환산 3,250원 · 연간 19,800원 절약
            </p>
          )}

          <ul>
            {PREMIUM_FEATURES.map((feature) => (
              <li key={feature}>
                <span>✓</span>
                {feature}
              </li>
            ))}
          </ul>

          <button
            className="gp-primary"
            disabled={subscribed}
            onClick={() => {
              setAgreed(false);
              setError("");
              setCheckout(true);
            }}
          >
            {subscribed
              ? "현재 이용 중인 요금제"
              : "프리미엄 시작하기"}
          </button>
        </section>
      </div>

      <section className="gp-notice">
        <h3>이용권 안내</h3>
        <p>
          GradCompass는 대학생의 학업 및 졸업 관리를
          지원하는 서비스입니다.
        </p>
        <p>
          현재 결제 기능은 프로젝트 시연용이며
          실제 금액이 청구되지 않습니다.
        </p>
      </section>

      {subscribed && (
        <section className="gp-notice">
          <h3>시연용 이용권 관리</h3>
          <p>무료 이용권으로 전환하여 기능을 비교할 수 있습니다.</p>

          <button
            className="gp-secondary"
            onClick={handleReset}
          >
            무료 이용권으로 전환
          </button>
        </section>
      )}

      {checkout && (
        <div className="gp-overlay">
          <section
            className="gp-checkout"
            role="dialog"
            aria-modal="true"
            aria-label="프리미엄 결제"
          >
            <div className="gp-checkout-heading">
              <h2>이용권 결제</h2>

              <button
                aria-label="닫기"
                onClick={() => setCheckout(false)}
              >
                ×
              </button>
            </div>

            <div className="gp-order">
              <span>GradCompass Premium</span>
              <p>
                {plan === "monthly"
                  ? "월간 이용권"
                  : "연간 이용권"}
              </p>
              <strong>{formattedPrice}</strong>
            </div>

            <h3>결제수단 선택</h3>

            <div className="gp-methods">
              {[
                ["card", "신용·체크카드"],
                ["bank", "계좌이체"],
                ["kakao", "카카오페이"],
                ["naver", "네이버페이"],
              ].map(([id, name]) => (
                <button
                  key={id}
                  className={method === id ? "selected" : ""}
                  onClick={() => setMethod(id)}
                >
                  {name}
                </button>
              ))}
            </div>

            <div className="gp-demo">
              시연용 결제 화면입니다.
              실제 결제 및 개인정보 수집은 진행되지 않습니다.
            </div>

            <label className="gp-agreement">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) =>
                  setAgreed(e.target.checked)
                }
              />
              시연용 결제임을 확인했습니다.
            </label>

            {error && (
              <p role="alert" className="gp-error">
                {error}
              </p>
            )}

            <button
              className="gp-primary"
              disabled={!agreed}
              onClick={handlePayment}
            >
              {formattedPrice} 모의 결제하기
            </button>

            <button
              className="gp-secondary"
              onClick={() => setCheckout(false)}
            >
              취소
            </button>
          </section>
        </div>
      )}
    </main>
  );
}