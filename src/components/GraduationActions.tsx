import { Link } from "react-router-dom";

interface Props {
  unmet: string[];
}

function getAction(message: string) {
  if (message.includes("편입")) {
    return {
      path: "/settings",
      label: "학적 정보 확인",
    };
  }

  if (
    message.includes("졸업인증제") &&
    message.includes("부족")
  ) {
    return {
      path: "/certification",
      label: "인증 활동 관리",
    };
  }

  if (message.includes("필수 자격증")) {
    return {
      path: "/certificates",
      label: "자격증 관리",
    };
  }

  if (
    message.includes("학점 부족") ||
    message.includes("필수 과목 미이수") ||
    message.includes("채플") ||
    message.includes("평균 평점")
  ) {
    return {
      path: "/courses",
      label: "이수 과목 관리",
    };
  }

  return {
    path: "/requirements",
    label: "졸업요건 확인",
  };
}

export default function GraduationActions({
  unmet,
}: Props) {
  if (unmet.length === 0) return null;

  return (
    <section className="graduation-actions">
      <span className="ga-eyebrow">
        NEXT STEP
      </span>

      <h3>나의 졸업 준비 가이드</h3>

      <p className="ga-description">
        부족하거나 확인이 필요한 요건을
        살펴보고 다음 단계를 준비하세요.
      </p>

      <div className="ga-list">
        {unmet.map((message, index) => {
          const action = getAction(message);

          return (
            <div className="ga-item" key={index}>
              <span className="ga-number">
                {String(index + 1).padStart(2, "0")}
              </span>

              <div className="ga-content">
                <strong>{message}</strong>
              </div>

              <Link
                to={action.path}
                className="ga-link"
              >
                {action.label} →
              </Link>
            </div>
          );
        })}
      </div>

      <p className="ga-notice">
        현재 등록된 정보를 바탕으로 제공하는
        학업 관리 가이드입니다.
        실제 졸업 인정 여부는 대학에 확인해 주세요.
      </p>
    </section>
  );
}