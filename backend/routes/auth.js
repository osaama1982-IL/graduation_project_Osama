const express = require('express');
const router = express.Router();
const pool = require('../db.js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { addToBlacklist } = require('../tokenBlacklist');
const { optionalAuth } = require('../authMiddleware');

// Enhanced validation functions
const validateEmail = (email) => {
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email) && email.length <= 254;
};

const validatePassword = (password) => {
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special character
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return passwordRegex.test(password) && password.length <= 128;
};

const validateName = (name) => {
  return typeof name === 'string' && name.trim().length >= 2 && name.trim().length <= 50;
};

const validateCity = (city) => {
  return typeof city === 'string' && city.trim().length >= 2 && city.trim().length <= 100;
};

// Sanitize input
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return '';
  return input.trim().replace(/[<>]/g, '');
};

// Public registration is allowed but only admins may create users with role 'admin'.
router.post('/register', optionalAuth, async (req, res) => {
  try {
    const { firstname, lastname, email, city, role, password } = req.body;
    
    // Input validation
    if (!firstname || !lastname || !email || !city || !password) {
      return res.status(400).json({ 
        error: 'All fields are required.',
        details: { 
          firstname: !firstname, 
          lastname: !lastname, 
          email: !email, 
          city: !city, 
          password: !password 
        }
      });
    }

    // Sanitize inputs
    const trimmedEmail = sanitizeInput(email).toLowerCase();
    const trimmedFirstname = sanitizeInput(firstname);
    const trimmedLastname = sanitizeInput(lastname);
    const trimmedCity = sanitizeInput(city);

    // Role handling: default to 'user'. If the request attempts to set role to 'admin',
    // ensure the requester is authenticated and has admin privileges (only admins can create admins).
    let userRole = 'user';
    if (role) {
      const requestedRole = sanitizeInput(role).toLowerCase();
      if (requestedRole === 'admin') {
        if (!req.user || req.user.role !== 'admin') {
          return res.status(403).json({ error: 'Only admins can assign the admin role.' });
        }
        userRole = 'admin';
      } else if (requestedRole === 'user') {
        userRole = 'user';
      } else {
        return res.status(400).json({ error: 'Invalid role specified.' });
      }
    }

    // Enhanced validation
    if (!validateEmail(trimmedEmail)) {
      return res.status(400).json({ error: 'Invalid email format.' });
    }

    if (!validateName(trimmedFirstname)) {
      return res.status(400).json({ error: 'First name must be 2-50 characters long.' });
    }

    if (!validateName(trimmedLastname)) {
      return res.status(400).json({ error: 'Last name must be 2-50 characters long.' });
    }

    if (!validateCity(trimmedCity)) {
      return res.status(400).json({ error: 'City must be 2-100 characters long.' });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({ 
        error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&).' 
      });
    }

    if (userRole !== 'user' && userRole !== 'admin') {
      return res.status(400).json({ error: 'Invalid role specified.' });
    }

    // Check if email already exists
    const { rows: existing } = await pool.query('SELECT id FROM users WHERE email = $1', [trimmedEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email already registered.' });
    }

    // Hash password with higher cost factor for better security
    const hashed = await bcrypt.hash(password, 14);

    const insertQuery = `
      INSERT INTO users (firstname, lastname, email, city, role, password, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
      RETURNING id, firstname, lastname, email, city, role, created_at
    `;
    const values = [trimmedFirstname, trimmedLastname, trimmedEmail, trimmedCity, userRole, hashed];
    const { rows } = await pool.query(insertQuery, values);

    // Log successful registration (without sensitive data)
    console.log(`User registered successfully: ${trimmedEmail} at ${new Date().toISOString()}`);

    return res.status(201).json({
      user: rows[0],
      message: 'Registration successful. Please log in with your credentials.'
    });
    
  } catch (err) {
    console.error('Registration error:', err);
    
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email already registered.' });
    }
    
    return res.status(500).json({ error: 'Internal server error. Please try again later.' });
  }
});

// Logout endpoint
router.post('/logout', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      
      // Add token to blacklist
      try {
        addToBlacklist(token);
        console.log(`Token blacklisted for logout at ${new Date().toISOString()}`);
      } catch (blacklistError) {
        console.error('Error adding token to blacklist:', blacklistError);
        // Continue with logout even if blacklisting fails
      }
    }

    return res.status(200).json({ 
      message: 'Logout successful',
      timestamp: new Date().toISOString()
    });
    
  } catch (err) {
    console.error('Logout error:', err);
    return res.status(500).json({ error: 'Internal server error during logout.' });
  }
});

module.exports = router;
