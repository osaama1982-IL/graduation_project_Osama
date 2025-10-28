import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext-enhanced';
import { useNavigate } from 'react-router-dom';

// Multi-city dashboard: shows current weather for a list of cities, allows add/remove and persists to localStorage per user
export default function MultiCityDashboard() {
  const { user, getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const [cities, setCities] = useState([]);
  const [input, setInput] = useState('');
  const [loadingMap, setLoadingMap] = useState({});
  const [weatherMap, setWeatherMap] = useState({});
  const cacheRef = useRef({}); // session cache to avoid duplicate calls

  const storageKey = user ? `weather:cities:${user.email}` : `weather:cities:anon`;

  useEffect(() => {
    // load from localStorage or default list
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCities(parsed);
          return;
        }
      } catch (e) {
        console.warn('Invalid saved cities', e);
      }
    }

    const defaults = [];
    if (user && user.city) defaults.push(user.city);
    defaults.push('Berlin', 'Hamburg', 'München');
    setCities(Array.from(new Set(defaults)));
  }, [storageKey, user]);

  useEffect(() => {
    // persist
    if (!cities) return;
    localStorage.setItem(storageKey, JSON.stringify(cities));
  }, [cities, storageKey]);

  const fetchCityWeather = useCallback(async (city) => {
    if (!city) return;
    // Use session cache when available (5 minute TTL)
    const cache = cacheRef.current[city];
    const now = Date.now();
    if (cache && (now - cache.ts < 1000 * 60 * 5)) {
      setWeatherMap((m) => ({ ...m, [city]: cache.data }));
      return cache.data;
    }

    setLoadingMap((m) => ({ ...m, [city]: true }));
    try {
      const headers = getAuthHeaders();
      // Fetch current weather, forecast and news in parallel
      const [resCur, resFor, resNews] = await Promise.all([
        fetch(`/api/weather?city=${encodeURIComponent(city)}`, { headers: { 'Content-Type': 'application/json', ...headers } }),
        fetch(`/api/weather/forecast?city=${encodeURIComponent(city)}`, { headers: { 'Content-Type': 'application/json', ...headers } }),
        fetch(`/api/weather/news/free?city=${encodeURIComponent(city)}`, { headers: { 'Content-Type': 'application/json', ...headers } })
      ]);

      if (!resCur.ok) throw new Error('Failed to fetch current weather');
      if (!resFor.ok) throw new Error('Failed to fetch forecast');

      const [dataCur, dataFor] = await Promise.all([resCur.json(), resFor.json()]);

      // news endpoint may be optional/fallback; handle gracefully
      let dataNews = null;
      try {
        if (resNews && resNews.ok) {
          const raw = await resNews.json();
          // Normalize to array of articles
          dataNews = Array.isArray(raw.articles) ? raw.articles : (raw.articles || []);
        }
      } catch (e) {
        console.warn('news fetch failed', e);
        dataNews = [];
      }

      const data = {
        current: dataCur,
        forecast: dataFor,
        news: dataNews
      };

      cacheRef.current[city] = { ts: Date.now(), data };
      setWeatherMap((m) => ({ ...m, [city]: data }));
      return data;
    } catch (err) {
      console.error('fetchCityWeather', city, err);
      setWeatherMap((m) => ({ ...m, [city]: { error: err.message || 'Error' } }));
      return null;
    } finally {
      setLoadingMap((m) => ({ ...m, [city]: false }));
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    // fetch for all cities in parallel (but not blocking UI)
    if (!cities || cities.length === 0) return;
    cities.forEach((c) => {
      fetchCityWeather(c);
    });
  }, [cities, fetchCityWeather]);

  const handleAdd = async () => {
    const newCity = input.trim();
    if (!newCity) return;
    if (cities.includes(newCity)) {
      setInput('');
      return;
    }
    setCities((s) => [...s, newCity]);
    setInput('');
    // fetch immediately
    fetchCityWeather(newCity);
  };

  const handleRemove = (city) => {
    setCities((s) => s.filter((c) => c !== city));
    setWeatherMap((m) => {
      const copy = { ...m };
      delete copy[city];
      return copy;
    });
    // don't remove from cacheRef so user can re-add quickly
  };

  const refreshAll = async () => {
    // clear cache entries to force refetch
    cacheRef.current = {};
    await Promise.all(cities.map((c) => fetchCityWeather(c)));
  };

  if (!user) {
    return (
      <div className="centered-page" style={{ padding: 24 }}>
        <div style={{ maxWidth: 600, width: '100%', textAlign: 'center' }}>
          <h2>Please log in to use the multi-city dashboard</h2>
          <button onClick={() => navigate('/login')} style={{ marginTop: 12 }}>Go to Login</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', padding: 20, background: 'linear-gradient(135deg, #f0f9ff 0%, #fff7ed 100%)' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>📍 Your Multi-City Weather Dashboard</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={refreshAll} style={{ padding: '8px 12px', borderRadius: 8, background: '#06b6d4', color: 'white', border: 'none' }}>Refresh All</button>
            <button onClick={() => navigate('/dashboard')} style={{ padding: '8px 12px', borderRadius: 8 }}>Back</button>
          </div>
        </div>

        <div style={{ background: 'white', padding: 16, borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.06)', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Add city (e.g. London)" style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #e5e7eb' }} />
            <button onClick={handleAdd} style={{ padding: '10px 14px', borderRadius: 8, background: '#7c3aed', color: 'white', border: 'none' }}>Add</button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {cities.map((c) => {
            const entry = weatherMap[c];
            const loading = loadingMap[c];
            const w = entry ? entry.current : null;
            const forecast = entry ? entry.forecast : null;
            const news = entry ? entry.news : null;
            return (
              <div key={c} style={{ background: 'white', padding: 14, borderRadius: 10, boxShadow: '0 6px 18px rgba(0,0,0,0.06)', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontWeight: 700 }}>{c}</div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => fetchCityWeather(c)} disabled={loading} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>🔄</button>
                    <button onClick={() => handleRemove(c)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>🗑️</button>
                  </div>
                </div>

                <div style={{ marginTop: 12, minHeight: 80 }}>
                  {loading && <div>Loading…</div>}
                  {!loading && !w && <div style={{ color: '#6b7280' }}>No data</div>}
                  {w && w.error && <div style={{ color: '#ef4444' }}>{w.error}</div>}
                  {w && !w.error && (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img src={`https://openweathermap.org/img/wn/${w.icon}@2x.png`} alt={w.condition} style={{ width: 56, height: 56 }} onError={(e) => { e.target.style.display = 'none'; }} />
                        <div>
                          <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{w.temperature}°C</div>
                          <div style={{ color: '#6b7280' }}>{w.condition}</div>
                        </div>
                      </div>

                      <div style={{ marginTop: 8, fontSize: '0.85rem', color: '#6b7280' }}>
                        Last update: {w.updatedAt ? new Date(w.updatedAt).toLocaleTimeString() : '—'} {w.fallback ? '(offline)' : ''}
                      </div>

                      {/* 7-day forecast summary */}
                      {forecast && forecast.forecasts && (
                        <div style={{ marginTop: 12 }}>
                          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6 }}>
                            {forecast.forecasts.slice(0,7).map((day, idx) => (
                              <div key={idx} style={{ minWidth: 96, textAlign: 'center', padding: 6, borderRadius: 8, border: '1px solid #eef2ff', background: '#fafafa' }}>
                                <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>{day.dayName}</div>
                                <img src={`https://openweathermap.org/img/wn/${day.icon}.png`} alt={day.condition} style={{ width: 36, height: 36 }} />
                                <div style={{ fontSize: '0.95rem', fontWeight: 700 }}>{day.maxTemp}°/{day.minTemp}°</div>
                                <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{day.condition}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* News for the past 7 days */}
                      {news && news.length > 0 && (
                        <div style={{ marginTop: 12 }}>
                          <div style={{ fontWeight: 700, marginBottom: 6 }}>Weather news (last 7 days)</div>
                          <div style={{ maxHeight: 160, overflowY: 'auto' }}>
                            {news
                              .filter(a => {
                                try {
                                  const published = new Date(a.publishedAt || a.pubDate || a.date).getTime();
                                  return (Date.now() - published) <= 1000 * 60 * 60 * 24 * 7;
                                } catch (e) { return false; }
                              })
                              .slice(0,5)
                              .map((article, i) => (
                                <div key={i} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                                  <a href={article.url || article.link} target="_blank" rel="noreferrer" style={{ fontWeight: 600, color: '#1e293b', textDecoration: 'none' }}>{article.title}</a>
                                  <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{article.source || article.source?.name} • {new Date(article.publishedAt || article.pubDate || article.date).toLocaleString()}</div>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
