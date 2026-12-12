import { isPremiumUser } from "../utils/premium";
import AccountButton from "./AccountButton";
import type {
  UserProfile,
  FeatureSettings,
} from "../types";

import { useEffect, useState } from "react";

import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { NAV_ITEMS } from "../data/nav";
import "../App.css";

const ICON_PATHS: Record<string, string> = {
  "/premium":
    "M12 3l2.5 5.5 6 .8-4.3 4.2 1 6L12 16.7 6.8 19.5l1-6L3.5 9.3l6-.8L12 3z",

  "/":
    "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",

  "/courses":
    "M4 19.5A2.5 2.5 0 0 1 6.5 17H20 M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z M8 7h8 M8 11h6",

  "/requirements":
    "M9 3H5v18h14V3h-4 M9 2h6v4H9z M8 11l2 2 5-5 M8 17h8",

  "/status":
    "M2 10l10-5 10 5-10 5z M6 12v6c4 3 8 3 12 0v-6 M22 10v6",

  "/goal":
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",

  "/comparison":
    "M3 7h18 M17 3l4 4-4 4 M21 17H3 M7 13l-4 4 4 4",

  "/certs":
    "M12 16a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M8 15l-2 7 6-3 6 3-2-7 M9 9l2 2 4-4",

  "/certification":
    "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 15l3 3 5-6",

  "/calendar":
    "M3 5h18v16H3z M16 2v6 M8 2v6 M3 10h18 M7 14h2 M12 14h2 M7 18h2",

  "/settings":
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M9 2h6l1 3 3 1 3 5-2 3v4l-5 3-3-1-3 1-5-3v-4l-2-3 3-5 3-1z",

  compass:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M16 8l-3 5-5 3 3-5z",

  menu:
    "M4 6h16 M4 12h16 M4 18h16",

  close:
    "M6 6l12 12 M18 6L6 18",

  user:
    "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a8 8 0 0 1 16 0v2",
};

function Icon({
  name,
  size = 20,
}: {
  name: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d={ICON_PATHS[name] ?? ICON_PATHS["/"]}
      />
    </svg>
  );
}

const NAV_GROUPS = [
  {
    title: "OVERVIEW",
    paths: ["/"],
  },
  {
    title: "ACADEMIC",
    paths: [
      "/courses",
      "/requirements",
      "/status",
      "/goal",
    ],
  },
  {
    title: "ACADEMIC PLANNING",
    paths: ["/comparison"],
  },
  {
    title: "CAREER & SCHEDULE",
    paths: [
      "/certs",
      "/certification",
      "/calendar",
    ],
  },
  {
    title: "PREMIUM",
    paths: ["/premium"],
  },
  {
    title: "SETTINGS",
    paths: ["/settings"],
  },
];

// 메뉴와 사용자 기능 설정 연결

const FEATURE_MENU_MAP: Record<
  string,
  keyof FeatureSettings
> = {
  "/certs": "certificates",
  "/certification": "certification",
  "/calendar": "calendar",
};

