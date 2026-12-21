const COUNTRY_CONFIG = {
  us: { name: "United States", gl: "US", hl: "en-US" },
  pk: { name: "Pakistan", gl: "PK", hl: "en-PK" },
  gb: { name: "United Kingdom", gl: "GB", hl: "en-GB" },
  in: { name: "India", gl: "IN", hl: "en-IN" },
  ca: { name: "Canada", gl: "CA", hl: "en-CA" },
  au: { name: "Australia", gl: "AU", hl: "en-AU" },
};

const CATEGORY_TERMS = {
  general: "news OR headlines",
  business: "business OR economy OR finance",
  technology: "technology OR tech OR AI",
  crypto: "cryptocurrency OR bitcoin OR ethereum OR web3",
  science: "science OR space OR research",
  health: "health OR medical OR wellness",
  sports: "sports OR cricket OR football",
  entertainment: "entertainment OR movies OR music",
};

// In-memory cache across warm serverless invocations (15 minutes)
const MEMORY_CACHE = new Map();
const CACHE_TTL_MS = 15 * 60 * 1000;

function decodeHtmlEntities(str = "") {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTags(str = "") {
  return decodeHtmlEntities(str).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function extractTag(block, tag) {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = block.match(regex);
  return match ? match[1].trim() : "";
}

function parseGoogleNewsRss(xml = "") {
  const items = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/gi) || [];

  for (const rawItem of itemMatches) {
    const rawTitle = stripTags(extractTag(rawItem, "title"));
    const link = stripTags(extractTag(rawItem, "link"));
    const pubDate = stripTags(extractTag(rawItem, "pubDate"));
    const rawSource = stripTags(extractTag(rawItem, "source")) || "Google News";
    const rawDesc = stripTags(extractTag(rawItem, "description"));
    const mediaMatch = rawItem.match(/<media:content[^>]+url=["']([^"']+)["']/i);
    const urlToImage = mediaMatch ? mediaMatch[1] : null;

    if (!rawTitle || !link) continue;

    // Google News titles often end with " - Source Name"
    const suffix = ` - ${rawSource}`;
    const cleanTitle = rawTitle.endsWith(suffix)
      ? rawTitle.slice(0, -suffix.length).trim()
      : rawTitle;

    const cleanDesc =
      rawDesc && rawDesc !== cleanTitle
        ? rawDesc
        : `Latest coverage from ${rawSource}. Open Quick Read or the original link for full details.`;

    items.push({
      source: { id: null, name: rawSource },
      author: rawSource,
      title: cleanTitle,
      description: cleanDesc,
      url: link,
      urlToImage,
      publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
      content: cleanDesc,
    });
  }

  return items;
}

async function fetchGoogleNewsFallback({ category, country, q, page, pageSize }) {
  const cfg = COUNTRY_CONFIG[country] || COUNTRY_CONFIG.us;
  const ceid = `${cfg.gl}:en`;
  let rssUrl;

  if (q) {
    rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
      q
    )}&hl=${cfg.hl}&gl=${cfg.gl}&ceid=${ceid}`;
  } else if (category === "general") {
    rssUrl = `https://news.google.com/rss?hl=${cfg.hl}&gl=${cfg.gl}&ceid=${ceid}`;
  } else {
    const queryTerm = CATEGORY_TERMS[category] || category;
    rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
      queryTerm
    )}&hl=${cfg.hl}&gl=${cfg.gl}&ceid=${ceid}`;
  }

  const rssRes = await fetch(rssUrl, {
    headers: { "User-Agent": "DailyNewsHub/1.0" },
  });
  if (!rssRes.ok) {
    throw new Error("Fallback RSS feed unavailable.");
  }

  const xml = await rssRes.text();
  const allItems = parseGoogleNewsRss(xml);
  const start = (page - 1) * pageSize;
  const sliced = allItems.slice(start, start + pageSize);

  return {
    status: "ok",
    totalResults: allItems.length,
    articles: sliced,
    sourceProvider: "rss",
  };
}

module.exports = async (req, res) => {
  const {
    category = "general",
    page = 1,
    pagesize = 12,
    country = "us",
    q = "",
  } = req.query;

  const trimmedQuery = String(q || "").trim();
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safePageSize = Math.min(40, Math.max(1, parseInt(pagesize, 10) || 12));
  const safeCountry = String(country || "us").toLowerCase();
  const safeCategory = String(category || "general").toLowerCase();

  const cacheKey = `${safeCategory}|${safeCountry}|${trimmedQuery}|${safePage}|${safePageSize}`;
  const cached = MEMORY_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");
    return res.status(200).json(cached.data);
  }

  const apiKey = process.env.NEWS_API_KEY;
  let data = null;

  if (apiKey) {
    try {
      let url;
      if (trimmedQuery) {
        url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(
          trimmedQuery
        )}&searchIn=title,description&sortBy=publishedAt&language=en&page=${safePage}&pageSize=${safePageSize}&apiKey=${apiKey}`;
      } else if (safeCategory === "crypto") {
        const prefix =
          safeCountry !== "us" && COUNTRY_CONFIG[safeCountry]
            ? `${COUNTRY_CONFIG[safeCountry].name} `
            : "";
        url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(
          `${prefix}(${CATEGORY_TERMS.crypto})`
        )}&searchIn=title,description&sortBy=publishedAt&language=en&page=${safePage}&pageSize=${safePageSize}&apiKey=${apiKey}`;
      } else if (safeCountry === "us") {
        url = `https://newsapi.org/v2/top-headlines?country=us&category=${encodeURIComponent(
          safeCategory
        )}&page=${safePage}&pageSize=${safePageSize}&apiKey=${apiKey}`;
      } else {
        // Single targeted request for non-US countries (saves quota)
        const countryName = COUNTRY_CONFIG[safeCountry]?.name || safeCountry;
        const catQuery = CATEGORY_TERMS[safeCategory] || safeCategory;
        url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(
          `${countryName} (${catQuery})`
        )}&searchIn=title,description&sortBy=publishedAt&language=en&page=${safePage}&pageSize=${safePageSize}&apiKey=${apiKey}`;
      }

      const response = await fetch(url);
      const parsed = await response.json();

      if (
        response.ok &&
        parsed.status === "ok" &&
        Array.isArray(parsed.articles) &&
        parsed.articles.length > 0
      ) {
        data = parsed;
      }
    } catch {
      // Fall through to RSS fallback
    }
  }

  // Automatic fallback to unlimited Google News RSS when NewsAPI hits rate limit or returns empty
  if (!data) {
    try {
      data = await fetchGoogleNewsFallback({
        category: safeCategory,
        country: safeCountry,
        q: trimmedQuery,
        page: safePage,
        pageSize: safePageSize,
      });
    } catch (err) {
      return res.status(502).json({
        status: "error",
        message: "Unable to load news from both primary and backup feeds.",
      });
    }
  }

  MEMORY_CACHE.set(cacheKey, { ts: Date.now(), data });
  res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");
  return res.status(200).json(data);
};
