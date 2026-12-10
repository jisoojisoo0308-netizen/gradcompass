import "./LoginPage.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
  const navigate = useNavigate();

  const [isSignup, setIsSignup] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (username.trim().length < 3) {
      setMessage("아이디를 3자 이상 입력해 주세요.");
      return;
    }

    if (password.length < 4) {
      setMessage("비밀번호를 4자 이상 입력해 주세요.");
      return;
    }

    if (isSignup && password !== confirmPassword) {
      setMessage("비밀번호가 일치하지 않습니다.");
      return;
    }

    sessionStorage.setItem(
      "gradcompass-demo-user",
      JSON.stringify({
        username: username.trim(),
        demo: true,
      })
    );

    navigate("/");
  };

  return (
    <div className="gc-login-page">
      <div className="gc-login-card">
        <div className="gc-login-logo">G</div>

        <span className="gc-login-eyebrow">
          YOUR GRADUATION COMPASS
        </span>

        <h1>GradCompass</h1>

        <p className="gc-login-description">
          입학부터 졸업까지, 나만의 학업 나침반
        </p>

        <div className="gc-login-tabs">
          <button
            type="button"
            className={!isSignup ? "active" : ""}
            onClick={() => {
              setIsSignup(false);
              setMessage("");
            }}
          >
            로그인
          </button>

          <button
            type="button"
            className={isSignup ? "active" : ""}
            onClick={() => {
              setIsSignup(true);
              setMessage("");
            }}
          >
            회원가입
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="login-id">아이디</label>

          <input
            id="login-id"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="아이디를 입력하세요"
            autoComplete="off"
            required
          />

          <label htmlFor="login-password">비밀번호</label>

          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호를 입력하세요"
            autoComplete="off"
            required
          />

          {isSignup && (
            <>
              <label htmlFor="confirm-password">
                비밀번호 확인
              </label>

              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
                placeholder="비밀번호를 다시 입력하세요"
                autoComplete="off"
                required
              />
            </>
          )}

          {message && (
            <p className="gc-login-error">{message}</p>
          )}

          <button
            type="submit"
            className="gc-login-submit"
          >
            {isSignup ? "회원가입 및 시작하기" : "로그인"}
          </button>
        </form>

        <button
          type="button"
          className="gc-login-guest"
          onClick={() => navigate("/")}
        >
          로그인 없이 둘러보기 →
        </button>

        <div className="gc-login-notice">
          현재는 서비스 체험용 로그인입니다.
          실제 개인정보나 비밀번호를 입력하지 마세요.
          비밀번호는 저장되지 않습니다.
        </div>
      </div>
    </div>
  );
}
