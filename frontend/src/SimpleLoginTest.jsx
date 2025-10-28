import React, { useState } from 'react';
import { useAuth } from './AuthContext-enhanced';
import { useNavigate } from 'react-router-dom';

const SimpleLoginTest = () => {
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user, token, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const testLogin = async () => {
    setLoading(true);
    setResult('Testing login...');

    try {
      console.log('🧪 Starting login test...');
      
      // Test direct backend connection
      const response = await fetch(`${window.location.protocol}//${window.location.hostname}:5000/api/auth/login`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        mode: 'cors',
        credentials: 'include',
        body: JSON.stringify({
          email: 'demo@test.com',
          password: 'Demo123456',
          rememberMe: false
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Backend response:', data);
        
        // Call AuthContext login
        login(data.user, data.token, false);
        console.log('✅ AuthContext login called');
        
        setResult(`✅ Login successful! User: ${data.user.firstname} ${data.user.lastname}`);
        
        // Test navigation
        setTimeout(() => {
          console.log('🧭 Testing navigation...');
          navigate('/weather');
        }, 1000);
        
      } else {
        const errorData = await response.json();
        setResult(`❌ Login failed: ${errorData.error || response.statusText}`);
      }
    } catch (error) {
      console.error('❌ Login test error:', error);
      setResult(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const testNavigation = () => {
    console.log('🧭 Testing navigation directly...');
    navigate('/weather');
  };

  const testAuthState = () => {
    console.log('🔍 Current auth state:');
    console.log('User:', user);
    console.log('Token:', token ? 'present' : 'none');
    console.log('isAuthenticated:', isAuthenticated());
    setResult(`Auth State - User: ${user?.firstname || 'none'}, Token: ${token ? 'present' : 'none'}, Authenticated: ${isAuthenticated()}`);
  };

  return (
    <div style={{ padding: 20, maxWidth: 600, margin: '0 auto' }} className="centered-page">
      <h2>🧪 Simple Login Test</h2>
      
      <div style={{ marginBottom: 20 }}>
        <h3>Current State:</h3>
        <p>User: {user ? `${user.firstname} ${user.lastname}` : 'None'}</p>
        <p>Token: {token ? 'Present' : 'None'}</p>
        <p>Authenticated: {isAuthenticated() ? 'Yes' : 'No'}</p>
        <p>Current Path: {window.location.pathname}</p>
      </div>

      <div style={{ marginBottom: 20 }}>
        <button 
          onClick={testLogin} 
          disabled={loading}
          style={{ 
            padding: '10px 20px', 
            marginRight: 10, 
            backgroundColor: '#007bff', 
            color: 'white', 
            border: 'none', 
            borderRadius: 4,
            cursor: loading ? 'not-allowed' : 'pointer'
          }}
        >
          {loading ? 'Testing...' : 'Test Login'}
        </button>
        
        <button 
          onClick={testNavigation}
          style={{ 
            padding: '10px 20px', 
            marginRight: 10, 
            backgroundColor: '#28a745', 
            color: 'white', 
            border: 'none', 
            borderRadius: 4,
            cursor: 'pointer'
          }}
        >
          Test Navigation
        </button>
        
        <button 
          onClick={testAuthState}
          style={{ 
            padding: '10px 20px', 
            backgroundColor: '#ffc107', 
            color: 'black', 
            border: 'none', 
            borderRadius: 4,
            cursor: 'pointer'
          }}
        >
          Check Auth State
        </button>
      </div>

      {result && (
        <div style={{ 
          padding: 15, 
          backgroundColor: result.includes('✅') ? '#d4edda' : '#f8d7da',
          color: result.includes('✅') ? '#155724' : '#721c24',
          borderRadius: 4,
          border: `1px solid ${result.includes('✅') ? '#c3e6cb' : '#f5c6cb'}`
        }}>
          {result}
        </div>
      )}
    </div>
  );
};

export default SimpleLoginTest;