export default function Layout({
  profile,
  features,
}: {
  profile?: UserProfile;
  features?: FeatureSettings;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [showTop, setShowTop] = useState(false);

  function scrollToTop(behavior: ScrollBehavior = "auto") {
    window.scrollTo({ top: 0, behavior });
    document.querySelector(".app-workspace")?.scrollTo({ top: 0, behavior });
    document.querySelector(".app-main")?.scrollTo({ top: 0, behavior });
  }

  useEffect(() => {
    scrollToTop();
    setShowTop(false);
  }, [location.pathname]);

  useEffect(() => {
    const update = () => setShowTop(Math.max(
      window.scrollY,
      document.querySelector(".app-workspace")?.scrollTop ?? 0,
      document.querySelector(".app-main")?.scrollTop ?? 0
    ) > 300);
    window.addEventListener("scroll", update, true);
    return () => window.removeEventListener("scroll", update, true);
  }, []);

  function goBack() {
    if (typeof window.history.state?.idx === "number" && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate("/", { replace: true });
    }
  }

  const [mobileOpen, setMobileOpen] =
    useState(false);

  const premium = isPremiumUser();

  // 사용자가 활성화한 메뉴만 표시

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => {
      const feature =
        FEATURE_MENU_MAP[item.path];

      if (!feature) {
        return true;
      }

      return features?.[feature] !== false;
    }
  );

  const mobileItems = [
    { path: "/", label: "홈" },
    { path: "/courses", label: "과목" },
    { path: "/status", label: "졸업현황" },
    { path: "/calendar", label: "일정" },
  ].filter(item => visibleNavItems.some(nav => nav.path === item.path));

  const currentPage =
    NAV_ITEMS.find(
      (item) => item.path === location.pathname
    )?.label ?? "페이지";

  const today = new Intl.DateTimeFormat(
    "ko-KR",
    {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "short",
    }
  ).format(new Date());

  return (
    <div className="app-shell">

      {/* 모바일 배경 */}

      {mobileOpen && (
        <div
          className="app-overlay"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 사이드바 */}

      <aside
        id="app-sidebar"
        className={`app-sidebar ${
          mobileOpen ? "is-open" : ""
        }`}
      >
        <button
          type="button"
          className="app-sidebar-close"
          aria-label="메뉴 닫기"
          onClick={() => setMobileOpen(false)}
        >
          <Icon name="close" />
        </button>

        <NavLink
          to="/"
          className="app-brand"
          onClick={() => setMobileOpen(false)}
        >
          <div className="app-brand-icon">
            <Icon name="compass" size={29} />
          </div>

          <div>
            <div className="app-brand-name">
              GradCompass
            </div>

            <div className="app-brand-subtitle">
              졸업나침반
            </div>
          </div>
        </NavLink>

        {/* 사용자 프로필 */}

        <div className="app-profile-card">
          <div className="app-profile-avatar">
            {profile ? (
              profile.university.slice(0, 1)
            ) : (
              <Icon name="user" size={22} />
            )}
          </div>

          <div className="app-profile-info">
            <span className="app-profile-label">
              MY PROFILE
            </span>

            <strong className="app-profile-university">
              {profile?.university ?? "학교 미설정"}
            </strong>

            <span className="app-profile-department">
              {profile?.department ?? "학과 미설정"}
            </span>

            {profile && (
              <span className="app-profile-year">
                {profile.admissionYear}학번 ·{" "}
                {profile.currentGrade}학년
              </span>
            )}
          </div>
        </div>

        {/* 사용자 맞춤형 메뉴 */}

        <nav
          className="app-nav"
          aria-label="주 메뉴"
        >
          {NAV_GROUPS.map((group) => {
            const groupItems =
              visibleNavItems.filter((item) =>
                group.paths.includes(item.path)
              );

            if (groupItems.length === 0) {
              return null;
            }

            return (
              <div key={group.title}>
                <div className="app-nav-heading">
                  {group.title}
                </div>

                {groupItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end
                    className={({ isActive }) =>
                      `app-nav-link ${
                        isActive ? "active" : ""
                      }`
                    }
                    onClick={() =>
                      setMobileOpen(false)
                    }
                  >
                    <Icon name={item.path} />

                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="app-sidebar-footer">
          <strong>
            Your journey, your direction.
          </strong>

          <p>
            대학생활의 시작부터 졸업까지,
            <br />
            당신의 목표를 함께합니다.
          </p>

          <div className="app-version">
            GradCompass · Version 1.0
          </div>
        </div>
      </aside>

      {/* 메인 영역 */}

      <div className="app-workspace">

        {/* 상단 헤더 */}

        <header className="app-topbar">
          <div className="app-topbar-left">

            <button
              type="button"
              className="app-menu-toggle"
              aria-label="메뉴 열기"
              aria-expanded={mobileOpen}
              aria-controls="app-sidebar"
              onClick={() =>
                setMobileOpen(!mobileOpen)
              }
            >
              <Icon name="menu" />
            </button>

            {location.pathname !== "/" && (
              <button type="button" className="gc-mobile-back" aria-label="뒤로가기" onClick={goBack}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m7-7-7 7 7 7" /></svg>
              </button>
            )}
            <div className="app-breadcrumb">
              <span className="app-breadcrumb-home">
                GradCompass
              </span>

              <span className="app-breadcrumb-separator">
                /
              </span>

              <strong>{currentPage}</strong>
            </div>
          </div>

          <div className="app-topbar-right">
            <div className="app-today">
              <Icon name="/calendar" size={17} />
              {today}
            </div>

            {/* 이용권 상태 */}

            <NavLink
              to="/premium"
              title="이용권 관리"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "5px",
                padding: "6px 12px",
                borderRadius: "20px",
                background: premium
                  ? "#ede9fe"
                  : "#f1f5f9",
                color: premium
                  ? "#6d28d9"
                  : "#64748b",
                border: premium
                  ? "1px solid #ddd6fe"
                  : "1px solid #e2e8f0",
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.5px",
                whiteSpace: "nowrap",
                textDecoration: "none",
              }}
            >
              {premium && (
                <Icon name="/premium" size={14} />
              )}

              {premium ? "PREMIUM" : "FREE"}
            </NavLink>

            {/* 로그인 및 로그아웃 */}

            <AccountButton />
          </div>
        </header>

        {/* 페이지 콘텐츠 */}

        <main className="app-main">
          <div
            key={location.pathname}
            className="app-page"
          >
            <Outlet />
          </div>
        </main>
        {showTop && !mobileOpen && (
          <button type="button" className="gc-mobile-top" aria-label="맨 위로 이동" onClick={() => scrollToTop("smooth")}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5m-7 7 7-7 7 7" /></svg>
          </button>
        )}
        <nav className="gc-mobile-nav" aria-label="모바일 빠른 메뉴">
          {mobileItems.map(item => (
            <NavLink key={item.path} to={item.path} end className={({isActive}) => `gc-mobile-link${isActive ? " active" : ""}`} onClick={() => { setMobileOpen(false); if (location.pathname === item.path) scrollToTop("smooth"); }}>
              <Icon name={item.path} size={22} />
              <span>{item.label}</span>
            </NavLink>
          ))}
          <button type="button" className={`gc-mobile-link${mobileOpen || !mobileItems.some(item => item.path === location.pathname) ? " active" : ""}`} aria-expanded={mobileOpen} aria-controls="app-sidebar" onClick={() => setMobileOpen(open => !open)}>
            <Icon name="menu" size={22} />
            <span>전체</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
