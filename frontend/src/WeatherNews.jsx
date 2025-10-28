import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext-enhanced';
import { Link, useLocation } from 'react-router-dom';

export default function WeatherNews() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { getAuthHeaders, isAuthenticated } = useAuth();
  const location = useLocation();

  useEffect(() => {
    let mounted = true;
    const fetchNews = async () => {
      setLoading(true);
      setError('');
      try {
  const headers = { 'Content-Type': 'application/json', ...(getAuthHeaders() || {}) };
  // Use the free RSS-based news endpoint by default (no API key required)
  const res = await fetch('/api/weather/news/free', { headers });
        if (!res.ok) throw new Error('Failed to fetch news');
        const data = await res.json();
        if (mounted) setArticles(data.articles || data || []);
      } catch (err) {
        console.error('Failed to load news:', err);
        if (mounted) setError(err.message || 'Could not load news');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchNews();
    return () => { mounted = false; };
  }, [isAuthenticated, getAuthHeaders]);

  if (loading) return <div className="weather-page centered-page"><div className="weather-container container">Loading news...</div></div>;
  if (error) return <div className="weather-page centered-page"><div className="weather-container container" style={{color:'#b91c1c'}}>Error loading news: {error}</div></div>;

  return (
    <div className="weather-page centered-page">
      <div className="weather-container container">
        <div className="weather-card news-hero card--elevated">
          <h2>🌦️ Weather News</h2>
          <p className="small-muted">Latest weather-related headlines and articles.</p>
        </div>

        {articles.length === 0 && (
          <div className="weather-card">No news available.</div>
        )}

        <div className="news-grid">
          {articles.map((a, idx) => (
            <article key={idx} className="news-article news-item">
              <h3>{a.title}</h3>
              {a.source && <div className="meta">{a.source.name || a.source}</div>}
              <p>{a.description}</p>
              <div className="article-cta">
                {a.url && <a href={a.url} target="_blank" rel="noreferrer" className="btn-ghost">Read more →</a>}
                {isAuthenticated() ? (
                  <button onClick={() => alert('Saved (demo)')} className="btn btn--primary">⭐ Save</button>
                ) : (
                  <Link to="/login" state={{ from: location }} className="btn-ghost">Log in to save</Link>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
