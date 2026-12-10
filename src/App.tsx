import PremiumPage from "./pages/PremiumPage";import LoginPage from "./pages/LoginPage";
import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Layout from "./components/Layout";
import ComparisonPage from "./pages/ComparisonPage";
import HomePage from "./pages/HomePage";
import CoursesPage from "./pages/CoursesPage";
import RequirementsPage from "./pages/RequirementsPage";
import StatusPage from "./pages/StatusPage";
import GoalPage from "./pages/GoalPage";
import CertificatesPage from "./pages/CertificatesPage";
import CertificationPage from "./pages/CertificationPage";
import CalendarPage from "./pages/CalendarPage";
import SettingsPage from "./pages/SettingsPage";
import OnboardingPage from "./pages/OnboardingPage";

import { useLocalStorage } from "./hooks/useLocalStorage";
import { STORAGE_KEYS } from "./data/storageKeys";
import type { Settings } from "./types";

const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  gradeScale: 4.5,
  onboardingDone: false,
};

function ProtectedLayout() {
  const settings = useLocalStorage<Settings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );

  if (
    !settings.error &&
    !settings.value.onboardingDone
  ) {
    return (
      <Navigate
        to="/onboarding"
        replace
      />
    );
  }

  return (
    <Layout
      profile={settings.value.profile}
      features={settings.value.features}
    />
  );
}

export default function App() {
  return (
  <Routes>
    <Route path="/premium" element={<PremiumPage />} />
  <Route path="/login" element={<LoginPage />} />

      <Route
        path="/onboarding"
        element={<OnboardingPage />}
      />

      <Route
        path="/"
        element={<ProtectedLayout />}
      >

        <Route
          index
          element={<HomePage />}
        />

        <Route
          path="courses"
          element={<CoursesPage />}
        />

        <Route
          path="requirements"
          element={<RequirementsPage />}
        />

        <Route
          path="status"
          element={<StatusPage />}
        />

        <Route
          path="goal"
          element={<GoalPage />}
        />
<Route
  path="comparison"
  element={<ComparisonPage />}
/>
        <Route
          path="certs"
          element={<CertificatesPage />}
        />

        <Route
          path="certification"
          element={<CertificationPage />}
        />

        <Route
          path="calendar"
          element={<CalendarPage />}
        />

        <Route
          path="settings"
          element={<SettingsPage />}
        />

        <Route
          path="*"
          element={
            <div>
              <h2>페이지를 찾을 수 없습니다.</h2>
              <p>사이드바 메뉴를 이용해 주세요.</p>
            </div>
          }
        />

      </Route>

    </Routes>
  );
}