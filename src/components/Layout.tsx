import { NavLink, Outlet } from "react-router-dom";
import { NAV_ITEMS } from "../data/nav";

export default function Layout() {
  return (
    <div>
      <nav
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          padding: 12,
          borderBottom: "1px solid #ccc",
        }}
      >
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end
            style={({ isActive }) => ({
              fontWeight: isActive ? "bold" : "normal",
            })}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main style={{ padding: 16 }}>
        <Outlet />
      </main>
    </div>
  );
}