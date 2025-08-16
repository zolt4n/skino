const express = require('express');
const { body, validationResult } = require('express-validator');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { authenticateToken, requireInstructor } = require('../middleware/auth');

const router = express.Router();
const dbPath = path.join(__dirname, '../database/ski_no.db');
const db = new sqlite3.Database(dbPath);

// Get instructor's schedule
router.get('/schedule', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { date, status } = req.query;
  
  // First, get instructor ID
  db.get('SELECT id FROM instructors WHERE user_id = ?', [userId], (err, instructor) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!instructor) {
      return res.status(403).json({ error: 'Instructor profile not found' });
    }

    let query = `
      SELECT 
        a.id,
        a.date,
        a.start_time,
        a.end_time,
        a.status,
        b.name as boat_name,
        b.type as boat_type,
        b.capacity,
        CASE 
          WHEN b.id IS NOT NULL THEN 'available'
          ELSE 'booked'
        END as slot_type
      FROM availability a
      JOIN boats b ON a.boat_id = b.id
      WHERE a.instructor_id = ?
    `;
    
    const params = [instructor.id];
    
    if (date) {
      query += ' AND a.date = ?';
      params.push(date);
    }
    
    if (status) {
      query += ' AND a.status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY a.date, a.start_time';
    
    db.all(query, params, (err, schedule) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(schedule);
    });
  });
});

// Get instructor's bookings
router.get('/bookings', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { date, status } = req.query;
  
  // First, get instructor ID
  db.get('SELECT id FROM instructors WHERE user_id = ?', [userId], (err, instructor) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!instructor) {
      return res.status(403).json({ error: 'Instructor profile not found' });
    }

    let query = `
      SELECT 
        b.id,
        b.lesson_type,
        b.price,
        b.status,
        b.payment_status,
        b.notes,
        b.created_at,
        a.date,
        a.start_time,
        a.end_time,
        boat.name as boat_name,
        boat.type as boat_type,
        u.first_name as user_first_name,
        u.last_name as user_last_name,
        u.email as user_email,
        u.phone as user_phone,
        fm.name as family_member_name,
        fm.type as family_member_type,
        fm.age as family_member_age
      FROM bookings b
      JOIN availability a ON b.availability_id = a.id
      JOIN boats boat ON a.boat_id = boat.id
      JOIN users u ON b.user_id = u.id
      LEFT JOIN family_members fm ON b.family_member_id = fm.id
      WHERE a.instructor_id = ?
    `;
    
    const params = [instructor.id];
    
    if (date) {
      query += ' AND a.date = ?';
      params.push(date);
    }
    
    if (status) {
      query += ' AND b.status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY a.date DESC, a.start_time DESC';
    
    db.all(query, params, (err, bookings) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(bookings);
    });
  });
});

// Get instructor's today's schedule
router.get('/today', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const today = new Date().toISOString().split('T')[0];
  
  // First, get instructor ID
  db.get('SELECT id FROM instructors WHERE user_id = ?', [userId], (err, instructor) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!instructor) {
      return res.status(403).json({ error: 'Instructor profile not found' });
    }

    const query = `
      SELECT 
        a.id,
        a.date,
        a.start_time,
        a.end_time,
        a.status,
        b.name as boat_name,
        b.type as boat_type,
        b.capacity,
        CASE 
          WHEN bk.id IS NOT NULL THEN 'booked'
          ELSE 'available'
        END as slot_type,
        bk.id as booking_id,
        bk.lesson_type,
        bk.notes as booking_notes,
        u.first_name as user_first_name,
        u.last_name as user_last_name,
        u.phone as user_phone,
        fm.name as family_member_name,
        fm.type as family_member_type,
        fm.age as family_member_age
      FROM availability a
      JOIN boats b ON a.boat_id = b.id
      LEFT JOIN bookings bk ON a.id = bk.availability_id
      LEFT JOIN users u ON bk.user_id = u.id
      LEFT JOIN family_members fm ON bk.family_member_id = fm.id
      WHERE a.instructor_id = ? AND a.date = ?
      ORDER BY a.start_time
    `;
    
    db.all(query, [instructor.id, today], (err, todaySchedule) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(todaySchedule);
    });
  });
});

