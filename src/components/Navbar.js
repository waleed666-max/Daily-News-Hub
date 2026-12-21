import React, { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { CATEGORIES, COUNTRIES } from "../utils/newsUtils";

const Navbar = ({ theme, onToggleTheme, country, onCountryChange, savedCount }) => {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleRegionSelect = (e) => {
    onCountryChange(e.target.value);
    if (location.pathname === "/search" || location.pathname === "/saved") {
      navigate("/");
    }
  };

  return (
    <header className="glass-navbar fixed-top">
      <div className="navbar-inner container-fluid px-3 px-xl-4">
        <Link to="/" className="brand-logo">
          <span className="brand-dot" />
          <span>Daily News Hub</span>
        </Link>

        <nav className="category-strip" aria-label="News categories">
          {CATEGORIES.map((cat) => (
            <NavLink
              key={cat.key}
              to={cat.path}
              end={cat.path === "/"}
              className={({ isActive }) =>
                `nav-pill-link${isActive ? " active" : ""}`
              }
            >
              {cat.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <form onSubmit={handleSearchSubmit} className="search-box">
            <input
              type="search"
              className="search-input"
              placeholder="Search e.g. AI, Cricket..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search news"
            />
            <button type="submit" className="search-btn" aria-label="Submit search">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </button>
          </form>

          <select
            className="country-select"
            value={country}
            onChange={handleRegionSelect}
            aria-label="Select country"
            title="Region"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>

          <NavLink
            to="/saved"
            className={({ isActive }) => `icon-btn${isActive ? " active-btn" : ""}`}
            title="Saved articles"
          >
            <span>★</span>
            <span className="d-none d-sm-inline">Saved</span>
            {savedCount > 0 && (
              <span className="badge rounded-pill text-bg-primary">{savedCount}</span>
            )}
          </NavLink>

          <button
            type="button"
            className="icon-btn theme-toggle-btn"
            onClick={onToggleTheme}
            aria-label="Toggle dark mode"
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
