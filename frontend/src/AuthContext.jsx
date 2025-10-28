import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkStoredAuth = () => {
      // Check localStorage first (persistent login)
      let storedToken = localStorage.getItem('token');
      let storedUser = localStorage.getItem('user');
      let rememberMe = localStorage.getItem('rememberMe');
      let loginTime = localStorage.getItem('loginTime');
      
      // Check if persistent login has expired (30 days)
      if (storedToken && rememberMe && loginTime) {
        const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
        const isExpired = Date.now() - parseInt(loginTime) > thirtyDaysInMs;
        
        if (isExpired) {
          // Clear expired persistent login
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          localStorage.removeItem('rememberMe');
          localStorage.removeItem('loginTime');
          storedToken = null;
          storedUser = null;
        }
      }
      
      // If no persistent login, check sessionStorage
      if (!storedToken) {
        storedToken = sessionStorage.getItem('token');
        storedUser = sessionStorage.getItem('user');
      }
      
      if (storedToken && storedUser) {
        try {
          const userData = JSON.parse(storedUser);
          setToken(storedToken);
          setUser(userData);
        } catch (error) {
          console.error('Error parsing stored user data:', error);
          // Clear corrupted data
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          localStorage.removeItem('rememberMe');
          localStorage.removeItem('loginTime');
          sessionStorage.removeItem('token');
          sessionStorage.removeItem('user');
        }
      }
      setLoading(false);
    };

    checkStoredAuth();
  }, []);

    const login = (userData, authToken, rememberMe = false) => {
    console.log('AuthContext login called with:', {
      user: userData,
      token: authToken ? 'present' : 'missing',
      rememberMe
    });
    
    // Update state immediately
    setUser(userData);
    setToken(authToken);
    
    console.log('User and token state updated');
    
    // Store user data and token immediately
    if (rememberMe) {
      // Use localStorage for persistent login (30 days)
      localStorage.setItem('user', JSON.stringify(userData));
      localStorage.setItem('token', authToken);
      localStorage.setItem('rememberMe', 'true');
      localStorage.setItem('loginTime', Date.now().toString());
      console.log('Stored in localStorage for persistent login');
      
      // Clear sessionStorage to avoid conflicts
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('token');
    } else {
      // Use sessionStorage for session-only login
      sessionStorage.setItem('user', JSON.stringify(userData));
      sessionStorage.setItem('token', authToken);
      console.log('Stored in sessionStorage for session login');
      
      // Clear any existing persistent login
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('rememberMe');
      localStorage.removeItem('loginTime');
    }
    
    console.log('AuthContext login completed');
    console.log('Current user state:', userData);
    console.log('isAuthenticated:', !!(userData && authToken));
    
    // Force a state update to ensure components re-render
    setLoading(false);
  };

  const logout = async () => {
    try {
      if (token) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      }
    } catch (error) {
      console.error('Logout API error:', error);
      // Continue with local logout even if API call fails
    } finally {
      setUser(null);
      setToken(null);
      // Clear all stored auth data
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('rememberMe');
      localStorage.removeItem('loginTime');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('token');
    }
  };

  const logoutFromAllDevices = async () => {
    try {
      if (token) {
        await fetch('/api/auth/logout-all', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      }
    } catch (error) {
      console.error('Logout all devices API error:', error);
      // Continue with local logout
    } finally {
      setUser(null);
      setToken(null);
      // Clear all stored auth data
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('rememberMe');
      localStorage.removeItem('loginTime');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('token');
    }
  };

  const isAuthenticated = () => {
    return !!(user && token);
  };

  const getAuthHeaders = () => {
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    logoutFromAllDevices,
    isAuthenticated,
    getAuthHeaders
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export { useAuth, AuthProvider };