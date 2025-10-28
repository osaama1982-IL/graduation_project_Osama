import React from 'react';
import { useAuth } from './AuthContext-enhanced';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (e) {
      console.error('Logout failed:', e);
    }
    navigate('/');
  };

  if (!user) {
    return (
      <div className="centered-page" style={{ padding: 24 }}>
        <div style={{ maxWidth: 600, width: '100%', textAlign: 'center' }}>
          <h2>Please log in to access the dashboard</h2>
          <button onClick={() => navigate('/login')} style={{ marginTop: 12 }}>Go to Login</button>
        </div>
      </div>
    );
  }

  return (
    <div className="centered-page" style={{ padding: 24 }}>
      <div style={{ maxWidth: 900, width: '100%', margin: '0 auto' }}>
        <div style={{ background: '#fff', padding: 16, borderRadius: 8, boxShadow: '0 6px 18px rgba(0,0,0,0.06)' }}>
          <h2 style={{ marginTop: 0 }}>Welcome, {user.firstName}</h2>
          <div style={{ marginBottom: 8 }}><strong>Email:</strong> {user.email}</div>
          <div style={{ marginBottom: 8 }}><strong>City:</strong> {user.city}</div>
          <div style={{ marginBottom: 8 }}><strong>Role:</strong> {user.role}</div>

          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button onClick={() => navigate('/weather')}>View Weather</button>
            <button onClick={() => navigate('/multi-city')}>Multi-City Dashboard</button>
            <button onClick={() => navigate('/register')}>Register New User</button>
            <button onClick={handleLogout} style={{ marginLeft: 'auto' }}>Logout</button>
          </div>
        </div>
      </div>
    </div>
  );
}