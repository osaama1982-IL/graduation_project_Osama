import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";

function Login() {
  const [form, setForm] = useState({ email: "", password: "", rememberMe: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated()) {
      const from = location.state?.from?.pathname || '/weather-news';
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location]);

  const handleChange = (e) => {
    const { id, value, type, checked } = e.target;
    setForm(prev => ({ 
      ...prev, 
      [id]: type === 'checkbox' ? checked : value 
    }));
    
    // Clear field-specific error when user starts typing
    if (fieldErrors[id]) {
      setFieldErrors(prev => ({ ...prev, [id]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};
    
    if (!form.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errors.email = 'Please enter a valid email address';
    }
    
    if (!form.password) {
      errors.password = 'Password is required';
    } else if (form.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }
    
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    setError("");
    setSuccess("");

    console.log('=== LOGIN ATTEMPT START ===');
    console.log('Form data:', { 
      email: form.email.trim(), 
      password: '***',
      rememberMe: form.rememberMe 
    });

    try {
      console.log('Making request to /api/auth/login');
      
      // Try proxy route first, then fallback to direct connection
      let response;
      try {
        response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({
            email: form.email.trim(),
            password: form.password,
            rememberMe: form.rememberMe
          })
        });
      } catch (proxyError) {
        console.log('Proxy failed, trying direct connection:', proxyError);
        // Fallback to direct backend connection
        response = await fetch('http://localhost:5000/api/auth/login', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            email: form.email.trim(),
            password: form.password,
            rememberMe: form.rememberMe
          })
        });
      }

      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);

      if (!response.ok) {
        let errorText = '';
        try {
          errorText = await response.text();
        } catch {
          errorText = 'Unable to read error response';
        }
        console.log('Error response:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      console.log('Response data:', data);

      if (data.user && data.token) {
        console.log('✅ Login successful!');
        setSuccess("Login successful! Redirecting to weather dashboard...");
        
        console.log('Calling AuthContext login...');
        login(data.user, data.token, form.rememberMe);
        console.log('AuthContext login called');
        
        // Wait for state update before navigation
        console.log('Waiting for auth state update...');
        setTimeout(() => {
          console.log('Navigating to /weather-news after auth state update');
          const targetPath = location.state?.from?.pathname || '/weather-news';
          console.log('Target path:', targetPath);
          navigate(targetPath, { replace: true });
        }, 200); // Small delay to ensure state update
        
      } else {
        console.log('❌ Invalid response structure:', data);
        setError('Invalid response from server. Please try again.');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError(err.message || 'Login failed. Please check your credentials and try again.');
    } finally {
      setLoading(false);
      console.log('=== LOGIN ATTEMPT END ===');
    }
  };

  return (
    <div style={{ 
      maxWidth: 420, 
      margin: "40px auto", 
      padding: "30px", 
      border: "1px solid #e0e0e0", 
      borderRadius: "12px",
      boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
      backgroundColor: "#fff",
      // eslint-disable-next-line spellcheck/spell-checker
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
    }}>
      <div style={{ textAlign: 'center', marginBottom: '25px' }}>
        <h2 style={{ 
          color: '#333', 
          marginBottom: '8px', 
          fontSize: '24px',
          fontWeight: '600'
        }}>
          Welcome Back
        </h2>
        <p style={{ 
          color: '#666', 
          margin: 0, 
          fontSize: '14px' 
        }}>
          Sign in to access your weather dashboard
        </p>
      </div>

      {error && (
        <div style={{ 
          backgroundColor: '#fee', 
          color: '#c53030', 
          padding: '12px 16px', 
          marginBottom: '20px', 
          borderRadius: '8px',
          border: '1px solid #fed7d7',
          fontSize: '14px',
          display: 'flex',
          alignItems: 'center'
        }}>
          <span style={{ marginRight: '8px' }}>⚠️</span>
          {error}
        </div>
      )}

      {success && (
        <div style={{ 
          backgroundColor: '#f0fff4', 
          color: '#38a169', 
          padding: '12px 16px', 
          marginBottom: '20px', 
          borderRadius: '8px',
          border: '1px solid #9ae6b4',
          fontSize: '14px',
          display: 'flex',
          alignItems: 'center'
        }}>
          <span style={{ marginRight: '8px' }}>✅</span>
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '20px' }}>
          <label 
            htmlFor="email" 
            style={{ 
              display: 'block', 
              marginBottom: '6px', 
              fontWeight: '500', 
              color: '#374151',
              fontSize: '14px'
            }}
          >
            Email Address
          </label>
          <input
            id="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
            disabled={loading}
            style={{ 
              width: "100%", 
              padding: "12px 16px", 
              fontSize: "14px",
              border: fieldErrors.email ? "2px solid #f56565" : "2px solid #e2e8f0",
              borderRadius: "8px",
              backgroundColor: loading ? '#f7fafc' : '#fff',
              outline: 'none',
              transition: 'border-color 0.2s',
              boxSizing: 'border-box'
            }}
            placeholder="Enter your email address"
            onFocus={(e) => e.target.style.borderColor = '#4299e1'}
            onBlur={(e) => e.target.style.borderColor = fieldErrors.email ? '#f56565' : '#e2e8f0'}
          />
          {fieldErrors.email && (
            <span style={{ 
              color: '#f56565', 
              fontSize: '12px', 
              marginTop: '4px', 
              display: 'block' 
            }}>
              {fieldErrors.email}
            </span>
          )}
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label 
            htmlFor="password" 
            style={{ 
              display: 'block', 
              marginBottom: '6px', 
              fontWeight: '500', 
              color: '#374151',
              fontSize: '14px'
            }}
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            required
            disabled={loading}
            style={{ 
              width: "100%", 
              padding: "12px 16px", 
              fontSize: "14px",
              border: fieldErrors.password ? "2px solid #f56565" : "2px solid #e2e8f0",
              borderRadius: "8px",
              backgroundColor: loading ? '#f7fafc' : '#fff',
              outline: 'none',
              transition: 'border-color 0.2s',
              boxSizing: 'border-box'
            }}
            placeholder="Enter your password"
            onFocus={(e) => e.target.style.borderColor = '#4299e1'}
            onBlur={(e) => e.target.style.borderColor = fieldErrors.password ? '#f56565' : '#e2e8f0'}
          />
          {fieldErrors.password && (
            <span style={{ 
              color: '#f56565', 
              fontSize: '12px', 
              marginTop: '4px', 
              display: 'block' 
            }}>
              {fieldErrors.password}
            </span>
          )}
        </div>

        <div style={{ marginBottom: '25px' }}>
          <label style={{ 
            display: 'flex', 
            alignItems: 'center', 
            fontSize: '14px', 
            color: '#374151',
            cursor: 'pointer'
          }}>
            <input
              id="rememberMe"
              type="checkbox"
              checked={form.rememberMe}
              onChange={handleChange}
              disabled={loading}
              style={{ 
                marginRight: '8px',
                transform: 'scale(1.1)'
              }}
            />
            {' '}Remember me for 30 days
          </label>
        </div>
        
        <button 
          type="submit" 
          disabled={loading}
          style={{ 
            width: "100%", 
            padding: "14px", 
            backgroundColor: loading ? '#a0aec0' : '#4299e1', 
            color: 'white', 
            border: 'none', 
            borderRadius: '8px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '16px',
            fontWeight: '600',
            transition: 'background-color 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          onMouseOver={(e) => {
            if (!loading) e.target.style.backgroundColor = '#3182ce';
          }}
          onMouseOut={(e) => {
            if (!loading) e.target.style.backgroundColor = '#4299e1';
          }}
          onFocus={(e) => {
            if (!loading) e.target.style.backgroundColor = '#3182ce';
          }}
          onBlur={(e) => {
            if (!loading) e.target.style.backgroundColor = '#4299e1';
          }}
        >
          {loading ? (
            <>
              <span style={{ 
                display: 'inline-block', 
                width: '16px', 
                height: '16px', 
                border: '2px solid #fff',
                borderTop: '2px solid transparent',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                marginRight: '8px'
              }}></span>
              Signing In...
            </>
          ) : (
            'Sign In'
          )}
        </button>
      </form>
      
      <div style={{ marginTop: '25px', textAlign: 'center', borderTop: '1px solid #e2e8f0', paddingTop: '20px' }}>
        <p style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#666' }}>
          Don't have an account?{' '}
          <a 
            href="/register" 
            style={{ 
              color: '#4299e1', 
              textDecoration: 'none', 
              fontWeight: '500'
            }}
            onMouseOver={(e) => e.target.style.textDecoration = 'underline'}
            onMouseOut={(e) => e.target.style.textDecoration = 'none'}
          >
            Create Account
          </a>
        </p>
        <p style={{ margin: 0, fontSize: '12px', color: '#999' }}>
          Secure login powered by industry-standard encryption
        </p>
      </div>
      
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
}

export default Login;
