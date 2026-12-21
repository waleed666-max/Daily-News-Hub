import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { CATEGORIES, COUNTRIES } from "../utils/newsUtils";

const Navbar = ({ theme, onToggleTheme, country, onCountryChange, savedCount }) => {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="glass-navbar fixed-top">
      <div className="container-fluid px-3 px-lg-4 py-2">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-3">
            <Link to="/" className="brand-logo">
              <span className="brand-dot" />
              <span>Daily News Hub</span>
            </Link>
          </div>

          <div className="d-flex align-items-center gap-2 order-lg-3">
            <form onSubmit={handleSearchSubmit} className="search-box d-none d-sm-flex">
              <input
                type="search"
                className="search-input"
                placeholder="Search topics..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search news"
              />
              <button type="submit" className="search-btn" aria-label="Submit search">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </button>
            </form>

            <select
              className="country-select"
              value={country}
              onChange={(e) => onCountryChange(e.target.value)}
              aria-label="Select country"
              title="Region"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>

            <NavLink to="/saved" className="icon-btn" title="Saved articles">
              <span>★</span>
              <span className="d-none d-md-inline">Saved</span>
              {savedCount > 0 && (
                <span className="badge rounded-pill text-bg-primary">{savedCount}</span>
              )}
            </NavLink>

            <button
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              aria-label="Toggle dark mode"
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
          </div>

          <nav className="category-strip w-100 w-lg-auto order-lg-2 mt-1 mt-lg-0" aria-label="News categories">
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
        </div>

        <form onSubmit={handleSearchSubmit} className="search-box d-flex d-sm-none mt-2 w-100">
          <input
            type="search"
            className="search-input w-100"
            placeholder="Search news..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search news mobile"
          />
          <button type="submit" className="search-btn" aria-label="Submit mobile search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </button>
        </form>
      </div>
    </header>
  );
};

export default Navbar;
