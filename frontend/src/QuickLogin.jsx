import React, { useState } from 'react';
import { useAuth } from './AuthContext-enhanced';
import { useNavigate } from 'react-router-dom';

const QuickLogin = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleQuickLogin = async () => {
    setLoading(true);
    setResult('Logging in...');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'demo@test.com',
          password: 'Demo123456',
          rememberMe: false
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Quick login successful');
        
        login(data.user, data.token, false);
        setResult('✅ Login successful! Redirecting to weather...');
        
        // Redirect to weather page
        setTimeout(() => {
          navigate('/weather');
        }, 1000);
      } else {
        setResult('❌ Login failed');
      }
    } catch (error) {
      setResult('❌ Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 20, textAlign: 'center' }} className="centered-page">
      <h2>🚀 Quick Access to Weather</h2>
      <p>Click the button below to login and access the weather page</p>
      
      <button 
        onClick={handleQuickLogin}
        disabled={loading}
        style={{
          padding: '15px 30px',
          fontSize: '16px',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          cursor: loading ? 'not-allowed' : 'pointer'
        }}
      >
        {loading ? 'Logging in...' : 'Login & Go to Weather'}
      </button>
      
      {result && (
        <div style={{ 
          marginTop: 20, 
          padding: 15,
          backgroundColor: result.includes('✅') ? '#d4edda' : '#f8d7da',
          color: result.includes('✅') ? '#155724' : '#721c24',
          borderRadius: 8,
          display: 'inline-block'
        }}>
          {result}
        </div>
      )}
      
      <div style={{ marginTop: 30, fontSize: '14px', color: '#666' }}>
        <p>Or manually navigate to:</p>
        <p><strong>Protected Weather:</strong> <a href="/weather">/weather</a> (requires login)</p>
        <p><strong>Test Weather:</strong> <a href="/weather-test">/weather-test</a> (no login required)</p>
      </div>
    </div>
  );
};

export default QuickLogin;