// Update booking status (instructor can mark as completed)
router.put('/bookings/:id/status', [
  authenticateToken,
  body('status').isIn(['confirmed', 'completed', 'cancelled']),
  body('notes').optional().trim()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { status, notes } = req.body;
  const userId = req.user.id;

  // First, get instructor ID
  db.get('SELECT id FROM instructors WHERE user_id = ?', [userId], (err, instructor) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!instructor) {
      return res.status(403).json({ error: 'Instructor profile not found' });
    }

    // Check if booking belongs to this instructor
    db.get(
      `SELECT b.id FROM bookings b 
       JOIN availability a ON b.availability_id = a.id 
       WHERE b.id = ? AND a.instructor_id = ?`,
      [id, instructor.id],
      (err, booking) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        
        if (!booking) {
          return res.status(404).json({ error: 'Booking not found' });
        }

        // Update booking
        const updates = ['status = ?', 'updated_at = CURRENT_TIMESTAMP'];
        const params = [status];
        
        if (notes) {
          updates.push('notes = ?');
          params.push(notes);
        }
        
        params.push(id);

        const query = `UPDATE bookings SET ${updates.join(', ')} WHERE id = ?`;
        
        db.run(query, params, function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to update booking' });
          }

          res.json({ message: 'Booking status updated successfully' });
        });
      }
    );
  });
});

// Get instructor profile
router.get('/profile', authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  const query = `
    SELECT 
      i.id,
      i.specialization,
      i.experience_years,
      i.status,
      i.created_at,
      u.first_name,
      u.last_name,
      u.email,
      u.phone
    FROM instructors i
    JOIN users u ON i.user_id = u.id
    WHERE i.user_id = ?
  `;
  
  db.get(query, [userId], (err, profile) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!profile) {
      return res.status(404).json({ error: 'Instructor profile not found' });
    }

    res.json(profile);
  });
});

// Update instructor profile
router.put('/profile', [
  authenticateToken,
  body('specialization').optional().trim(),
  body('experienceYears').optional().isInt({ min: 0 }),
  body('phone').optional().trim()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const userId = req.user.id;
  const { specialization, experienceYears, phone } = req.body;

  // Update instructor profile
  const instructorUpdates = [];
  const instructorParams = [];
  
  if (specialization !== undefined) {
    instructorUpdates.push('specialization = ?');
    instructorParams.push(specialization);
  }
  
  if (experienceYears !== undefined) {
    instructorUpdates.push('experience_years = ?');
    instructorParams.push(experienceYears);
  }
  
  if (instructorUpdates.length > 0) {
    instructorParams.push(userId);
    const instructorQuery = `UPDATE instructors SET ${instructorUpdates.join(', ')} WHERE user_id = ?`;
    
    db.run(instructorQuery, instructorParams, (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to update instructor profile' });
      }
    });
  }

  // Update user phone if provided
  if (phone !== undefined) {
    db.run(
      'UPDATE users SET phone = ? WHERE id = ?',
      [phone, userId],
      (err) => {
        if (err) {
          console.error('Failed to update user phone:', err);
        }
      }
    );
  }

  res.json({ message: 'Profile updated successfully' });
});

// Get instructor statistics
router.get('/stats', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const today = new Date().toISOString().split('T')[0];
  const thisMonth = new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0');
  
  // First, get instructor ID
  db.get('SELECT id FROM instructors WHERE user_id = ?', [userId], (err, instructor) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!instructor) {
      return res.status(403).json({ error: 'Instructor profile not found' });
    }

    // Get today's bookings
    db.get(
      `SELECT COUNT(*) as today_bookings FROM bookings b 
       JOIN availability a ON b.availability_id = a.id 
       WHERE a.instructor_id = ? AND a.date = ?`,
      [instructor.id, today],
      (err, todayBookings) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        // Get this month's bookings
        db.get(
          `SELECT COUNT(*) as month_bookings FROM bookings b 
           JOIN availability a ON b.availability_id = a.id 
           WHERE a.instructor_id = ? AND a.date LIKE ?`,
          [instructor.id, thisMonth + '%'],
          (err, monthBookings) => {
            if (err) {
              return res.status(500).json({ error: 'Database error' });
            }

            // Get completed bookings this month
            db.get(
              `SELECT COUNT(*) as completed_bookings FROM bookings b 
               JOIN availability a ON b.availability_id = a.id 
               WHERE a.instructor_id = ? AND a.date LIKE ? AND b.status = 'completed'`,
              [instructor.id, thisMonth + '%'],
              (err, completedBookings) => {
                if (err) {
                  return res.status(500).json({ error: 'Database error' });
                }

                // Get total earnings this month
                db.get(
                  `SELECT SUM(b.price) as month_earnings FROM bookings b 
                   JOIN availability a ON b.availability_id = a.id 
                   WHERE a.instructor_id = ? AND a.date LIKE ? AND b.payment_status = 'paid'`,
                  [instructor.id, thisMonth + '%'],
                  (err, earnings) => {
                    if (err) {
                      return res.status(500).json({ error: 'Database error' });
                    }

                    res.json({
                      todayBookings: todayBookings.today_bookings,
                      monthBookings: monthBookings.month_bookings,
                      completedBookings: completedBookings.completed_bookings,
                      monthEarnings: earnings.month_earnings || 0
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
});

module.exports = router;

