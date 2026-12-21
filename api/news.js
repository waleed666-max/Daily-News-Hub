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

    let url;
    if (trimmedQuery) {
      url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(
        trimmedQuery
      )}&sortBy=publishedAt&language=en&page=${safePage}&pageSize=${safePageSize}&apiKey=${apiKey}`;
    } else if (String(category).toLowerCase() === "crypto") {
      url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(
        "cryptocurrency OR bitcoin OR ethereum OR web3"
      )}&sortBy=publishedAt&language=en&page=${safePage}&pageSize=${safePageSize}&apiKey=${apiKey}`;
    } else {
      url = `https://newsapi.org/v2/top-headlines?country=${encodeURIComponent(
        country
      )}&category=${encodeURIComponent(
        category
      )}&page=${safePage}&pageSize=${safePageSize}&apiKey=${apiKey}`;
    }

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || data.status === "error") {
      return res.status(response.status >= 400 ? response.status : 502).json({
        status: "error",
        message: data.message || "Failed to fetch news from upstream API.",
      });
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
