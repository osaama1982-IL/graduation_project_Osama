const express = require('express');
const router = express.Router();
const pool = require('../db.js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { isTokenBlacklisted } = require('../tokenBlacklist');

// Enhanced rate limiting with IP tracking
const loginAttempts = new Map();
const ipAttempts = new Map();
const MAX_ATTEMPTS = 5;
const MAX_IP_ATTEMPTS = 20;
const LOCKOUT_TIME = 15 * 60 * 1000; // 15 minutes
const IP_LOCKOUT_TIME = 60 * 60 * 1000; // 1 hour

const getClientIP = (req) => {
  return req.headers['x-forwarded-for'] || 
         req.connection.remoteAddress || 
         req.socket.remoteAddress ||
         (req.connection.socket ? req.connection.socket.remoteAddress : null);
};

const isRateLimited = (email, ip) => {
  // Check email-based rate limiting
  const emailAttempts = loginAttempts.get(email);
  if (emailAttempts && emailAttempts.count >= MAX_ATTEMPTS) {
    const timeSinceLastAttempt = Date.now() - emailAttempts.lastAttempt;
    if (timeSinceLastAttempt < LOCKOUT_TIME) {
      return { limited: true, reason: 'email', remainingTime: LOCKOUT_TIME - timeSinceLastAttempt };
    } else {
      loginAttempts.delete(email);
    }
  }
  
  // Check IP-based rate limiting
  const ipAttemptsData = ipAttempts.get(ip);
  if (ipAttemptsData && ipAttemptsData.count >= MAX_IP_ATTEMPTS) {
    const timeSinceLastAttempt = Date.now() - ipAttemptsData.lastAttempt;
    if (timeSinceLastAttempt < IP_LOCKOUT_TIME) {
      return { limited: true, reason: 'ip', remainingTime: IP_LOCKOUT_TIME - timeSinceLastAttempt };
    } else {
      ipAttempts.delete(ip);
    }
  }
  
  return { limited: false };
};

const recordLoginAttempt = (email, ip, success) => {
  if (success) {
    loginAttempts.delete(email);
    // Don't delete IP attempts on success, keep tracking for security
    return;
  }
  
  // Record email attempt
  const emailAttempts = loginAttempts.get(email) || { count: 0, lastAttempt: 0 };
  emailAttempts.count += 1;
  emailAttempts.lastAttempt = Date.now();
  loginAttempts.set(email, emailAttempts);
  
  // Record IP attempt
  const ipAttemptsData = ipAttempts.get(ip) || { count: 0, lastAttempt: 0 };
  ipAttemptsData.count += 1;
  ipAttemptsData.lastAttempt = Date.now();
  ipAttempts.set(ip, ipAttemptsData);
};

const generateTokens = (user, rememberMe = false) => {
  const tokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    rememberMe: !!rememberMe
  };

  const accessToken = jwt.sign(
    tokenPayload,
    process.env.JWT_SECRET || 'demo-secret-key',
    { 
      expiresIn: '1h',
      issuer: 'osma-weather-api',
      audience: 'osma-weather-client'
    }
  );

  const refreshToken = jwt.sign(
    { userId: user.id, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET || 'demo-refresh-secret',
    { 
      expiresIn: rememberMe ? '30d' : '7d',
      issuer: 'osma-weather-api',
      audience: 'osma-weather-client'
    }
  );

  return { accessToken, refreshToken };
};

// Login endpoint
router.post('/auth/login', async (req, res) => {
  const clientIP = getClientIP(req);
  
  try {
    const { email, password, rememberMe } = req.body;
    
    // Input validation
    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Email and password are required.',
        details: { email: !email, password: !password }
      });
    }

    const trimmedEmail = email.trim().toLowerCase();
    
    // Rate limiting check
    const rateLimitCheck = isRateLimited(trimmedEmail, clientIP);
    if (rateLimitCheck.limited) {
      const remainingMinutes = Math.ceil(rateLimitCheck.remainingTime / 60000);
      console.log(`Rate limit hit for ${rateLimitCheck.reason}: ${trimmedEmail} from IP: ${clientIP}`);
      return res.status(429).json({ 
        error: `Too many login attempts. Please try again in ${remainingMinutes} minutes.`,
        retryAfter: rateLimitCheck.remainingTime
      });
    }

    // Demo accounts for development/testing
    const demoAccounts = [
      {
        email: 'demo@test.com',
        password: 'Demo123456!',
        user: {
          id: 1,
          firstname: 'Demo',
          lastname: 'User',
          email: 'demo@test.com',
          city: 'Berlin',
          role: 'user'
        }
      },
      {
        email: 'admin@test.com',
        password: 'Admin123456!',
        user: {
          id: 2,
          firstname: 'Admin',
          lastname: 'User',
          email: 'admin@test.com',
          city: 'Berlin',
          role: 'admin'
        }
      }
    ];

    // Check demo accounts first
    const demoAccount = demoAccounts.find(acc => acc.email === trimmedEmail);
    if (demoAccount && demoAccount.password === password) {
      recordLoginAttempt(trimmedEmail, clientIP, true);
      
      const { accessToken, refreshToken } = generateTokens(demoAccount.user, rememberMe);
      
      console.log(`Demo login successful for: ${trimmedEmail} from IP: ${clientIP}`);
      
      return res.status(200).json({
        user: {
          ...demoAccount.user,
          lastLogin: new Date().toISOString()
        },
        accessToken,
        refreshToken,
        expiresIn: '1h',
        rememberMe: !!rememberMe,
        message: 'Login successful (Demo Mode)'
      });
    }

    // Database authentication (when database is connected)
    try {
      const { rows } = await pool.query(
        'SELECT id, firstname, lastname, email, city, role, password, last_login FROM users WHERE email = $1',
        [trimmedEmail]
      );

      if (rows.length === 0) {
        recordLoginAttempt(trimmedEmail, clientIP, false);
        console.log(`Login failed - user not found: ${trimmedEmail} from IP: ${clientIP}`);
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const user = rows[0];
      const isValidPassword = await bcrypt.compare(password, user.password);

      if (!isValidPassword) {
        recordLoginAttempt(trimmedEmail, clientIP, false);
        console.log(`Login failed - invalid password: ${trimmedEmail} from IP: ${clientIP}`);
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      // Update last login
      await pool.query(
        'UPDATE users SET last_login = NOW(), updated_at = NOW() WHERE id = $1',
        [user.id]
      );

      recordLoginAttempt(trimmedEmail, clientIP, true);
      
      const { accessToken, refreshToken } = generateTokens(user, rememberMe);
      
      console.log(`Database login successful for: ${trimmedEmail} from IP: ${clientIP}`);
      
      return res.status(200).json({
        user: {
          id: user.id,
          firstname: user.firstname,
          lastname: user.lastname,
          email: user.email,
          city: user.city,
          role: user.role,
          lastLogin: new Date().toISOString()
        },
        accessToken,
        refreshToken,
        expiresIn: '1h',
        rememberMe: !!rememberMe,
        message: 'Login successful'
      });

    } catch (dbError) {
      console.log('Database connection error, falling back to demo mode');
      // Fall back to demo account check if database is unavailable
      recordLoginAttempt(trimmedEmail, clientIP, false);
      console.log(`Login failed: ${trimmedEmail} from IP: ${clientIP}`);
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

  } catch (error) {
    console.error('Login route error:', error);
    recordLoginAttempt(req.body.email?.trim()?.toLowerCase() || 'unknown', clientIP, false);
    return res.status(500).json({ error: 'Internal server error. Please try again later.' });
  }
});

// Refresh token endpoint
router.post('/auth/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required.' });
    }

    // Check if token is blacklisted
    if (isTokenBlacklisted(refreshToken)) {
      return res.status(401).json({ error: 'Token has been revoked.' });
    }

    try {
      const decoded = jwt.verify(
        refreshToken, 
        process.env.JWT_REFRESH_SECRET || 'demo-refresh-secret',
        { 
          issuer: 'osma-weather-api',
          audience: 'osma-weather-client'
        }
      );

      if (decoded.type !== 'refresh') {
        return res.status(401).json({ error: 'Invalid token type.' });
      }

      // Get user data (demo or database)
      let user;
      const demoUsers = [
        { id: 1, email: 'demo@test.com', firstname: 'Demo', lastname: 'User', city: 'Berlin', role: 'user' },
        { id: 2, email: 'admin@test.com', firstname: 'Admin', lastname: 'User', city: 'Berlin', role: 'admin' }
      ];

      user = demoUsers.find(u => u.id === decoded.userId);
      
      if (!user) {
        try {
          const { rows } = await pool.query(
            'SELECT id, firstname, lastname, email, city, role FROM users WHERE id = $1',
            [decoded.userId]
          );
          user = rows[0];
        } catch (dbError) {
          console.log('Database error during token refresh:', dbError.message);
        }
      }

      if (!user) {
        return res.status(401).json({ error: 'User not found.' });
      }

      const { accessToken, refreshToken: newRefreshToken } = generateTokens(user, false);

      return res.status(200).json({
        accessToken,
        refreshToken: newRefreshToken,
        expiresIn: '1h',
        user: {
          ...user,
          lastLogin: new Date().toISOString()
        }
      });

    } catch (tokenError) {
      return res.status(401).json({ error: 'Invalid or expired refresh token.' });
    }

  } catch (error) {
    console.error('Token refresh error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;