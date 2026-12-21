export const CATEGORIES = [
  { key: "general", label: "Top", path: "/" },
  { key: "business", label: "Business", path: "/business" },
  { key: "technology", label: "Tech", path: "/technology" },
  { key: "crypto", label: "Crypto", path: "/crypto" },
  { key: "science", label: "Science", path: "/science" },
  { key: "health", label: "Health", path: "/health" },
  { key: "sports", label: "Sports", path: "/sports" },
  { key: "entertainment", label: "Entertainment", path: "/entertainment" },
];

export const COUNTRIES = [
  { code: "us", label: "US" },
  { code: "pk", label: "PK" },
  { code: "gb", label: "UK" },
  { code: "in", label: "IN" },
  { code: "ca", label: "CA" },
  { code: "au", label: "AU" },
];

export const DEFAULT_FALLBACK_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0f172a"/>
          <stop offset="100%" stop-color="#1e3a8a"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#g)"/>
      <circle cx="650" cy="90" r="140" fill="#3b82f6" fill-opacity="0.16"/>
      <circle cx="150" cy="360" r="110" fill="#e11d48" fill-opacity="0.14"/>
      <text x="50%" y="48%" dominant-baseline="middle" text-anchor="middle" fill="#e2e8f0" font-family="sans-serif" font-size="28" font-weight="700">Daily News Hub</text>
      <text x="50%" y="58%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="16">Global Headlines</text>
    </svg>`
  );

export function formatRelativeTime(dateString) {
  if (!dateString) return "Recently";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Recently";

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "Just now";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function estimateReadTime(title = "", description = "", content = "") {
  const words = `${title} ${description} ${content}`.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return `${minutes} min read`;
}

export function cleanArticleContent(content = "") {
  if (!content) return "";
  return content.replace(/\s*\[\+\d+\s*chars\]\s*$/i, "").trim();
}

const SAVED_STORAGE_KEY = "dnh_saved_articles_v1";

export function loadSavedArticles() {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedArticles(articles) {
  try {
    localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(articles));
  } catch {
    // Ignore storage quota errors
  }
}
