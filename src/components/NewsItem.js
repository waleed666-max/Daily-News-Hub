import React from "react";
import {
  DEFAULT_FALLBACK_IMAGE,
  estimateReadTime,
  formatRelativeTime,
} from "../utils/newsUtils";

const NewsItem = ({ article, isSaved, onToggleSave, onPreview }) => {
  const { title, description, urlToImage, url, author, publishedAt, source } = article;
  const sourceName = source?.name || "News";
  const readTime = estimateReadTime(title, description, article.content);

  return (
    <article className="news-card">
      <div className="news-img-wrap">
        <img
          src={urlToImage || DEFAULT_FALLBACK_IMAGE}
          onError={(e) => {
            e.currentTarget.src = DEFAULT_FALLBACK_IMAGE;
          }}
          alt={title || "News thumbnail"}
          loading="lazy"
        />
        <span className="source-badge">{sourceName}</span>
        <button
          type="button"
          className={`bookmark-floating-btn${isSaved ? " saved" : ""}`}
          onClick={() => onToggleSave(article)}
          aria-label={isSaved ? "Remove bookmark" : "Save article"}
          title={isSaved ? "Remove from Saved" : "Save for later"}
        >
          {isSaved ? "★" : "☆"}
        </button>
      </div>

      <div className="news-card-body">
        <div className="news-meta">
          <span>{formatRelativeTime(publishedAt)}</span>
          <span>{readTime}</span>
        </div>

        <h5
          className="news-title line-clamp-2"
          onClick={() => onPreview(article)}
          title={title}
        >
          {title || "Untitled Story"}
        </h5>

        <p className="news-desc line-clamp-3">
          {description || "Click quick read to view story details or open the full article."}
        </p>

        <div className="news-card-footer">
          <button
            type="button"
            className="btn-soft"
            onClick={() => onPreview(article)}
          >
            Quick Read
          </button>

          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-external"
            title={author ? `By ${author}` : "Open source"}
          >
            Read ↗
          </a>
        </div>
      </div>
    </article>
  );
};

export default NewsItem;
