import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { isPremiumUser } from "../utils/premium";

interface PremiumGateProps {
  children: ReactNode;
  title: string;
  description: string;
}

export default function PremiumGate({
  children,
  title,
  description,
}: PremiumGateProps) {
  if (isPremiumUser()) {
    return <>{children}</>;
  }

  return (
    <section
      style={{
        padding: "40px 24px",
        textAlign: "center",
        border: "1px solid #c7d2fe",
        borderRadius: "20px",
        margin: "24px 0",
      }}
    >
      <span
        style={{
          color: "#6366f1",
          fontWeight: 700,
          letterSpacing: "2px",
        }}
      >
        GRADCOMPASS PREMIUM
      </span>

      <h2>{title}</h2>

      <p style={{ color: "#64748b" }}>
        {description}
      </p>

      <Link
        to="/premium"
        style={{
          display: "inline-block",
          marginTop: "20px",
          padding: "14px 24px",
          background: "#4f46e5",
          color: "white",
          borderRadius: "10px",
          textDecoration: "none",
          fontWeight: 700,
        }}
      >
        프리미엄 이용권 확인하기
      </Link>
    </section>
  );
}