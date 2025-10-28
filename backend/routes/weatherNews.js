const express = require('express');
const axios = require('axios');

const router = express.Router();

// Simple in-memory cache: key -> { ts, data }
const cache = new Map();
const DEFAULT_TTL = parseInt(process.env.NEWS_CACHE_TTL_MS || '300000', 10); // 5 minutes

function makeCacheKey(q, language, pageSize) {
  return `q=${q}|lang=${language}|size=${pageSize}`;
}

// GET /api/weather/news?q=..&city=..&limit=..
router.get('/news', async (req, res) => {
  try {
    const city = req.query.city;
    const qParam = req.query.q;
    const limit = Math.min(parseInt(req.query.limit || '10', 10), 50);
    const language = req.query.language || 'en';

    // Build query: prefer `q` param, else use `city weather`, else default to 'weather'
    let q = 'weather';
    if (qParam && qParam.trim()) q = qParam.trim();
    else if (city && city.trim()) q = `${city.trim()} weather`;

    const cacheKey = makeCacheKey(q, language, limit);
    const now = Date.now();
    const cached = cache.get(cacheKey);
    if (cached && (now - cached.ts) < DEFAULT_TTL) {
      return res.json({ fromCache: true, query: q, articles: cached.data });
    }

    const NEWS_API_KEY = process.env.NEWS_API_KEY;
    if (!NEWS_API_KEY || NEWS_API_KEY.includes('your_newsapi_key_here')) {
      // Return sample fallback data when key not configured
      const sample = [
        {
          title: `Weather update for ${city || 'your area'}`,
          source: 'Local News (sample)',
          publishedAt: new Date().toISOString(),
          description: 'Sample weather news. Set NEWS_API_KEY in .env to fetch real data.',
          url: 'https://example.com/sample-weather-article',
          urlToImage: null
        }
      ];
      return res.json({ fromCache: false, query: q, articles: sample, note: 'NEWS_API_KEY not configured. This is fallback sample data.' });
    }

    // Query NewsAPI.org
    const apiUrl = 'https://newsapi.org/v2/everything';
    const params = {
      q,
      language,
      pageSize: limit,
      sortBy: 'publishedAt',
      apiKey: NEWS_API_KEY
    };

    const r = await axios.get(apiUrl, { params, timeout: 10_000 });
    const items = (r.data.articles || []).map(a => ({
      title: a.title,
      source: a.source && a.source.name ? a.source.name : 'unknown',
      publishedAt: a.publishedAt,
      description: a.description,
      url: a.url,
      urlToImage: a.urlToImage
    }));

    // Cache result
    cache.set(cacheKey, { ts: Date.now(), data: items });

    res.json({ fromCache: false, query: q, articles: items });
  } catch (err) {
    console.error('weatherNews error:', err && err.message ? err.message : err);
    res.status(500).json({ error: 'Failed to fetch news', detail: err && err.message });
  }
});

// GET /api/weather/news/free?q=..&city=..&limit=..&language=..
// Free endpoint using public RSS feeds (Google News RSS) — no API key required.
router.get('/news/free', async (req, res) => {
  try {
    const city = req.query.city;
    const qParam = req.query.q;
    const limit = Math.min(parseInt(req.query.limit || '10', 10), 50);
    const language = req.query.language || 'en';

    let q = 'weather';
    if (qParam && qParam.trim()) q = qParam.trim();
    else if (city && city.trim()) q = `${city.trim()} weather`;

    const cacheKey = makeCacheKey(q, language, limit) + '|free';
    const now = Date.now();
    const cached = cache.get(cacheKey);
    if (cached && (now - cached.ts) < DEFAULT_TTL) {
      return res.json({ fromCache: true, query: q, articles: cached.data, source: 'rss-free' });
    }

    // Build Google News RSS search URL. Example:
    // https://news.google.com/rss/search?q=Berlin+weather&hl=en-US&gl=US&ceid=US:en
    const encodedQuery = encodeURIComponent(q);
    const hl = language === 'en' ? 'en-US' : (language + '-' + language.toUpperCase());
    const gl = 'US';
    const rssUrl = `https://news.google.com/rss/search?q=${encodedQuery}&hl=${hl}&gl=${gl}&ceid=${gl}:${language}`;

    const r = await axios.get(rssUrl, { timeout: 10_000, responseType: 'text' });
    const xml = r.data;

    // Very small and robust XML parsing without additional dependencies
    const items = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/gim;
    let match;
    while ((match = itemRegex.exec(xml)) && items.length < limit) {
      const itemXml = match[1];
      const getTag = (tag) => {
        const re = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'im');
        const m = re.exec(itemXml);
        return m ? m[1].trim() : null;
      };

      const title = getTag('title') || null;
      const link = getTag('link') || null;
      const pubDate = getTag('pubDate') || null;
      let description = getTag('description') || null;

      // Clean description HTML, remove CDATA wrapper if present
      if (description) {
        description = description.replace(/<!\[CDATA\[|\]\]>/g, '').trim();
      }

      // Source extraction (some feeds include <source> or source in description)
      const sourceMatch = /<source[^>]*>([\s\S]*?)<\/source>/im.exec(itemXml);
      const source = sourceMatch ? sourceMatch[1].trim() : null;

      items.push({ title, source: source || 'unknown', publishedAt: pubDate, description, url: link, urlToImage: null });
    }

    // Cache results
    cache.set(cacheKey, { ts: Date.now(), data: items });

    res.json({ fromCache: false, query: q, articles: items, source: 'rss-free' });
  } catch (err) {
    console.error('weatherNews/free error:', err && err.message ? err.message : err);
    res.status(500).json({ error: 'Failed to fetch free news RSS', detail: err && err.message });
  }
});

module.exports = router;
