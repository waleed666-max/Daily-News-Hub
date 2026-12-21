import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import InfiniteScroll from "react-infinite-scroll-component";
import NewsItem from "./NewsItem";
import SkeletonGrid from "./SkeletonGrid";
import ArticlePreviewModal from "./ArticlePreviewModal";
import sampleOutput from "../sampleOutput.json";
import {
  DEFAULT_FALLBACK_IMAGE,
  estimateReadTime,
  formatRelativeTime,
} from "../utils/newsUtils";

const capitalizeFirstLetter = (str = "") =>
  str.charAt(0).toUpperCase() + str.slice(1);

const deduplicateArticles = (list = []) => {
  const seen = new Set();
  return list.filter((item) => {
    if (!item || !item.url || seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
};

const News = ({
  category = "general",
  country = "us",
  pageSize = 12,
  setProgress,
  isSearch = false,
  onToggleSave,
  isArticleSaved,
}) => {
  const [searchParams] = useSearchParams();
  const searchQuery = isSearch ? (searchParams.get("q") || "").trim() : "";

  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [error, setError] = useState("");
  const [previewArticle, setPreviewArticle] = useState(null);

  const buildApiUrl = useCallback(
    (targetPage) => {
      const params = new URLSearchParams({
        page: String(targetPage),
        pagesize: String(pageSize),
        country,
      });
      if (isSearch && searchQuery) {
        params.set("q", searchQuery);
      } else {
        params.set("category", category);
      }
      return `/api/news?${params.toString()}`;
    },
    [category, country, isSearch, pageSize, searchQuery]
  );

  const cacheKey = `dnh_feed_v1_${category}_${country}_${searchQuery}`;
  const CACHE_TTL = 15 * 60 * 1000;

  const fetchInitialNews = useCallback(
    async (signal) => {
      if (isSearch && !searchQuery) {
        setArticles([]);
        setTotalResults(0);
        setLoading(false);
        setError("");
        return;
      }

      // Serve from sessionStorage if fresh (0 API calls)
      try {
        const cachedRaw = sessionStorage.getItem(cacheKey);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached && Date.now() - cached.ts < CACHE_TTL && Array.isArray(cached.articles)) {
            setArticles(cached.articles);
            setTotalResults(cached.totalResults || cached.articles.length);
            setPage(1);
            setError("");
            setLoading(false);
            setProgress(100);
            return;
          }
        }
      } catch {
        // Ignore sessionStorage errors
      }

      setProgress(15);
      setLoading(true);
      setError("");
      setPage(1);

      try {
        const res = await fetch(buildApiUrl(1), { signal });
        setProgress(45);

        const contentType = res.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          throw new Error(
            "Local /api/news serverless endpoint is unavailable. Deploy on Vercel or run with `vercel dev`."
          );
        }

        const parsed = await res.json();
        setProgress(80);

        if (!res.ok || parsed.status === "error") {
          throw new Error(parsed.message || "Could not load news headlines.");
        }

        const cleanArticles = deduplicateArticles(parsed.articles || []);
        const total = parsed.totalResults || cleanArticles.length;
        setArticles(cleanArticles);
        setTotalResults(total);

        try {
          sessionStorage.setItem(
            cacheKey,
            JSON.stringify({ ts: Date.now(), articles: cleanArticles, totalResults: total })
          );
        } catch {
          // Ignore storage quota errors
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Something went wrong while fetching news.");
        setArticles([]);
        setTotalResults(0);
      } finally {
        setLoading(false);
        setProgress(100);
      }
    },
    [CACHE_TTL, buildApiUrl, cacheKey, isSearch, searchQuery, setProgress]
  );

  useEffect(() => {
    const titleLabel = isSearch
      ? searchQuery
        ? `Search: ${searchQuery}`
        : "Search"
      : capitalizeFirstLetter(category);
    document.title = `${titleLabel} - Daily News Hub`;

    const controller = new AbortController();
    fetchInitialNews(controller.signal);
    return () => controller.abort();
  }, [category, country, fetchInitialNews, isSearch, searchQuery]);

  const fetchMoreData = async () => {
    const nextPage = page + 1;
    setPage(nextPage);

    try {
      const res = await fetch(buildApiUrl(nextPage));
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) return;
      const parsed = await res.json();
      if (!res.ok || parsed.status === "error") return;

      setArticles((prev) =>
        deduplicateArticles([...prev, ...(parsed.articles || [])])
      );
      if (typeof parsed.totalResults === "number") {
        setTotalResults(parsed.totalResults);
      }
    } catch {
      // Silently stop pagination on transient scroll error
    }
  };

  const loadSamplePreview = () => {
    const sample = deduplicateArticles(sampleOutput.articles || []);
    setError("");
    setArticles(sample);
    setTotalResults(sample.length);
  };

  const headingTitle = isSearch
    ? searchQuery
      ? `Results for "${searchQuery}"`
      : "Search News"
    : category === "crypto"
    ? "Crypto & Web3"
    : `${capitalizeFirstLetter(category)} Headlines`;

  const heroArticle = articles[0];
  const gridArticles = articles.slice(1);

  return (
    <main className="main-shell">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">{headingTitle}</h1>
            <p className="page-subtitle">
              {isSearch
                ? "Live search across global sources"
                : `Curated ${category} stories • Region: ${country.toUpperCase()}`}
            </p>
          </div>
          {!loading && articles.length > 0 && (
            <span className="badge rounded-pill text-bg-secondary px-3 py-2">
              {articles.length} of {totalResults} stories
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <SkeletonGrid count={8} includeHero />
      ) : error ? (
        <div className="container">
          <div className="state-card">
            <h4 className="fw-bold mb-2">Unable to load live headlines</h4>
            <p className="mb-4" style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}>
              {error}
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-2">
              <button
                type="button"
                className="btn btn-primary rounded-pill px-4"
                onClick={() => fetchInitialNews()}
              >
                Retry
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={loadSamplePreview}
              >
                Load Sample Preview
              </button>
            </div>
          </div>
        </div>
      ) : articles.length === 0 ? (
        <div className="container">
          <div className="state-card">
            <h4 className="fw-bold mb-2">No stories found</h4>
            <p className="mb-0" style={{ color: "var(--text-secondary)" }}>
              Try another search keyword, category, or region.
            </p>
          </div>
        </div>
      ) : (
        <InfiniteScroll
          dataLength={articles.length}
          next={fetchMoreData}
          hasMore={articles.length < totalResults}
          loader={
            <div className="d-flex justify-content-center align-items-center gap-2 py-4">
              <div
                className="spinner-border spinner-border-sm text-primary"
                role="status"
                aria-hidden="true"
              />
              <span style={{ color: "var(--text-muted)", fontSize: "0.9rem", fontWeight: 500 }}>
                Loading more stories...
              </span>
            </div>
          }
        >
          <div className="container">
            {heroArticle && (
              <section className="hero-card">
                <div className="row g-0">
                  <div className="col-lg-6">
                    <div className="hero-img-wrap">
                      <img
                        src={heroArticle.urlToImage || DEFAULT_FALLBACK_IMAGE}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_FALLBACK_IMAGE;
                        }}
                        alt={heroArticle.title || "Featured news"}
                      />
                      <span className="source-badge">
                        Featured • {heroArticle.source?.name || "Top Story"}
                      </span>
                      <button
                        type="button"
                        className={`bookmark-floating-btn${
                          isArticleSaved(heroArticle.url) ? " saved" : ""
                        }`}
                        onClick={() => onToggleSave(heroArticle)}
                        aria-label="Toggle bookmark"
                      >
                        {isArticleSaved(heroArticle.url) ? "★" : "☆"}
                      </button>
                    </div>
                  </div>
                  <div className="col-lg-6 p-4 p-lg-5 d-flex flex-column justify-content-center">
                    <div
                      className="d-flex align-items-center gap-2 mb-2"
                      style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}
                    >
                      <span>{formatRelativeTime(heroArticle.publishedAt)}</span>
                      <span>•</span>
                      <span>
                        {estimateReadTime(
                          heroArticle.title,
                          heroArticle.description,
                          heroArticle.content
                        )}
                      </span>
                    </div>
                    <h2
                      className="fw-bold mb-3"
                      style={{ cursor: "pointer", lineHeight: 1.28 }}
                      onClick={() => setPreviewArticle(heroArticle)}
                    >
                      {heroArticle.title}
                    </h2>
                    <p
                      className="mb-4 line-clamp-3"
                      style={{ color: "var(--text-secondary)", lineHeight: 1.65 }}
                    >
                      {heroArticle.description ||
                        "Open quick read to inspect the story summary and full details."}
                    </p>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <button
                        type="button"
                        className="btn btn-primary rounded-pill px-4"
                        onClick={() => setPreviewArticle(heroArticle)}
                      >
                        Quick Read
                      </button>
                      <a
                        href={heroArticle.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="icon-btn"
                      >
                        Read Original ↗
                      </a>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <div className="row g-4">
              {gridArticles.map((element) => (
                <div className="col-12 col-sm-6 col-lg-3" key={element.url}>
                  <NewsItem
                    article={element}
                    isSaved={isArticleSaved(element.url)}
                    onToggleSave={onToggleSave}
                    onPreview={setPreviewArticle}
                  />
                </div>
              ))}
            </div>
          </div>
        </InfiniteScroll>
      )}

      <ArticlePreviewModal
        article={previewArticle}
        isSaved={previewArticle ? isArticleSaved(previewArticle.url) : false}
        onToggleSave={onToggleSave}
        onClose={() => setPreviewArticle(null)}
      />
    </main>
  );
};

export default News;
