import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import { NAV_ITEMS } from "./data/nav";
import CoursesPage from "./pages/CoursesPage";
import RequirementsPage from "./pages/RequirementsPage";
import SettingsPage from "./pages/SettingsPage";
import StatusPage from "./pages/StatusPage";
import CertificatesPage from "./pages/CertificatesPage";
import CertificationPage from "./pages/CertificationPage";
import GoalPage from "./pages/GoalPage";
import CalendarPage from "./pages/CalendarPage";

function Placeholder({ title }: { title: string }) {
  return <h2>{title} (준비 중)</h2>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {NAV_ITEMS.map((item) => (
          <Route
            key={item.path}
            path={item.path}
            element={
              item.path === "/" ? (
                <Placeholder title={item.label} />
              ) : item.path === "/courses" ? (
                <CoursesPage />
              ) : item.path === "/requirements" ? (
                <RequirementsPage />
              ) : item.path === "/settings" ? (
                <SettingsPage />
              ) : item.path === "/status" ? (
                <StatusPage />
              ) : item.path === "/certs" ? (
                <CertificatesPage />
              ) : item.path === "/certification" ? (
                <CertificationPage />
              ) : item.path === "/goal" ? (
                <GoalPage />
              ) : item.path === "/calendar" ? (
                <CalendarPage />
              ) : (
                <Placeholder title={item.label} />
              )
            }
          />
        ))}
      </Route>
    </Routes>
  );
}