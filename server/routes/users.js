const express = require('express');
const { body, validationResult } = require('express-validator');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { authenticateToken, requireAdminOrOwner } = require('../middleware/auth');

const router = express.Router();
const dbPath = path.join(__dirname, '../database/ski_no.db');
const db = new sqlite3.Database(dbPath);

// Get user profile
router.get('/profile', authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  const query = `
    SELECT id, email, first_name, last_name, phone, role, created_at
    FROM users
    WHERE id = ?
  `;
  
  db.get(query, [userId], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  });
});

// Update user profile
router.put('/profile', [
  authenticateToken,
  body('firstName').optional().notEmpty().trim(),
  body('lastName').optional().notEmpty().trim(),
  body('phone').optional().trim()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const userId = req.user.id;
  const { firstName, lastName, phone } = req.body;

  const updates = [];
  const params = [];
  
  if (firstName) {
    updates.push('first_name = ?');
    params.push(firstName);
  }
  
  if (lastName) {
    updates.push('last_name = ?');
    params.push(lastName);
  }
  
  if (phone !== undefined) {
    updates.push('phone = ?');
    params.push(phone);
  }
  
  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }
  
  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(userId);

  const query = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
  
  db.run(query, params, function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to update profile' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'Profile updated successfully' });
  });
});

// Get user's lesson packages
router.get('/packages', authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  const query = `
    SELECT 
      up.id,
      up.lessons_remaining,
      up.purchased_at,
      up.expires_at,
      p.name as package_name,
      p.lesson_count,
      p.discount_percentage,
      p.price as original_price
    FROM user_packages up
    JOIN packages p ON up.package_id = p.id
    WHERE up.user_id = ?
    ORDER BY up.purchased_at DESC
  `;
  
  db.all(query, [userId], (err, packages) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(packages);
  });
});

// Purchase a lesson package
router.post('/packages', [
  authenticateToken,
  body('packageId').isInt()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const userId = req.user.id;
  const { packageId } = req.body;

  // Check if package exists and is active
  db.get(
    'SELECT * FROM packages WHERE id = ? AND active = 1',
    [packageId],
    (err, package) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (!package) {
        return res.status(404).json({ error: 'Package not found or inactive' });
      }

      // In a real application, you would process payment here
      // For now, we'll just create the user package record
      
      // Set expiration date (e.g., 1 year from purchase)
      const expiresAt = new Date();
      expiresAt.setFullYear(expiresAt.getFullYear() + 1);

      db.run(
        'INSERT INTO user_packages (user_id, package_id, lessons_remaining, expires_at) VALUES (?, ?, ?, ?)',
        [userId, packageId, package.lesson_count, expiresAt.toISOString().split('T')[0]],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to purchase package' });
          }

          res.status(201).json({
            message: 'Package purchased successfully',
            package: {
              id: this.lastID,
              name: package.name,
              lessonsRemaining: package.lesson_count,
              price: package.price,
              expiresAt: expiresAt.toISOString().split('T')[0]
            }
          });
        }
      );
    }
  );
});

// Get user statistics
router.get('/stats', authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  // Get total lessons taken
  db.get(
    'SELECT COUNT(*) as total_lessons FROM bookings WHERE user_id = ? AND status = "completed"',
    [userId],
    (err, totalLessons) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      // Get lessons remaining
      db.get(
        'SELECT SUM(lessons_remaining) as lessons_remaining FROM user_packages WHERE user_id = ? AND lessons_remaining > 0',
        [userId],
        (err, lessonsRemaining) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }

          // Get total spent
          db.get(
            'SELECT SUM(price) as total_spent FROM bookings WHERE user_id = ? AND payment_status = "paid"',
            [userId],
            (err, totalSpent) => {
              if (err) {
                return res.status(500).json({ error: 'Database error' });
              }

              // Get upcoming bookings
              const today = new Date().toISOString().split('T')[0];
              db.get(
                `SELECT COUNT(*) as upcoming_bookings FROM bookings b 
                 JOIN availability a ON b.availability_id = a.id 
                 WHERE b.user_id = ? AND a.date >= ? AND b.status IN ('pending', 'confirmed')`,
                [userId, today],
                (err, upcomingBookings) => {
                  if (err) {
                    return res.status(500).json({ error: 'Database error' });
                  }

                  res.json({
                    totalLessons: totalLessons.total_lessons,
                    lessonsRemaining: lessonsRemaining.lessons_remaining || 0,
                    totalSpent: totalSpent.total_spent || 0,
                    upcomingBookings: upcomingBookings.upcoming_bookings
                  });
                }
              );
            }
          );
        }
      );
    }
  );
});

// Get all users (admin only)
router.get('/', authenticateToken, requireAdminOrOwner, (req, res) => {
  const { role, search } = req.query;
  
  let query = `
    SELECT id, email, first_name, last_name, phone, role, created_at
    FROM users
    WHERE 1=1
  `;
  
  const params = [];
  
  if (role) {
    query += ' AND role = ?';
    params.push(role);
  }
  
  if (search) {
    query += ' AND (first_name LIKE ? OR last_name LIKE ? OR email LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }
  
  query += ' ORDER BY created_at DESC';
  
  db.all(query, params, (err, users) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(users);
  });
});

// Get user by ID (admin only)
router.get('/:id', authenticateToken, requireAdminOrOwner, (req, res) => {
  const { id } = req.params;
  
  const query = `
    SELECT id, email, first_name, last_name, phone, role, created_at
    FROM users
    WHERE id = ?
  `;
  
  db.get(query, [id], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  });
});

// Update user role (admin only)
router.put('/:id/role', [
  authenticateToken,
  requireAdminOrOwner,
  body('role').isIn(['user', 'admin', 'instructor'])
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { role } = req.body;

  db.run(
    'UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [role, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to update user role' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      // If role is instructor, create instructor profile
      if (role === 'instructor') {
        db.run(
          'INSERT OR IGNORE INTO instructors (user_id) VALUES (?)',
          [id],
          (err) => {
            if (err) {
              console.error('Failed to create instructor profile:', err);
            }
          }
        );
      }

      res.json({ message: 'User role updated successfully' });
    }
  );
});

module.exports = router;

