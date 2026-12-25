const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { success, error } = require('../utils/responseHelper');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    return null;
  }
  return secret;
};

const register = async (req, res, next) => {
  try {
    const { full_name, name, email, mobile, password } = req.body;
    const user_name = String(full_name || name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanMobile = String(mobile || '').trim();
    const role = 'student';
    
    if (!user_name || !cleanEmail || !cleanMobile || !password) {
      return error(res, 'Please provide all required fields');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return error(res, 'Please provide a valid email address');
    }
    
    if (!/^\d{10}$/.test(cleanMobile)) {
      return error(res, 'Mobile must be 10 digits');
    }
    
    if (String(password).length < 8) {
      return error(res, 'Password must be at least 8 characters');
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing.length > 0) {
      return error(res, 'User with this email already exists', 409);
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(String(password), salt);

    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, mobile, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [user_name, cleanEmail, cleanMobile, password_hash, role]
    );

    const user = { id: result.insertId, full_name: user_name, name: user_name, email: cleanEmail, mobile: cleanMobile, role };
    return success(res, user, 'Registration successful', 201);
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
      return error(res, 'Server authentication is not configured (missing JWT_SECRET).', 500);
    }

    const { email, password } = req.body;
    const cleanEmail = String(email || '').trim().toLowerCase();
    
    if (!cleanEmail || !password) {
      return error(res, 'Please provide email and password');
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (rows.length === 0) {
      return error(res, 'Invalid email or password', 401);
    }

    const user = rows[0];
    if (user.is_active === 0) {
      return error(res, 'Account is inactive', 403);
    }

    const isMatch = await bcrypt.compare(String(password), user.password_hash);
    if (!isMatch) {
      return error(res, 'Invalid email or password', 401);
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: '30d' }
    );

    const userData = { id: user.id, full_name: user.full_name, email: user.email, role: user.role };
    return success(res, { token, user: userData }, 'Login successful');
  } catch (err) {
    next(err);
  }
};

const adminLogin = async (req, res, next) => {
  try {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
      return error(res, 'Server authentication is not configured (missing JWT_SECRET).', 500);
    }

    const { email, password } = req.body;
    const cleanEmail = String(email || '').trim().toLowerCase();
    
    if (!cleanEmail || !password) {
      return error(res, 'Please provide email and password');
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (rows.length === 0) {
      return error(res, 'Invalid email or password', 401);
    }

    const user = rows[0];
    if (user.role !== 'admin') {
      return error(res, 'Not authorized as admin', 403);
    }
    
    if (user.is_active === 0) {
      return error(res, 'Account is inactive', 403);
    }

    const isMatch = await bcrypt.compare(String(password), user.password_hash);
    if (!isMatch) {
      return error(res, 'Invalid email or password', 401);
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: '30d' }
    );

    const userData = { id: user.id, full_name: user.full_name, email: user.email, role: user.role };
    return success(res, { token, user: userData }, 'Admin login successful');
  } catch (err) {
    next(err);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
      return error(res, 'Server authentication is not configured (missing JWT_SECRET).', 500);
    }

    let token = req.body?.token;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return error(res, 'No token provided', 400);
    }

    // Verify token signature with ignoreExpiration: true so expired tokens from this server can be renewed
    let decoded;
    try {
      decoded = jwt.verify(token, jwtSecret, { ignoreExpiration: true });
    } catch (err) {
      return error(res, 'Invalid token signature', 401);
    }

    if (!decoded || !decoded.id) {
      return error(res, 'Invalid token payload', 401);
    }

    // Verify user exists and is active in database
    const [rows] = await pool.query('SELECT id, full_name, email, role, is_active FROM users WHERE id = ?', [decoded.id]);
    if (rows.length === 0) {
      return error(res, 'User no longer exists', 401);
    }

    const user = rows[0];
    if (user.is_active === 0) {
      return error(res, 'Account is inactive', 403);
    }

    // Issue a fresh 30-day token
    const newToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: '30d' }
    );

    const userData = { id: user.id, full_name: user.full_name, email: user.email, role: user.role };
    return success(res, { token: newToken, user: userData }, 'Token refreshed successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  adminLogin,
  refreshToken
};

