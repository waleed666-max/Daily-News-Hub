import React, { useEffect } from "react";
import {
  DEFAULT_FALLBACK_IMAGE,
  cleanArticleContent,
  estimateReadTime,
  formatRelativeTime,
} from "../utils/newsUtils";

const ArticlePreviewModal = ({ article, isSaved, onToggleSave, onClose }) => {
  useEffect(() => {
    if (!article) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [article, onClose]);

  if (!article) return null;

  const cleanedContent = cleanArticleContent(article.content);
  const readTime = estimateReadTime(
    article.title,
    article.description,
    article.content
  );

  return (
    <div
      className="preview-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Article preview"
    >
      <div className="preview-modal" onClick={(e) => e.stopPropagation()}>
        <div className="position-relative">
          <img
            src={article.urlToImage || DEFAULT_FALLBACK_IMAGE}
            onError={(e) => {
              e.currentTarget.src = DEFAULT_FALLBACK_IMAGE;
            }}
            alt={article.title || "News preview"}
            className="preview-modal-img"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="bookmark-floating-btn"
            style={{ top: "14px", right: "14px", width: "38px", height: "38px" }}
          >
            ✕
          </button>
        </div>

        <div className="p-4">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2" style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
            <span className="badge rounded-pill text-bg-primary">
              {article.source?.name || "News"}
            </span>
            <span>•</span>
            <span>{formatRelativeTime(article.publishedAt)}</span>
            <span>•</span>
            <span>{readTime}</span>
            {article.author && (
              <>
                <span>•</span>
                <span>By {article.author}</span>
              </>
            )}
          </div>

          <h3 className="fw-bold mb-3" style={{ lineHeight: 1.3 }}>
            {article.title}
          </h3>

          {article.description && (
            <div className="takeaway-box">
              <div className="fw-semibold mb-1" style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--accent)" }}>
                Quick Summary
              </div>
              <div>{article.description}</div>
            </div>
          )}

          {cleanedContent && (
            <p style={{ color: "var(--text-secondary)", lineHeight: 1.7 }}>
              {cleanedContent}
            </p>
          )}

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 mt-3 border-top" style={{ borderColor: "var(--border-color)" }}>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onToggleSave(article)}
            >
              {isSaved ? "★ Saved" : "☆ Save for Later"}
            </button>

            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary rounded-pill px-4"
            >
              Read Full Story ↗
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArticlePreviewModal;
