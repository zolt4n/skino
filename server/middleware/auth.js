const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../database/ski_no.db');
const db = new sqlite3.Database(dbPath);

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }

    // Get user details from database
    db.get(
      'SELECT id, email, first_name, last_name, role FROM users WHERE id = ?',
      [decoded.userId],
      (err, user) => {
        if (err || !user) {
          return res.status(403).json({ error: 'User not found' });
        }

        req.user = {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role
        };
        next();
      }
    );
  });
};

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Middleware to check if user is instructor
const requireInstructor = (req, res, next) => {
  if (!req.user || req.user.role !== 'instructor') {
    return res.status(403).json({ error: 'Instructor access required' });
  }
  next();
};

// Middleware to check if user is admin or instructor
const requireAdminOrInstructor = (req, res, next) => {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'instructor')) {
    return res.status(403).json({ error: 'Admin or instructor access required' });
  }
  next();
};

// Middleware to check if user is admin or the owner of the resource
const requireAdminOrOwner = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role === 'admin') {
    return next();
  }

  // For user resources, check if they own the resource
  const resourceUserId = req.params.userId || req.body.userId;
  if (req.user.id.toString() === resourceUserId?.toString()) {
    return next();
  }

  return res.status(403).json({ error: 'Access denied' });
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireInstructor,
  requireAdminOrInstructor,
  requireAdminOrOwner
};

