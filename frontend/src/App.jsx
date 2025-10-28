import './App.css'
import Login from './Login-enhanced';
import Weather from './weather';
import WeatherSimple from './WeatherSimple';
import WeatherNews from './WeatherNews';
import Register from './register-enhanced';
import Dashboard from './Dashboard';
import MultiCityDashboard from './MultiCityDashboard';
import Navigation from './Navigation-enhanced';
import ProtectedRoute from './ProtectedRoute';
import SimpleLoginTest from './SimpleLoginTest';
import QuickLogin from './QuickLogin';
import LoginWeatherIntegrationTest from './LoginWeatherIntegrationTest';
import ErrorBoundary from './ErrorBoundary';
import { AuthProvider } from './AuthContext-enhanced';
import { BrowserRouter as Router, Route, Routes, Link } from 'react-router-dom';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Navigation />
        <Routes>
          <Route path="/" element={
            <div className="homepage centered-page">
              <div className="homepage__bg animated--float" style={{
                background: `
                  radial-gradient(circle at 10% 80%, rgba(120,119,198,0.28) 0%, transparent 45%),
                  radial-gradient(circle at 85% 20%, rgba(255,255,255,0.08) 0%, transparent 40%),
                  radial-gradient(circle at 40% 40%, rgba(120,119,198,0.14) 0%, transparent 50%)`
              }} />

              <div className="homepage__container">
                <header className="hero">
                  <div className="hero__emoji animated--bounce">🌤️</div>
                  <h1 className="hero__title">Weather Status</h1>
                  <p className="hero__subtitle">Get real-time weather updates, forecasts, and manage your personalized weather dashboard with beautiful animations and helpful insights.</p>
                </header>

                <section className="features">
                  <Link to="/dashboard" style={{ textDecoration: 'none' }}>
                    <div className="card" role="button" aria-label="Dashboard">
                      <div className="card__emoji">📊</div>
                      <h3 className="card__title">Dashboard</h3>
                      <p className="card__desc">Personalized weather dashboard with advanced metrics and analytics.</p>
                    </div>
                  </Link>

                  <div className="card" aria-hidden={false}>
                    <div className="card__emoji">👤</div>
                    <h3 className="card__title">Account</h3>
                    <p className="card__desc">Manage your profile, settings, and secure sessions.</p>
                    <div className="cta">
                      <Link to="/login"><button className="btn btn--primary">Login</button></Link>
                      <Link to="/register"><button className="btn btn--secondary">Register</button></Link>
                    </div>
                  </div>
                </section>

                <Link to="/integration-test" className="footer-link">🔗 Integration Test</Link>
              </div>
            </div>
          } />
          <Route path="/login" element={<Login />} />
          <Route path="/quick-login" element={<QuickLogin />} />
          <Route path="/simple-test" element={<SimpleLoginTest />} />
          <Route path="/integration-test" element={<LoginWeatherIntegrationTest />} />
          <Route path="/register" element={<Register />} />
          <Route path="/weather" element={
            <ErrorBoundary>
              <WeatherSimple />
            </ErrorBoundary>
          } />
          <Route path="/weather-news" element={
            <ErrorBoundary>
              <WeatherNews />
            </ErrorBoundary>
          } />
          <Route path="/weather-test" element={
            <ErrorBoundary>
              <Weather />
            </ErrorBoundary>
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/multi-city" element={
            <ProtectedRoute>
              <MultiCityDashboard />
            </ProtectedRoute>
          } />
        </Routes>
      </Router>
    </AuthProvider>
  )
}

export default App
