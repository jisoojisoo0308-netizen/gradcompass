import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import { NAV_ITEMS } from "./data/nav";
import CoursesPage from "./pages/CoursesPage";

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
              item.path === "/courses" ? (
                <CoursesPage />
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