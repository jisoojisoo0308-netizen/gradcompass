import { useNavigate } from "react-router-dom";

export default function AccountButton() {
  const navigate = useNavigate();

  const raw = sessionStorage.getItem("gradcompass-demo-user");

  let username = "";

  try {
    username = raw ? JSON.parse(raw).username : "";
  } catch {
    username = "";
  }

  const handleLogout = () => {
    sessionStorage.removeItem("gradcompass-demo-user");
    navigate("/login");
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "12px",
      }}
    >
      {username ? (
        <>
          <span style={{ fontSize: "13px", fontWeight: 600 }}>
            {username}님
          </span>

          <button
            onClick={handleLogout}
            style={{
              padding: "8px 14px",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              background: "transparent",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            로그아웃
          </button>
        </>
      ) : (
        <button
          onClick={() => navigate("/login")}
          style={{
            padding: "9px 18px",
            border: "none",
            borderRadius: "8px",
            background: "#4f46e5",
            color: "white",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          로그인
        </button>
      )}
    </div>
  );
}