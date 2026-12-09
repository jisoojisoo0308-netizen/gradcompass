import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import CoursesPage from "./pages/CoursesPage";
import RequirementsPage from "./pages/RequirementsPage";
import StatusPage from "./pages/StatusPage";
import GoalPage from "./pages/GoalPage";
import CertificatesPage from "./pages/CertificatesPage";
import CertificationPage from "./pages/CertificationPage";
import CalendarPage from "./pages/CalendarPage";
import SettingsPage from "./pages/SettingsPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />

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
              <p>상단 메뉴를 이용해 주세요.</p>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}