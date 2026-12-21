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

const RSS_FEEDS = {
  pk: {
    general: [
      { url: "https://www.geo.tv/rss/1/1", source: "Geo News" },
      { url: "https://www.dawn.com/feeds/home", source: "Dawn" },
      { url: "https://tribune.com.pk/feed/latest", source: "Express Tribune" },
    ],
    business: [
      { url: "https://www.geo.tv/rss/1/3", source: "Geo Business" },
      { url: "https://www.dawn.com/feeds/business", source: "Dawn Business" },
      { url: "https://tribune.com.pk/feed/business", source: "Express Tribune" },
    ],
    sports: [
      { url: "https://www.geo.tv/rss/1/4", source: "Geo Sports" },
      { url: "https://www.dawn.com/feeds/sport", source: "Dawn Sport" },
      { url: "https://tribune.com.pk/feed/sports", source: "Express Tribune" },
    ],
    technology: [
      { url: "https://www.dawn.com/feeds/tech", source: "Dawn Tech" },
      { url: "https://feeds.bbci.co.uk/news/technology/rss.xml", source: "BBC Tech" },
      { url: "https://tribune.com.pk/feed/tech", source: "Express Tribune Tech" },
    ],
    crypto: [
      { url: "https://www.coindesk.com/arc/outboundfeeds/rss/", source: "CoinDesk" },
    ],
    science: [
      { url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", source: "BBC Science" },
    ],
    health: [
      { url: "https://feeds.bbci.co.uk/news/health/rss.xml", source: "BBC Health" },
    ],
    entertainment: [
      { url: "https://www.geo.tv/rss/1/5", source: "Geo Entertainment" },
      { url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml", source: "BBC Entertainment" },
      { url: "https://tribune.com.pk/feed/life-style", source: "Express Tribune" },
    ],
  },
  default: {
    general_us: [{ url: "https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml", source: "BBC News" }],
    general_gb: [{ url: "https://feeds.bbci.co.uk/news/uk/rss.xml", source: "BBC UK" }],
    general_in: [{ url: "https://feeds.bbci.co.uk/news/world/asia/india/rss.xml", source: "BBC India" }],
    general_ca: [{ url: "https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml", source: "BBC Canada" }],
    general_au: [{ url: "https://feeds.bbci.co.uk/news/world/australia/rss.xml", source: "BBC Australia" }],
    general: [{ url: "https://feeds.bbci.co.uk/news/rss.xml", source: "BBC News" }],
    business: [{ url: "https://feeds.bbci.co.uk/news/business/rss.xml", source: "BBC Business" }],
    technology: [{ url: "https://feeds.bbci.co.uk/news/technology/rss.xml", source: "BBC Tech" }],
    crypto: [{ url: "https://www.coindesk.com/arc/outboundfeeds/rss/", source: "CoinDesk" }],
    science: [{ url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", source: "BBC Science" }],
    health: [{ url: "https://feeds.bbci.co.uk/news/health/rss.xml", source: "BBC Health" }],
    sports: [{ url: "https://feeds.bbci.co.uk/sport/rss.xml", source: "BBC Sport" }],
    entertainment: [{ url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml", source: "BBC Entertainment" }],
  },
};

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

function extractImageFromItem(rawItem, rawDescHtml) {
  const patterns = [
    /<media:content[^>]+url=["']([^"']+)["']/i,
    /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
    /<enclosure[^>]+url=["']([^"']+)["'][^>]*type=["']image\//i,
    /<enclosure[^>]+type=["']image\/[^"']*["'][^>]*url=["']([^"']+)["']/i,
  ];

  for (const p of patterns) {
    const m = rawItem.match(p);
    if (m && m[1]) {
      return m[1]
        .replace(/^http:\/\//i, "https://")
        .replace("/ace/standard/240/", "/ace/standard/976/");
    }
  }

  const decodedDesc = decodeHtmlEntities(rawDescHtml);
  const imgMatch = decodedDesc.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch && imgMatch[1]) {
    return imgMatch[1].replace(/^http:\/\//i, "https://");
  }

  return null;
}

function parseRssItems(xml = "", defaultSource = "News") {
  const items = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/gi) || [];

  for (const rawItem of itemMatches) {
    const rawTitle = stripTags(extractTag(rawItem, "title"));
    const link = stripTags(extractTag(rawItem, "link"));
    const pubDate = stripTags(extractTag(rawItem, "pubDate"));
    const rawSource = stripTags(extractTag(rawItem, "source")) || defaultSource;
    const rawDescHtml = extractTag(rawItem, "description");
    const rawDesc = stripTags(rawDescHtml);
    const urlToImage = extractImageFromItem(rawItem, rawDescHtml);

    if (!rawTitle || !link) continue;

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

  // Always return newest articles first
  items.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  return items;
}

function getGoogleNewsFeed(category, country, q) {
  const cfg = COUNTRY_CONFIG[country] || COUNTRY_CONFIG.us;
  const ceid = `${cfg.gl}:en`;
  if (q) {
    return {
      url: `https://news.google.com/rss/search?q=${encodeURIComponent(
        q
      )}&hl=${cfg.hl}&gl=${cfg.gl}&ceid=${ceid}`,
      source: "Google News",
    };
  }
  if (category === "general") {
    return {
      url: `https://news.google.com/rss?hl=${cfg.hl}&gl=${cfg.gl}&ceid=${ceid}`,
      source: "Google News",
    };
  }
  const term = CATEGORY_TERMS[category] || category;
  return {
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(
      term
    )}&hl=${cfg.hl}&gl=${cfg.gl}&ceid=${ceid}`,
    source: "Google News",
  };
}

function resolveRssCandidates(category, country, q) {
  if (q) {
    return [getGoogleNewsFeed(category, country, q)];
  }

  const list = [];
  if (country === "pk" && RSS_FEEDS.pk[category]) {
    list.push(...RSS_FEEDS.pk[category]);
  } else if (category === "general" && RSS_FEEDS.default[`general_${country}`]) {
    list.push(...RSS_FEEDS.default[`general_${country}`]);
  } else if (RSS_FEEDS.default[category]) {
    list.push(...RSS_FEEDS.default[category]);
  } else {
    list.push(...RSS_FEEDS.default.general);
  }

  // Always keep Google News RSS as a guaranteed final safety net
  list.push(getGoogleNewsFeed(category, country, ""));
  return list;
}

async function fetchOgImage(url) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    // Read only first ~30KB where <head> meta tags live
    const html = (await res.text()).slice(0, 35000);
    const m =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
      html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i);
    return m && m[1] ? decodeHtmlEntities(m[1]) : null;
  } catch {
    return null;
  }
}

async function enrichMissingImages(articles = []) {
  await Promise.allSettled(
    articles.map(async (item) => {
      if (!item.urlToImage && item.url && !item.url.includes("news.google.com")) {
        const og = await fetchOgImage(item.url);
        if (og) item.urlToImage = og;
      }
    })
  );
  return articles;
}

const SEARCH_RICH_FEEDS = [
  { url: "https://feeds.bbci.co.uk/sport/football/rss.xml", source: "BBC Football" },
  { url: "https://www.espncricinfo.com/rss/content/story/feeds/0.xml", source: "ESPNcricinfo" },
  { url: "https://feeds.bbci.co.uk/sport/rss.xml", source: "BBC Sport" },
  { url: "https://feeds.bbci.co.uk/news/rss.xml", source: "BBC News" },
  { url: "https://feeds.bbci.co.uk/news/technology/rss.xml", source: "BBC Tech" },
  { url: "https://feeds.bbci.co.uk/news/business/rss.xml", source: "BBC Business" },
  { url: "https://www.coindesk.com/arc/outboundfeeds/rss/", source: "CoinDesk" },
  { url: "https://www.geo.tv/rss/1/1", source: "Geo News" },
];

async function searchRichRssFeeds(q, page, pageSize) {
  const terms = String(q || "")
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 1);
  if (terms.length === 0) return null;

  const results = await Promise.allSettled(
    SEARCH_RICH_FEEDS.map(async (feed) => {
      const res = await fetch(feed.url, {
        signal: AbortSignal.timeout(3500),
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        },
      });
      if (!res.ok) return [];
      const xml = await res.text();
      return parseRssItems(xml, feed.source);
    })
  );

  const seen = new Set();
  const matched = [];
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    for (const item of r.value) {
      if (seen.has(item.url)) continue;
      const haystack = `${item.title} ${item.description}`.toLowerCase();
      if (terms.every((t) => haystack.includes(t))) {
        seen.add(item.url);
        matched.push(item);
      }
    }
  }

  if (matched.length === 0) return null;
  matched.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

  const start = (page - 1) * pageSize;
  const sliced = matched.slice(start, start + pageSize);
  await enrichMissingImages(sliced);

  return {
    status: "ok",
    totalResults: matched.length,
    articles: sliced,
    sourceProvider: "rss-search",
  };
}

async function fetchRssFallback({ category, country, q, page, pageSize }) {
  if (q) {
    const richResult = await searchRichRssFeeds(q, page, pageSize);
    if (richResult && richResult.articles.length > 0) {
      return richResult;
    }
  }

  const candidates = resolveRssCandidates(category, country, q);

  for (const feed of candidates) {
    try {
      const rssRes = await fetch(feed.url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "application/rss+xml, application/xml, text/xml, */*",
        },
      });
      if (!rssRes.ok) continue;

      const xml = await rssRes.text();
      const allItems = parseRssItems(xml, feed.source);
      if (allItems.length === 0) continue;

      const start = (page - 1) * pageSize;
      const sliced = allItems.slice(start, start + pageSize);
      await enrichMissingImages(sliced);

      return {
        status: "ok",
        totalResults: allItems.length,
        articles: sliced,
        sourceProvider: "rss",
      };
    } catch {
      // Try next candidate feed
    }
  }

  throw new Error("Unable to load news from backup feeds.");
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

  const cacheKey = `v6|${safeCategory}|${safeCountry}|${trimmedQuery}|${safePage}|${safePageSize}`;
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

  if (!data) {
    try {
      data = await fetchRssFallback({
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
