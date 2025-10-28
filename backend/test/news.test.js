const request = require('supertest');
const path = require('path');
const backendDir = path.join(__dirname, '..');

// This test assumes the backend server is running on PORT (default 5000).
// It will skip the test if NEWS_API_KEY is not configured to avoid external calls.

describe('GET /api/weather/news', function() {
  it('returns news or sample when NEWS_API_KEY missing', async function() {
    const NEWS_API_KEY = process.env.NEWS_API_KEY;
    if (!NEWS_API_KEY || NEWS_API_KEY.includes('your_newsapi_key_here')) {
      // Hit endpoint and expect fallback sample
      const res = await request('http://localhost:5000').get('/api/weather/news?city=Berlin');
      // Should return 200 and sample note
      if (res.status !== 200) {
        throw new Error('Expected 200 OK from /api/weather/news');
      }
      if (!res.body.articles || !Array.isArray(res.body.articles)) {
        throw new Error('Expected body.articles to be an array');
      }
    } else {
      // If key present, do a live check but keep it tolerant
      const res = await request('http://localhost:5000').get('/api/weather/news?city=Berlin&limit=3');
      if (res.status !== 200) throw new Error('Expected 200 OK');
      if (!Array.isArray(res.body.articles)) throw new Error('Expected articles array');
    }
  }).timeout(15000);
});
