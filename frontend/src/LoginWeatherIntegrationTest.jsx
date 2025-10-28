import React, { useState } from 'react';
import { useAuth } from './AuthContext-enhanced';
import { useNavigate } from 'react-router-dom';

const LoginWeatherIntegrationTest = () => {
  const [testResults, setTestResults] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const { login, user, token, isAuthenticated, getAuthHeaders } = useAuth();
  const navigate = useNavigate();

  const addResult = (test, status, message) => {
    setTestResults(prev => [...prev, { test, status, message, timestamp: Date.now() }]);
  };

  const runIntegrationTests = async () => {
    setIsRunning(true);
    setTestResults([]);

    try {
      // Test 1: Check initial auth state
      addResult('Initial Auth State', 'info', `Authenticated: ${isAuthenticated()}, User: ${user?.firstname || 'none'}`);

      // Test 2: Login Test
      addResult('Login Test', 'running', 'Attempting login...');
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
          login(data.user, data.token, false);
          addResult('Login Test', 'success', `Login successful for ${data.user.firstname}`);
          
          // Wait for state update
          await new Promise(resolve => setTimeout(resolve, 500));
          
          // Test 3: Auth State After Login
          addResult('Auth State After Login', 'info', `Authenticated: ${isAuthenticated()}, User: ${user?.firstname || 'none'}`);
          
          // Test 4: Auth Headers Test
          const headers = getAuthHeaders();
          addResult('Auth Headers', headers.Authorization ? 'success' : 'error', 
            headers.Authorization ? 'Authorization header present' : 'No authorization header');
          
          // Test 5: Weather API Test with Auth
          addResult('Weather API with Auth', 'running', 'Testing weather API with authentication...');
          try {
            const weatherResponse = await fetch('/api/weather?city=Berlin', {
              headers: {
                'Content-Type': 'application/json',
                ...getAuthHeaders()
              }
            });
            
            if (weatherResponse.ok) {
              const weatherData = await weatherResponse.json();
              addResult('Weather API with Auth', 'success', `Weather data received for ${weatherData.city}`);
            } else {
              addResult('Weather API with Auth', 'error', `Weather API failed: ${weatherResponse.status}`);
            }
          } catch (error) {
            addResult('Weather API with Auth', 'error', `Weather API error: ${error.message}`);
          }
          
          // Test 6: Cities API Test with Auth
          addResult('Cities API with Auth', 'running', 'Testing cities API with authentication...');
          try {
            const citiesResponse = await fetch('/api/cities/german/major', {
              headers: {
                'Content-Type': 'application/json',
                ...getAuthHeaders()
              }
            });
            
            if (citiesResponse.ok) {
              const citiesData = await citiesResponse.json();
              addResult('Cities API with Auth', 'success', `Cities data received: ${citiesData.length} cities`);
            } else {
              addResult('Cities API with Auth', 'warning', `Cities API status: ${citiesResponse.status} (may not require auth)`);
            }
          } catch (error) {
            addResult('Cities API with Auth', 'error', `Cities API error: ${error.message}`);
          }
          
          // Test 7: Navigation Test
          addResult('Navigation Test', 'info', 'Testing navigation to weather page...');
          setTimeout(() => {
            navigate('/weather');
            addResult('Navigation Test', 'success', 'Navigation to weather page initiated');
          }, 2000);
          
        } else {
          addResult('Login Test', 'error', `Login failed: ${response.status}`);
        }
      } catch (error) {
        addResult('Login Test', 'error', `Login error: ${error.message}`);
      }

    } catch (error) {
      addResult('Integration Test', 'error', `Test suite error: ${error.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return '#28a745';
      case 'error': return '#dc3545';
      case 'warning': return '#ffc107';
      case 'running': return '#007bff';
      default: return '#6c757d';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      case 'running': return '🔄';
      default: return 'ℹ️';
    }
  };

  return (
    <div style={{ padding: 20, maxWidth: 800, margin: '0 auto' }} className="centered-page">
      <h1>🔗 Login-Weather Integration Test</h1>
      
      <div style={{ marginBottom: 20, padding: 15, backgroundColor: '#f8f9fa', borderRadius: 8 }}>
        <h3>Current State</h3>
        <p><strong>User:</strong> {user ? `${user.firstname} ${user.lastname} (${user.email})` : 'Not logged in'}</p>
        <p><strong>Token:</strong> {token ? 'Present' : 'None'}</p>
        <p><strong>Authenticated:</strong> {isAuthenticated() ? '✅ Yes' : '❌ No'}</p>
        <p><strong>Auth Headers:</strong> {JSON.stringify(getAuthHeaders())}</p>
      </div>
      
      <div style={{ marginBottom: 20 }}>
        <button 
          onClick={runIntegrationTests}
          disabled={isRunning}
          style={{
            padding: '10px 20px',
            fontSize: '16px',
            backgroundColor: isRunning ? '#6c757d' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            cursor: isRunning ? 'not-allowed' : 'pointer',
            marginRight: 10
          }}
        >
          {isRunning ? 'Running Tests...' : 'Run Integration Tests'}
        </button>
        
        <button 
          onClick={clearResults}
          style={{
            padding: '10px 20px',
            fontSize: '16px',
            backgroundColor: '#6c757d',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            marginRight: 10
          }}
        >
          Clear Results
        </button>
        
        <button 
          onClick={() => navigate('/weather')}
          style={{
            padding: '10px 20px',
            fontSize: '16px',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer'
          }}
        >
          Go to Weather Page
        </button>
      </div>
      
      <div style={{ backgroundColor: 'white', border: '1px solid #dee2e6', borderRadius: 8 }}>
        <div style={{ padding: 15, borderBottom: '1px solid #dee2e6', backgroundColor: '#f8f9fa' }}>
          <h3 style={{ margin: 0 }}>Test Results ({testResults.length})</h3>
        </div>
        
        <div style={{ maxHeight: 400, overflowY: 'auto', padding: 15 }}>
          {testResults.length === 0 ? (
            <p style={{ color: '#6c757d', fontStyle: 'italic' }}>No test results yet. Click "Run Integration Tests" to start.</p>
          ) : (
            testResults.map((result, index) => (
              <div 
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: 10,
                  marginBottom: 10,
                  backgroundColor: '#f8f9fa',
                  borderRadius: 6,
                  borderLeft: `4px solid ${getStatusColor(result.status)}`
                }}
              >
                <span style={{ fontSize: '18px', marginRight: 10 }}>
                  {getStatusIcon(result.status)}
                </span>
                <div style={{ flex: 1 }}>
                  <strong style={{ color: getStatusColor(result.status) }}>
                    {result.test}
                  </strong>
                  <div style={{ fontSize: '14px', color: '#6c757d', marginTop: 2 }}>
                    {result.message}
                  </div>
                </div>
                <small style={{ color: '#6c757d' }}>
                  {new Date(result.timestamp).toLocaleTimeString()}
                </small>
              </div>
            ))
          )}
        </div>
      </div>
      
      <div style={{ marginTop: 20, padding: 15, backgroundColor: '#e7f3ff', borderRadius: 8 }}>
        <h4>Integration Test Coverage:</h4>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li>Initial authentication state check</li>
          <li>Login API functionality</li>
          <li>AuthContext state update after login</li>
          <li>Authentication headers generation</li>
          <li>Weather API calls with authentication</li>
          <li>Cities API calls with authentication</li>
          <li>Navigation to weather page</li>
        </ul>
      </div>
    </div>
  );
};

export default LoginWeatherIntegrationTest;