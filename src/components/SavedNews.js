import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import NewsItem from "./NewsItem";
import ArticlePreviewModal from "./ArticlePreviewModal";

const SavedNews = ({ savedArticles, onToggleSave, isArticleSaved }) => {
  const [previewArticle, setPreviewArticle] = useState(null);

  useEffect(() => {
    document.title = "Saved Articles - Daily News Hub";
  }, []);

  return (
    <main className="main-shell">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Saved Articles</h1>
            <p className="page-subtitle">
              {savedArticles.length} {savedArticles.length === 1 ? "story" : "stories"} saved on this device
            </p>
          </div>
          <Link to="/" className="icon-btn">
            ← Back to Headlines
          </Link>
        </div>

        {savedArticles.length === 0 ? (
          <div className="state-card">
            <h4 className="fw-bold mb-2">No saved articles yet</h4>
            <p className="mb-3" style={{ color: "var(--text-secondary)" }}>
              Tap the ☆ icon on any news card to save stories for offline reading later.
            </p>
            <Link to="/" className="btn btn-primary rounded-pill px-4">
              Explore Headlines
            </Link>
          </div>
        ) : (
          <div className="row g-4">
            {savedArticles.map((article) => (
              <div className="col-12 col-sm-6 col-lg-3" key={article.url}>
                <NewsItem
                  article={article}
                  isSaved={isArticleSaved(article.url)}
                  onToggleSave={onToggleSave}
                  onPreview={setPreviewArticle}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <ArticlePreviewModal
        article={previewArticle}
        isSaved={previewArticle ? isArticleSaved(previewArticle.url) : false}
        onToggleSave={onToggleSave}
        onClose={() => setPreviewArticle(null)}
      />
    </main>
  );
};

export default SavedNews;
