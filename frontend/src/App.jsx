import { useEffect, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  Link,
  NavLink,
  useLocation,
} from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Logo from "./components/logo.jsx";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Medicines from "./pages/Medicines.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import HealthProfile from "./pages/HealthProfile.jsx";
import DoctorList from "./pages/DoctorsList.jsx";

// Use the saved choice, or fall back to the device's setting
function getInitialTheme() {
  const saved = localStorage.getItem("theme");
  if (saved) return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export default function App() {
  const { token, user, logout } = useAuth();
  const location = useLocation();
  const [theme, setTheme] = useState(getInitialTheme);
  const [menuOpen, setMenuOpen] = useState(false);

  const isAuthPage =
    location.pathname === "/login" || location.pathname === "/register";
  const loggedIn = Boolean(token && user);
  const initial = user?.name?.trim().charAt(0).toUpperCase() || "?";

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Close the mobile menu whenever the page changes
  useEffect(() => {
    setMenuOpen(false);
  }, [location.key]);

  return (
    <div className={isAuthPage ? "app-shell auth-bg" : "app-shell"}>
      <header className="topbar">
        <Link to="/" className="brand">
          <Logo size={42} />
          <span>MediMinder</span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="site-nav"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav id="site-nav" className={`site-nav ${menuOpen ? "open" : ""}`}>
          <div className="nav-links">
            <a href="/#how" className="nav-item">
              How it works
            </a>

            {loggedIn && (
              <>
                <NavLink to="/medicines" className="nav-item">
                  Medicines
                </NavLink>
                <NavLink to="/dashboard" className="nav-item">
                  Dashboard
                </NavLink>
                <NavLink to="/health" className="nav-item">
                  Health profile
                </NavLink>
              </>
            )}
          </div>

          <div className="nav-actions">
            {loggedIn ? (
              <>
                <div className="user-chip">
                  <span className="avatar">{initial}</span>
                  <span className="user-name">{user.name}</span>
                </div>
                <button type="button" className="nav-logout" onClick={logout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="nav-item">
                  Log in
                </NavLink>
                <NavLink to="/register" className="nav-cta">
                  Try it now →
                </NavLink>
              </>
            )}

            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Switch between light and dark theme"
              title="Switch theme"
            >
              {theme === "dark" ? "☀" : "☾"}
            </button>
          </div>
        </nav>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/medicines"
            element={
              <ProtectedRoute>
                <Medicines />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/health"
            element={
              <ProtectedRoute>
                <HealthProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor-list"
            element={
              <ProtectedRoute>
                <DoctorList />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
