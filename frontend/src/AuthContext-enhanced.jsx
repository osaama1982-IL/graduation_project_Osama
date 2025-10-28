import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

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
  const [accessToken, setAccessToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Auto-refresh token before it expires
  useEffect(() => {
    let refreshTimer;
    
    if (accessToken) {
      // Refresh token 5 minutes before it expires (assuming 1 hour expiry)
      const refreshInterval = 55 * 60 * 1000; // 55 minutes
      refreshTimer = setTimeout(async () => {
        await refreshAccessToken();
      }, refreshInterval);
    }
    
    return () => {
      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }
    };
  }, [accessToken]);

  const refreshAccessToken = useCallback(async () => {
    if (!refreshToken) return false;
    
    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });
      
      if (response.ok) {
        const data = await response.json();
        setAccessToken(data.accessToken);
        setRefreshToken(data.refreshToken);
        setUser(data.user);
        
        // Update stored tokens
        const rememberMe = localStorage.getItem('rememberMe') === 'true';
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem('accessToken', data.accessToken);
        storage.setItem('refreshToken', data.refreshToken);
        storage.setItem('user', JSON.stringify(data.user));
        
        return true;
      } else {
        // Refresh failed, logout user
        await logout();
        return false;
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      await logout();
      return false;
    }
  }, [refreshToken]);

  useEffect(() => {
    const checkStoredAuth = async () => {
      try {
        // Check localStorage first (persistent login)
        let storedAccessToken = localStorage.getItem('accessToken');
        let storedRefreshToken = localStorage.getItem('refreshToken');
        let storedUser = localStorage.getItem('user');
        let rememberMe = localStorage.getItem('rememberMe');
        let loginTime = localStorage.getItem('loginTime');
        
        // Check if persistent login has expired (30 days)
        if (storedAccessToken && rememberMe && loginTime) {
          const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
          const isExpired = Date.now() - parseInt(loginTime) > thirtyDaysInMs;
          
          if (isExpired) {
            // Clear expired persistent login
            localStorage.clear();
            storedAccessToken = null;
            storedRefreshToken = null;
            storedUser = null;
          }
        }
        
        // If no persistent login, check sessionStorage
        if (!storedAccessToken) {
          storedAccessToken = sessionStorage.getItem('accessToken');
          storedRefreshToken = sessionStorage.getItem('refreshToken');
          storedUser = sessionStorage.getItem('user');
        }
        
        if (storedAccessToken && storedRefreshToken && storedUser) {
          try {
            const userData = JSON.parse(storedUser);
            setAccessToken(storedAccessToken);
            setRefreshToken(storedRefreshToken);
            setUser(userData);
            
            // Try to refresh the token to ensure it's still valid
            const refreshed = await refreshAccessToken();
            if (!refreshed) {
              // Token refresh failed, clear auth
              setAccessToken(null);
              setRefreshToken(null);
              setUser(null);
            }
          } catch (error) {
            console.error('Error parsing stored user data:', error);
            // Clear corrupted data
            localStorage.clear();
            sessionStorage.clear();
          }
        }
      } catch (error) {
        console.error('Auth check error:', error);
      } finally {
        setLoading(false);
      }
    };

    checkStoredAuth();
  }, [refreshAccessToken]);

  const login = async (email, password, rememberMe = false) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe })
      });

      const data = await response.json();

      if (response.ok) {
        // Set state
        setUser(data.user);
        setAccessToken(data.accessToken);
        setRefreshToken(data.refreshToken);
        
        // Store tokens and user data
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem('user', JSON.stringify(data.user));
        storage.setItem('accessToken', data.accessToken);
        storage.setItem('refreshToken', data.refreshToken);
        
        if (rememberMe) {
          localStorage.setItem('rememberMe', 'true');
          localStorage.setItem('loginTime', Date.now().toString());
          // Clear sessionStorage to avoid conflicts
          sessionStorage.clear();
        } else {
          // Clear any existing persistent login
          localStorage.clear();
        }
        
        console.log('Login successful:', data.user.email);
        return { success: true, user: data.user, message: data.message };
      } else {
        console.error('Login failed:', data.error);
        return { success: false, error: data.error };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Network error. Please try again.' };
    }
  };

  const logout = async () => {
    try {
      if (accessToken) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        });
      }
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      // Clear state
      setUser(null);
      setAccessToken(null);
      setRefreshToken(null);
      
      // Clear all stored auth data
      localStorage.clear();
      sessionStorage.clear();
      
      console.log('Logout completed');
    }
  };

  const logoutFromAllDevices = async () => {
    try {
      if (accessToken) {
        await fetch('/api/auth/logout-all', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        });
      }
    } catch (error) {
      console.error('Logout all devices API error:', error);
    } finally {
      // Clear state
      setUser(null);
      setAccessToken(null);
      setRefreshToken(null);
      
      // Clear all stored auth data
      localStorage.clear();
      sessionStorage.clear();
      
      console.log('Logout from all devices completed');
    }
  };

  const isAuthenticated = () => {
    return !!(user && accessToken);
  };

  // Memoize header helper so consumers can safely use it in effect dependency lists
  const getAuthHeaders = useCallback(() => {
    return accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {};
  }, [accessToken]);

  // Enhanced API request function with automatic token refresh
  const authenticatedRequest = async (url, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...options.headers
    };

    let response = await fetch(url, {
      ...options,
      headers
    });

    // If token expired, try to refresh and retry
    if (response.status === 401 && refreshToken) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        // Retry request with new token
        response = await fetch(url, {
          ...options,
          headers: {
            ...headers,
            ...getAuthHeaders()
          }
        });
      }
    }

    return response;
  };

  const value = {
    user,
    accessToken,
    refreshToken,
    loading,
    login,
    logout,
    logoutFromAllDevices,
    isAuthenticated,
    getAuthHeaders,
    authenticatedRequest,
    refreshAccessToken
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export { useAuth, AuthProvider };