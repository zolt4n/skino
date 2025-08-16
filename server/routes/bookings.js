const express = require('express');
const { body, validationResult } = require('express-validator');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { authenticateToken, requireAdminOrOwner } = require('../middleware/auth');

const router = express.Router();
const dbPath = path.join(__dirname, '../database/ski_no.db');
const db = new sqlite3.Database(dbPath);

// Public endpoint - no authentication required
router.get('/public/pricing', (req, res) => {
  const query = `
    SELECT lesson_type, age_group, price, duration_minutes 
    FROM pricing 
    WHERE lesson_type = 'ski_lesson'
    ORDER BY age_group
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Error fetching public pricing:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    // Also get package information
    const packageQuery = `
      SELECT name, lesson_count, discount_percentage, price 
      FROM packages 
      WHERE name = 'Pack 10 leçons'
    `;
    
    db.get(packageQuery, [], (packageErr, packageRow) => {
      if (packageErr) {
        console.error('Error fetching package info:', packageErr);
        return res.status(500).json({ error: 'Internal server error' });
      }
      
      res.json({
        lessons: rows,
        package: packageRow
      });
    });
  });
});

// Public endpoint - get contact information
router.get('/public/contact', (req, res) => {
  res.json({
    address: '123 Avenue du Lac, 75000 Paris, France',
    phone: '+33 1 23 45 67 89',
    hours: 'Lundi - Dimanche : 9h00 - 19h00',
    email: 'contact@skino.com'
  });
});

router.get('/availability', authenticateToken, (req, res) => {
  const { date } = req.query;
  
  let query = `
    SELECT a.id, a.date, a.start_time, a.end_time, a.instructor_id,
           i.first_name as instructor_first_name, i.last_name as instructor_last_name
    FROM availability a
    LEFT JOIN instructors i ON a.instructor_id = i.id
    WHERE a.date >= date('now')
  `;
  
  const params = [];
  
  if (date) {
    query += ' AND a.date = ?';
    params.push(date);
  }
  
  query += ' ORDER BY a.date, a.start_time';
  
  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Error fetching availability:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    // Check which slots are booked
    const availabilityWithBookings = rows.map(slot => {
      return new Promise((resolve) => {
        const bookingQuery = `
          SELECT COUNT(*) as booking_count
          FROM bookings
          WHERE availability_id = ? AND status != 'cancelled'
        `;
        
        db.get(bookingQuery, [slot.id], (bookingErr, bookingRow) => {
          if (bookingErr) {
            console.error('Error checking bookings:', bookingErr);
            resolve({ ...slot, is_available: true });
          } else {
            resolve({
              ...slot,
              is_available: bookingRow.booking_count === 0
            });
          }
        });
      });
    });
    
    Promise.all(availabilityWithBookings).then(results => {
      res.json(results);
    });
  });
});

router.get('/my-bookings', authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  const query = `
    SELECT b.id, b.status, b.notes, b.created_at,
           a.date, a.start_time, a.end_time, a.boat_type,
           i.first_name as instructor_first_name, i.last_name as instructor_last_name,
           fm.name as family_member_name, fm.age as family_member_age
    FROM bookings b
    JOIN availability a ON b.availability_id = a.id
    LEFT JOIN instructors i ON a.instructor_id = i.id
    LEFT JOIN family_members fm ON b.family_member_id = fm.id
    WHERE b.user_id = ?
    ORDER BY a.date DESC, a.start_time DESC
  `;
  
  db.all(query, [userId], (err, rows) => {
    if (err) {
      console.error('Error fetching user bookings:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    res.json(rows);
  });
});

router.post('/', [
  authenticateToken,
  body('availabilityId').isInt(),
  body('familyMemberId').optional().isInt(),
  body('boatType').isIn(['kid', 'big']),
  body('notes').optional().trim()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  const { availabilityId, familyMemberId, boatType, notes } = req.body;
  const userId = req.user.id;
  
  // Check if user has available credits
  const checkCreditsQuery = `
    SELECT 
      (SELECT COALESCE(SUM(lessons_remaining), 0) FROM user_packages WHERE user_id = ? AND lessons_remaining > 0) as available_credits
  `;
  
  db.get(checkCreditsQuery, [userId], (creditsErr, creditsRow) => {
    if (creditsErr) {
      console.error('Error checking credits:', creditsErr);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (creditsRow.available_credits <= 0) {
      return res.status(400).json({ error: 'No lesson credits available. Please purchase a package first.' });
    }
    
    // Check if slot is still available
    const checkAvailabilityQuery = `
      SELECT COUNT(*) as booking_count
      FROM bookings
      WHERE availability_id = ? AND status != 'cancelled'
    `;
    
    db.get(checkAvailabilityQuery, [availabilityId], (availErr, availRow) => {
      if (availErr) {
        console.error('Error checking availability:', availErr);
        return res.status(500).json({ error: 'Internal server error' });
      }
      
      if (availRow.booking_count > 0) {
        return res.status(400).json({ error: 'This time slot is no longer available' });
      }
      
      // Create booking
      const createBookingQuery = `
        INSERT INTO bookings (user_id, availability_id, family_member_id, boat_type, status, notes, created_at)
        VALUES (?, ?, ?, ?, 'pending', ?, datetime('now'))
      `;
      
      db.run(createBookingQuery, [userId, availabilityId, familyMemberId, boatType, notes], function(bookingErr) {
        if (bookingErr) {
          console.error('Error creating booking:', bookingErr);
          return res.status(500).json({ error: 'Internal server error' });
        }
        
        const bookingId = this.lastID;
        
        // Deduct one credit from the oldest package with remaining lessons
        const deductCreditQuery = `
          UPDATE user_packages 
          SET lessons_remaining = lessons_remaining - 1
          WHERE user_id = ? AND lessons_remaining > 0
          ORDER BY created_at ASC
          LIMIT 1
        `;
        
        db.run(deductCreditQuery, [userId], function(deductErr) {
          if (deductErr) {
            console.error('Error deducting credit:', deductErr);
            // Booking was created but credit deduction failed - this should be handled
          }
          
          res.status(201).json({
            message: 'Booking created successfully',
            bookingId: bookingId
          });
        });
      });
    });
  });
});

router.put('/:bookingId/cancel', authenticateToken, (req, res) => {
  const { bookingId } = req.params;
  const userId = req.user.id;
  
  // Check if booking belongs to user
  const checkQuery = `
    SELECT id, status FROM bookings 
    WHERE id = ? AND user_id = ?
  `;
  
  db.get(checkQuery, [bookingId, userId], (err, row) => {
    if (err) {
      console.error('Error checking booking:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    if (row.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }
    
    // Cancel booking
    const cancelQuery = `
      UPDATE bookings 
      SET status = 'cancelled' 
      WHERE id = ?
    `;
    
    db.run(cancelQuery, [bookingId], function(cancelErr) {
      if (cancelErr) {
        console.error('Error cancelling booking:', cancelErr);
        return res.status(500).json({ error: 'Internal server error' });
      }
      
      // Refund one credit to the user's package
      const refundQuery = `
        UPDATE user_packages 
        SET lessons_remaining = lessons_remaining + 1
        WHERE user_id = ? AND lessons_remaining < lesson_count
        ORDER BY created_at DESC
        LIMIT 1
      `;
      
      db.run(refundQuery, [userId], function(refundErr) {
        if (refundErr) {
          console.error('Error refunding credit:', refundErr);
          // Booking was cancelled but credit refund failed - this should be handled
        }
        
        res.json({ message: 'Booking cancelled successfully' });
      });
    });
  });
});

router.get('/pricing', (req, res) => {
  const query = `
    SELECT lesson_type, age_group, price, duration_minutes 
    FROM pricing 
    WHERE lesson_type = 'ski_lesson'
    ORDER BY age_group
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Error fetching pricing:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    res.json(rows);
  });
});

router.get('/packages', (req, res) => {
  const query = `
    SELECT id, name, lesson_count, discount_percentage, price 
    FROM packages 
    ORDER BY lesson_count
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Error fetching packages:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    res.json(rows);
  });
});

module.exports = router;

