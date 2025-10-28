import React, { useState } from 'react';
import { useAuth } from './AuthContext-enhanced';
import { useNavigate, useLocation } from 'react-router-dom';

function Navigation() {
  const { user, logout, logoutFromAllDevices } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showLogoutMenu, setShowLogoutMenu] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async (allDevices = false) => {
    setLoggingOut(true);
    try {
      if (allDevices) {
        await logoutFromAllDevices();
      } else {
        await logout();
      }
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout failed:', error);
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
      setShowLogoutMenu(false);
    }
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <nav className="nav bg-white shadow-lg border-b border-gray-200">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and main navigation */}
          <div className="flex items-center space-x-8">
            <div className="flex-shrink-0">
              <h1 className="nav__brand text-xl font-bold text-blue-600">Weather App</h1>
            </div>
            
            <div className="hidden md:flex space-x-6 nav__links">
              <button
                onClick={() => navigate('/')}
                className={`nav__link px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive('/') 
                    ? 'text-blue-600 bg-blue-50' 
                    : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
                }`}
              >
                Home
              </button>
              
              {user && (
                <>
                  <button
                    onClick={() => navigate('/weather')}
                    className={`nav__link px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive('/weather') 
                        ? 'text-blue-600 bg-blue-50' 
                        : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
                    }`}
                  >
                    Weather
                  </button>
                  
                  <button
                    onClick={() => navigate('/dashboard')}
                    className={`nav__link px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive('/dashboard') 
                        ? 'text-blue-600 bg-blue-50' 
                        : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
                    }`}
                  >
                    Dashboard
                  </button>
                </>
              )}
            </div>
          </div>

          {/* User menu */}
          <div className="flex items-center space-x-4">
            {user ? (
              <div className="relative">
                <div className="flex items-center space-x-3">
                  {/* User info */}
                  <div className="hidden sm:flex flex-col items-end">
                    <span className="text-sm font-medium text-gray-900">
                      {user.firstname} {user.lastname}
                    </span>
                    <span className="text-xs text-gray-500 capitalize">
                      {user.role} • {user.city}
                    </span>
                  </div>
                  
                  {/* User avatar and dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setShowLogoutMenu(!showLogoutMenu)}
                      className="flex items-center space-x-2 bg-white border border-gray-300 rounded-full px-3 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                    >
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm font-medium">
                          {user.firstname.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {/* Dropdown menu */}
                    {showLogoutMenu && (
                      <div className="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-50">
                        <div className="py-1">
                          {/* User info in mobile */}
                          <div className="sm:hidden px-4 py-2 border-b border-gray-100">
                            <div className="text-sm font-medium text-gray-900">
                              {user.firstname} {user.lastname}
                            </div>
                            <div className="text-xs text-gray-500">
                              {user.email}
                            </div>
                          </div>
                          
                          <button
                            onClick={() => {
                              navigate('/profile');
                              setShowLogoutMenu(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <span>Profile Settings</span>
                          </button>
                          
                          <div className="border-t border-gray-100 my-1"></div>
                          
                          <button
                            onClick={() => handleLogout(false)}
                            disabled={loggingOut}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2 disabled:opacity-50"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>
                          </button>
                          
                          <button
                            onClick={() => handleLogout(true)}
                            disabled={loggingOut}
                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2 disabled:opacity-50"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                            <span>Sign out from all devices</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
                <div className="flex items-center space-x-3">
                <button
                  onClick={() => navigate('/login')}
                  className="nav__link text-gray-600 hover:text-blue-600 px-3 py-2 text-sm font-medium transition-colors"
                >
                  Sign in
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="btn bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Sign up
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {user && (
        <div className="md:hidden border-t border-gray-200 bg-gray-50">
            <div className="px-2 py-3 space-y-1">
            <button
              onClick={() => navigate('/')}
                className={`nav__link block w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/') 
                  ? 'text-blue-600 bg-blue-50' 
                  : 'text-gray-600 hover:text-blue-600 hover:bg-white'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => navigate('/weather')}
                className={`nav__link block w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/weather') 
                  ? 'text-blue-600 bg-blue-50' 
                  : 'text-gray-600 hover:text-blue-600 hover:bg-white'
              }`}
            >
              Weather
            </button>
            <button
              onClick={() => navigate('/dashboard')}
                className={`nav__link block w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/dashboard') 
                  ? 'text-blue-600 bg-blue-50' 
                  : 'text-gray-600 hover:text-blue-600 hover:bg-white'
              }`}
            >
              Dashboard
            </button>
          </div>
        </div>
      )}
      
      {/* Click outside to close dropdown */}
      {showLogoutMenu && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setShowLogoutMenu(false)}
        ></div>
      )}
    </nav>
  );
}

export default Navigation;