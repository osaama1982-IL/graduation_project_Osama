import { useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { useNavigate } from "react-router-dom";

const WeatherSimple = () => {
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // Safely access AuthContext with error handling
  let user, logout, getAuthHeaders;
  try {
    const authContext = useAuth();
    user = authContext.user;
    logout = authContext.logout;
    getAuthHeaders = authContext.getAuthHeaders;
  } catch (authError) {
    console.error('Auth context error in WeatherSimple:', authError);
    setError(`Auth Context Error: ${authError.message}`);
    user = null;
    logout = () => {};
    getAuthHeaders = () => ({});
  }

  useEffect(() => {
    console.log('WeatherSimple mounted with user:', user);
  }, [user]);

  if (error) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20
      }}>
        <div style={{
          background: 'white',
          padding: 30,
          borderRadius: 20,
          boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
          textAlign: 'center'
        }}>
          <h2 style={{ color: '#ef4444', marginBottom: '20px' }}>
            ⚠️ Weather Component Error
          </h2>
          <p style={{ color: '#64748b', marginBottom: '20px' }}>
            {error}
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              background: '#8ec5fc',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            🔄 Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)',
      padding: 20,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <div style={{
        background: 'white',
        padding: 40,
        borderRadius: 20,
        boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
        textAlign: 'center',
        maxWidth: 500
      }}>
        <h1 style={{ color: '#5b21b6', marginBottom: '20px' }}>
          🌤️ Weather Dashboard
        </h1>
        
        {user ? (
          <div>
            <p style={{ marginBottom: '20px' }}>
              Welcome, {user.firstname || 'User'}!
            </p>
            <p style={{ color: '#64748b', marginBottom: '30px' }}>
              ✅ Authentication working correctly
            </p>
            <button
              onClick={() => logout()}
              style={{
                background: '#ef4444',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: 'pointer',
                marginRight: '10px'
              }}
            >
              🚪 Logout
            </button>
          </div>
        ) : (
          <div>
            <p style={{ color: '#64748b', marginBottom: '30px' }}>
              ❌ No user authenticated
            </p>
            <button
              onClick={() => navigate('/login')}
              style={{
                background: '#3b82f6',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              🔑 Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default WeatherSimple;