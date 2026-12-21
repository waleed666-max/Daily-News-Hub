import "./App.css";
import React, { useCallback, useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import LoadingBar from "react-top-loading-bar";
import Navbar from "./components/Navbar";
import News from "./components/News";
import SavedNews from "./components/SavedNews";
import { loadSavedArticles, persistSavedArticles } from "./utils/newsUtils";

const ScrollToTop = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
};

const App = () => {
  const [progress, setProgress] = useState(0);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("dnh_theme") || "dark";
    } catch {
      return "dark";
    }
  });
  const [country, setCountry] = useState(() => {
    try {
      return localStorage.getItem("dnh_country") || "us";
    } catch {
      return "us";
    }
  });
  const [savedArticles, setSavedArticles] = useState(() => loadSavedArticles());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.bsTheme = theme;
    try {
      localStorage.setItem("dnh_theme", theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  const handleCountryChange = (nextCountry) => {
    setCountry(nextCountry);
    try {
      localStorage.setItem("dnh_country", nextCountry);
    } catch {
      // Ignore storage error
    }
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const isArticleSaved = useCallback(
    (url) => savedArticles.some((item) => item.url === url),
    [savedArticles]
  );

  const handleToggleSave = useCallback((article) => {
    if (!article || !article.url) return;
    setSavedArticles((prev) => {
      const exists = prev.some((item) => item.url === article.url);
      const next = exists
        ? prev.filter((item) => item.url !== article.url)
        : [article, ...prev];
      persistSavedArticles(next);
      return next;
    });
  }, []);

  const sharedNewsProps = {
    setProgress,
    pageSize: 12,
    country,
    onToggleSave: handleToggleSave,
    isArticleSaved,
  };

  return (
    <Router>
      <ScrollToTop />
      <Navbar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        country={country}
        onCountryChange={handleCountryChange}
        savedCount={savedArticles.length}
      />
      <LoadingBar height={3} color="#3b82f6" progress={progress} />

      <Routes>
        <Route path="/" element={<News key="general" {...sharedNewsProps} category="general" />} />
        <Route path="/general" element={<News key="general" {...sharedNewsProps} category="general" />} />
        <Route path="/business" element={<News key="business" {...sharedNewsProps} category="business" />} />
        <Route path="/entertainment" element={<News key="entertainment" {...sharedNewsProps} category="entertainment" />} />
        <Route path="/health" element={<News key="health" {...sharedNewsProps} category="health" />} />
        <Route path="/science" element={<News key="science" {...sharedNewsProps} category="science" />} />
        <Route path="/sports" element={<News key="sports" {...sharedNewsProps} category="sports" />} />
        <Route path="/technology" element={<News key="technology" {...sharedNewsProps} category="technology" />} />
        <Route path="/crypto" element={<News key="crypto" {...sharedNewsProps} category="crypto" />} />
        <Route path="/search" element={<News key="search" {...sharedNewsProps} isSearch />} />
        <Route
          path="/saved"
          element={
            <SavedNews
              savedArticles={savedArticles}
              onToggleSave={handleToggleSave}
              isArticleSaved={isArticleSaved}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
