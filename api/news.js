const COUNTRY_NAMES = {
  us: "United States",
  pk: "Pakistan",
  gb: "United Kingdom",
  in: "India",
  ca: "Canada",
  au: "Australia",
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

module.exports = async (req, res) => {
  const {
    category = "general",
    page = 1,
    pagesize = 12,
    country = "us",
    q = "",
  } = req.query;

  const apiKey = process.env.NEWS_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      status: "error",
      message: "NEWS_API_KEY is not configured on the server.",
    });
  }

  try {
    const trimmedQuery = String(q || "").trim();
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safePageSize = Math.min(40, Math.max(1, parseInt(pagesize, 10) || 12));
    const safeCountry = String(country || "us").toLowerCase();
    const safeCategory = String(category || "general").toLowerCase();

    let url;
    let data;

    if (trimmedQuery) {
      url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(
        trimmedQuery
      )}&searchIn=title,description&sortBy=publishedAt&language=en&page=${safePage}&pageSize=${safePageSize}&apiKey=${apiKey}`;
      const response = await fetch(url);
      data = await response.json();
      if (!response.ok || data.status === "error") {
        return res.status(response.status >= 400 ? response.status : 502).json({
          status: "error",
          message: data.message || "Failed to fetch news from upstream API.",
        });
      }
    } else if (safeCategory === "crypto") {
      const countryPrefix =
        safeCountry !== "us" && COUNTRY_NAMES[safeCountry]
          ? `${COUNTRY_NAMES[safeCountry]} `
          : "";
      url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(
        `${countryPrefix}(${CATEGORY_TERMS.crypto})`
      )}&searchIn=title,description&sortBy=publishedAt&language=en&page=${safePage}&pageSize=${safePageSize}&apiKey=${apiKey}`;
      const response = await fetch(url);
      data = await response.json();
      if (!response.ok || data.status === "error") {
        return res.status(response.status >= 400 ? response.status : 502).json({
          status: "error",
          message: data.message || "Failed to fetch news from upstream API.",
        });
      }
    } else {
      // Try top-headlines for the selected country first
      url = `https://newsapi.org/v2/top-headlines?country=${encodeURIComponent(
        safeCountry
      )}&category=${encodeURIComponent(
        safeCategory
      )}&page=${safePage}&pageSize=${safePageSize}&apiKey=${apiKey}`;
      const response = await fetch(url);
      data = await response.json();

      // NewsAPI free tier often returns 0 articles for non-US countries (e.g. pk, in, gb, ca, au).
      // Fall back to targeted country + category search so every region works reliably.
      if (
        response.ok &&
        data.status === "ok" &&
        (!Array.isArray(data.articles) || data.articles.length === 0) &&
        COUNTRY_NAMES[safeCountry]
      ) {
        const fallbackQuery = `${COUNTRY_NAMES[safeCountry]} (${
          CATEGORY_TERMS[safeCategory] || safeCategory
        })`;
        const fallbackUrl = `https://newsapi.org/v2/everything?q=${encodeURIComponent(
          fallbackQuery
        )}&searchIn=title,description&sortBy=publishedAt&language=en&page=${safePage}&pageSize=${safePageSize}&apiKey=${apiKey}`;
        const fallbackRes = await fetch(fallbackUrl);
        const fallbackData = await fallbackRes.json();
        if (fallbackRes.ok && fallbackData.status === "ok") {
          data = fallbackData;
        }
      } else if (!response.ok || data.status === "error") {
        return res.status(response.status >= 400 ? response.status : 502).json({
          status: "error",
          message: data.message || "Failed to fetch news from upstream API.",
        });
      }
    }

    res.setHeader(
      "Cache-Control",
      "s-maxage=300, stale-while-revalidate=600"
    );
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({
      status: "error",
      message: "Failed to fetch news.",
    });
  }
};
