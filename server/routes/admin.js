const express = require('express');
const { body, validationResult } = require('express-validator');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const multer = require('multer');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const dbPath = path.join(__dirname, '../database/ski_no.db');
const db = new sqlite3.Database(dbPath);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../uploads/instructors/'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'instructor-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// Apply admin middleware to all routes
router.use(authenticateToken, requireAdmin);

// Get all bookings
router.get('/bookings', (req, res) => {
  const query = `
    SELECT 
      b.id, b.user_id, b.instructor_id, b.availability_id, b.boat_type, b.family_member_id,
      b.status, b.notes, b.created_at, b.updated_at,
      a.date, a.start_time, a.end_time,
      CONCAT(i.first_name, ' ', i.last_name) as instructor_name,
      i.photo_url as instructor_photo_url,
      CONCAT(u.first_name, ' ', u.last_name) as user_name,
      u.email as user_email,
      fm.name as family_member_name,
      fm.type as family_member_type,
      bo.name as boat_name
    FROM bookings b
    JOIN availability a ON b.availability_id = a.id
    LEFT JOIN instructors i ON b.instructor_id = i.id
    JOIN users u ON b.user_id = u.id
    LEFT JOIN family_members fm ON b.family_member_id = fm.id
    LEFT JOIN boats bo ON b.boat_type = bo.type
    ORDER BY a.date DESC, a.start_time DESC
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Error fetching bookings:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    res.json(rows);
  });
});

// Create booking
router.post('/bookings', [
  body('userId').isInt({ min: 1 }).withMessage('Valid user ID is required'),
  body('instructorId').isInt({ min: 1 }).withMessage('Valid instructor ID is required'),
  body('availabilityId').isInt({ min: 1 }).withMessage('Valid availability ID is required'),
  body('boatType').isIn(['kid', 'big']).withMessage('Boat type must be kid or big'),
  body('lessonType').notEmpty().withMessage('Lesson type is required'),
  body('price').isFloat({ min: 0 }).withMessage('Valid price is required'),
  body('familyMemberId').optional().isInt({ min: 1 }),
  body('notes').optional().isString()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { userId, instructorId, availabilityId, boatType, lessonType, price, familyMemberId, notes } = req.body;

  // Check if availability slot exists and is available
  db.get('SELECT id, instructor_id, status FROM availability WHERE id = ?', [availabilityId], (err, availability) => {
    if (err) {
      console.error('Error checking availability:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!availability) {
      return res.status(400).json({ error: 'Availability slot not found' });
    }

    if (availability.status !== 'available') {
      return res.status(400).json({ error: 'Availability slot is not available' });
    }

    if (availability.instructor_id !== instructorId) {
      return res.status(400).json({ error: 'Instructor does not match availability slot' });
    }

    // Check if user exists
    db.get('SELECT id FROM users WHERE id = ?', [userId], (err, user) => {
      if (err) {
        console.error('Error checking user:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }

      if (!user) {
        return res.status(400).json({ error: 'User not found' });
      }

      // Create booking
      const query = `
        INSERT INTO bookings (
          user_id, instructor_id, availability_id, boat_type, lesson_type, price, 
          family_member_id, notes, status, payment_status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', 'paid', datetime('now'), datetime('now'))
      `;

      db.run(query, [userId, instructorId, availabilityId, boatType, lessonType, price, familyMemberId, notes], function(err) {
        if (err) {
          console.error('Error creating booking:', err);
          return res.status(500).json({ error: 'Internal server error' });
        }

        // Update availability status to booked
        db.run('UPDATE availability SET status = ? WHERE id = ?', ['booked', availabilityId], (err) => {
          if (err) {
            console.error('Error updating availability status:', err);
          }
        });

        res.status(201).json({ 
          message: 'Booking created successfully',
          id: this.lastID
        });
      });
    });
  });
});

// Update booking
router.put('/bookings/:id', [
  body('status').isIn(['confirmed', 'cancelled', 'completed']).withMessage('Invalid status'),
  body('notes').optional().isString().withMessage('Notes must be a string')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { status, notes } = req.body;

  const query = notes 
    ? 'UPDATE bookings SET status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    : 'UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
  
  const params = notes ? [status, notes, id] : [status, id];

  db.run(query, params, function(err) {
    if (err) {
      console.error('Error updating booking:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    res.json({ message: 'Booking updated successfully' });
  });
});

// Delete booking
router.delete('/bookings/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM bookings WHERE id = ?', [id], function(err) {
    if (err) {
      console.error('Error deleting booking:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    res.json({ message: 'Booking deleted successfully' });
  });
});

// Get pricing
router.get('/pricing', (req, res) => {
  const query = `
    SELECT id, name, type, category, price, description, created_at
    FROM pricing 
    ORDER BY type, category, name
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Error fetching pricing:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    res.json(rows);
  });
});

// Add pricing
router.post('/pricing', [
  body('name').notEmpty().trim(),
  body('type').isIn(['license', 'lesson', 'package']),
  body('category').isIn(['adult', 'kid']),
  body('price').isFloat({ min: 0 }),
  body('description').optional().trim()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, type, category, price, description } = req.body;

  db.run(
    'INSERT INTO pricing (name, type, category, price, description, created_at) VALUES (?, ?, ?, ?, ?, datetime("now"))',
    [name, type, category, price, description],
    function(err) {
      if (err) {
        console.error('Error adding pricing:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }
      res.status(201).json({ 
        message: 'Pricing added successfully',
        id: this.lastID
      });
    }
  );
});

// Update pricing
router.put('/pricing/:id', [
  body('name').optional().notEmpty().trim(),
  body('type').optional().isIn(['license', 'lesson', 'package']),
  body('category').optional().isIn(['adult', 'kid']),
  body('price').optional().isFloat({ min: 0 }),
  body('description').optional().trim()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { name, type, category, price, description } = req.body;

  let updateQuery = 'UPDATE pricing SET ';
  let params = [];
  let updates = [];

  if (name) {
    updates.push('name = ?');
    params.push(name);
  }
  if (type) {
    updates.push('type = ?');
    params.push(type);
  }
  if (category) {
    updates.push('category = ?');
    params.push(category);
  }
  if (price !== undefined) {
    updates.push('price = ?');
    params.push(price);
  }
  if (description !== undefined) {
    updates.push('description = ?');
    params.push(description);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  updateQuery += updates.join(', ') + ' WHERE id = ?';
  params.push(id);

  db.run(updateQuery, params, function(err) {
    if (err) {
      console.error('Error updating pricing:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    res.json({ message: 'Pricing updated successfully' });
  });
});

// Delete pricing
router.delete('/pricing/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM pricing WHERE id = ?', [id], function(err) {
    if (err) {
      console.error('Error deleting pricing:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Pricing not found' });
    }
    
    res.json({ message: 'Pricing deleted successfully' });
  });
});

// Get all availability
router.get('/availability', (req, res) => {
  const query = `
    SELECT a.id, a.date, a.start_time, a.end_time, a.instructor_id,
           i.first_name as instructor_first_name, i.last_name as instructor_last_name,
           i.photo_url as instructor_photo_url,
           (i.first_name || ' ' || i.last_name) as instructor_name,
           1 as is_available
    FROM availability a
    LEFT JOIN instructors i ON a.instructor_id = i.id
    WHERE a.date >= date('now')
    ORDER BY a.date, a.start_time
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Error fetching availability:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    res.json(rows);
  });
});

// Add availability (single slot)
router.post('/availability', [
  body('instructorId').isInt({ min: 1 }),
  body('date').isDate(),
  body('startTime').matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
  body('endTime').matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/)
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.error('Validation errors:', errors.array());
    return res.status(400).json({ errors: errors.array() });
  }

  const { instructorId, date, startTime, endTime } = req.body;
  console.log('Received availability data:', { instructorId, date, startTime, endTime });

  // Check for conflicts with detailed logging
  const conflictQuery = `
    SELECT id, start_time, end_time FROM availability 
    WHERE instructor_id = ? AND date = ? AND 
    ((start_time <= ? AND end_time > ?) OR (start_time < ? AND end_time >= ?) OR (start_time >= ? AND end_time <= ?))
  `;
  
  db.all(conflictQuery, [instructorId, date, startTime, startTime, endTime, endTime, startTime, endTime], (err, conflicts) => {
    if (err) {
      console.error('Error checking conflicts:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (conflicts.length > 0) {
      console.log(`❌ Conflict detected for instructor ${instructorId} on ${date} at ${startTime}-${endTime}`);
      console.log('Conflicting slots:', conflicts);
      return res.status(400).json({ 
        error: 'Time slot conflicts with existing availability',
        conflicts: conflicts
      });
    }

    // Add availability
    db.run(
      'INSERT INTO availability (instructor_id, date, start_time, end_time) VALUES (?, ?, ?, ?)',
      [instructorId, date, startTime, endTime],
      function(err) {
        if (err) {
          console.error('Error adding availability:', err);
          return res.status(500).json({ error: 'Internal server error' });
        }
        res.status(201).json({ 
          message: 'Availability added successfully',
          id: this.lastID
        });
      }
    );
  });
});

// Add bulk availability
router.post('/availability/bulk', [
  body('instructorId').isInt({ min: 1 }),
  body('startDate').isDate(),
  body('endDate').isDate(),
  body('startTime').matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
  body('endTime').matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
  body('daysOfWeek').isArray().custom((value) => {
    return value.every(day => [0, 1, 2, 3, 4, 5, 6].includes(parseInt(day)));
  })
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.error('Bulk availability validation errors:', errors.array());
    console.error('Received data:', req.body);
    return res.status(400).json({ errors: errors.array() });
  }

  const { instructorId, startDate, endDate, startTime, endTime, daysOfWeek } = req.body;
  console.log('Received bulk availability data:', { instructorId, startDate, endDate, startTime, endTime, daysOfWeek });

  // Convert daysOfWeek strings to integers
  const daysOfWeekInts = daysOfWeek.map(day => parseInt(day));

  // Generate dates between startDate and endDate that match the days of week
  const dates = [];
  const currentDate = new Date(startDate);
  const end = new Date(endDate);
  
  while (currentDate <= end) {
    if (daysOfWeekInts.includes(currentDate.getDay())) {
      dates.push(currentDate.toISOString().split('T')[0]);
    }
    currentDate.setDate(currentDate.getDate() + 1);
  }

  // Check for conflicts
  const conflictQuery = `
    SELECT COUNT(*) as count FROM availability 
    WHERE instructor_id = ? AND date IN (${dates.map(() => '?').join(',')}) AND 
    ((start_time <= ? AND end_time > ?) OR (start_time < ? AND end_time >= ?) OR (start_time >= ? AND end_time <= ?))
  `;
  
  const conflictParams = [instructorId, ...dates, startTime, startTime, endTime, endTime, startTime, endTime];
  
  db.get(conflictQuery, conflictParams, (err, row) => {
    if (err) {
      console.error('Error checking conflicts:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (row.count > 0) {
      return res.status(400).json({ error: 'Some time slots conflict with existing availability' });
    }

    // Add all availability slots
    const insertQuery = 'INSERT INTO availability (instructor_id, date, start_time, end_time) VALUES (?, ?, ?, ?)';
    let addedCount = 0;
    let errorOccurred = false;

    dates.forEach((date, index) => {
      db.run(insertQuery, [instructorId, date, startTime, endTime], function(err) {
        if (err && !errorOccurred) {
          console.error('Error adding availability:', err);
          errorOccurred = true;
          return res.status(500).json({ error: 'Internal server error' });
        }
        
        addedCount++;
        if (addedCount === dates.length) {
          res.status(201).json({ 
            message: `Added ${addedCount} availability slots successfully`
          });
        }
      });
    });
  });
});

// Update availability
router.put('/availability/:id', [
  body('instructorId').isInt({ min: 1 }),
  body('date').isDate(),
  body('startTime').matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
  body('endTime').matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/)
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { instructorId, date, startTime, endTime } = req.body;

  // Check for time conflicts (excluding current availability)
  const conflictQuery = `
    SELECT COUNT(*) as count FROM availability 
    WHERE instructor_id = ? AND date = ? AND id != ?
    AND (
      (start_time <= ? AND end_time > ?) OR
      (start_time < ? AND end_time >= ?) OR
      (start_time >= ? AND end_time <= ?)
    )
  `;

  db.get(conflictQuery, [instructorId, date, id, startTime, startTime, endTime, endTime, startTime, endTime], (err, row) => {
    if (err) {
      console.error('Error checking availability conflicts:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (row.count > 0) {
      return res.status(400).json({ error: 'Time slot conflicts with existing availability' });
    }

    // Update availability
    db.run(
      'UPDATE availability SET instructor_id = ?, date = ?, start_time = ?, end_time = ? WHERE id = ?',
      [instructorId, date, startTime, endTime, id],
      function(err) {
        if (err) {
          console.error('Error updating availability:', err);
          return res.status(500).json({ error: 'Internal server error' });
        }
        res.json({ 
          message: 'Availability updated successfully',
          id: id
        });
      }
    );
  });
});

// Delete availability
router.delete('/availability/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM availability WHERE id = ?', [id], function(err) {
    if (err) {
      console.error('Error deleting availability:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Availability not found' });
    }
    
    console.log(`✅ Deleted availability with ID: ${id}`);
    res.json({ message: 'Availability deleted successfully' });
  });
});

// Debug endpoint to check availability for a specific instructor and date
router.get('/availability/debug/:instructorId/:date', (req, res) => {
  const { instructorId, date } = req.params;
  
  const query = `
    SELECT id, instructor_id, date, start_time, end_time, created_at
    FROM availability 
    WHERE instructor_id = ? AND date = ?
    ORDER BY start_time
  `;
  
  db.all(query, [instructorId, date], (err, rows) => {
    if (err) {
      console.error('Error fetching debug availability:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    console.log(`🔍 Debug: Found ${rows.length} availability slots for instructor ${instructorId} on ${date}:`, rows);
    res.json({ 
      instructorId, 
      date, 
      slots: rows,
      count: rows.length 
    });
  });
});

// Get all instructors
router.get('/instructors', (req, res) => {
  const query = `
    SELECT i.id, i.first_name, i.last_name, i.specialization, i.photo_url, i.created_at,
           COUNT(a.id) as availability_count
    FROM instructors i
    LEFT JOIN availability a ON i.id = a.instructor_id
    GROUP BY i.id
    ORDER BY i.first_name, i.last_name
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Error fetching instructors:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    res.json(rows);
  });
});

// Add instructor
router.post('/instructors', upload.single('photo'), [
  body('firstName').notEmpty().trim(),
  body('lastName').notEmpty().trim(),
  body('specialization').optional().trim()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { firstName, lastName, specialization } = req.body;
  const photoUrl = req.file ? `/uploads/instructors/${req.file.filename}` : null;

  db.run(
    'INSERT INTO instructors (first_name, last_name, specialization, photo_url, created_at) VALUES (?, ?, ?, ?, datetime("now"))',
    [firstName, lastName, specialization, photoUrl],
    function(err) {
      if (err) {
        console.error('Error adding instructor:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }
      res.status(201).json({ 
        message: 'Instructor added successfully',
        id: this.lastID
      });
    }
  );
});

// Update instructor
router.put('/instructors/:id', upload.single('photo'), [
  body('firstName').optional().notEmpty().trim(),
  body('lastName').optional().notEmpty().trim(),
  body('specialization').optional().trim()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { firstName, lastName, specialization } = req.body;
  const photoUrl = req.file ? `/uploads/instructors/${req.file.filename}` : null;

  let updateQuery = 'UPDATE instructors SET ';
  let params = [];
  let updates = [];

  if (firstName) {
    updates.push('first_name = ?');
    params.push(firstName);
  }
  if (lastName) {
    updates.push('last_name = ?');
    params.push(lastName);
  }
  if (specialization !== undefined) {
    updates.push('specialization = ?');
    params.push(specialization);
  }
  if (photoUrl) {
    updates.push('photo_url = ?');
    params.push(photoUrl);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  updateQuery += updates.join(', ') + ' WHERE id = ?';
  params.push(id);

  db.run(updateQuery, params, function(err) {
    if (err) {
      console.error('Error updating instructor:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    res.json({ message: 'Instructor updated successfully' });
  });
});

// Delete instructor
router.delete('/instructors/:id', (req, res) => {
  const { id } = req.params;

  // Check if instructor has any bookings
  db.get('SELECT COUNT(*) as count FROM availability WHERE instructor_id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error checking instructor usage:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (row.count > 0) {
      return res.status(400).json({ error: 'Cannot delete instructor with existing availability' });
    }

    db.run('DELETE FROM instructors WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Error deleting instructor:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }
      res.json({ message: 'Instructor deleted successfully' });
    });
  });
});

// Get all boats
router.get('/boats', (req, res) => {
  const query = `
    SELECT b.id, b.name, b.type, b.capacity, b.created_at
    FROM boats b
    ORDER BY b.name
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Error fetching boats:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    res.json(rows);
  });
});

// Add boat
router.post('/boats', [
  body('name').notEmpty().trim(),
  body('type').isIn(['kid', 'big']),
  body('capacity').isInt({ min: 1 })
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, type, capacity } = req.body;

  db.run(
    'INSERT INTO boats (name, type, capacity, created_at) VALUES (?, ?, ?, datetime("now"))',
    [name, type, capacity],
    function(err) {
      if (err) {
        console.error('Error adding boat:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }
      res.status(201).json({ 
        message: 'Boat added successfully',
        id: this.lastID
      });
    }
  );
});

// Update boat
router.put('/boats/:id', [
  body('name').optional().notEmpty().trim(),
  body('type').optional().isIn(['kid', 'big']),
  body('capacity').optional().isInt({ min: 1 })
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { name, type, capacity } = req.body;

  let updateQuery = 'UPDATE boats SET ';
  let params = [];
  let updates = [];

  if (name) {
    updates.push('name = ?');
    params.push(name);
  }
  if (type) {
    updates.push('type = ?');
    params.push(type);
  }
  if (capacity) {
    updates.push('capacity = ?');
    params.push(capacity);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  updateQuery += updates.join(', ') + ' WHERE id = ?';
  params.push(id);

  db.run(updateQuery, params, function(err) {
    if (err) {
      console.error('Error updating boat:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    res.json({ message: 'Boat updated successfully' });
  });
});

// Delete boat
router.delete('/boats/:id', (req, res) => {
  const { id } = req.params;

  // Check if boat has any bookings
  db.get('SELECT COUNT(*) as count FROM bookings WHERE boat_type = (SELECT type FROM boats WHERE id = ?)', [id], (err, row) => {
    if (err) {
      console.error('Error checking boat usage:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (row.count > 0) {
      return res.status(400).json({ error: 'Cannot delete boat with existing availability' });
    }

    db.run('DELETE FROM boats WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Error deleting boat:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }
      res.json({ message: 'Boat deleted successfully' });
    });
  });
});

// Get all users
router.get('/users', (req, res) => {
  const query = `
    SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.role, u.created_at,
           COUNT(fm.id) as family_members_count
    FROM users u
    LEFT JOIN family_members fm ON u.id = fm.user_id
    GROUP BY u.id
    ORDER BY u.created_at DESC
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Error fetching users:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    res.json(rows);
  });
});

// Create new user
router.post('/users', [
  body('firstName').trim().isLength({ min: 1 }).withMessage('First name is required'),
  body('lastName').trim().isLength({ min: 1 }).withMessage('Last name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('phone').trim().isLength({ min: 1 }).withMessage('Phone number is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['user', 'admin', 'instructor']).withMessage('Invalid role'),
  body('familyMembers').isArray().optional()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { firstName, lastName, email, phone, password, role, familyMembers = [] } = req.body;

  // Check if email already exists
  db.get('SELECT id FROM users WHERE email = ?', [email], (err, existingUser) => {
    if (err) {
      console.error('Error checking existing user:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Hash password
    const bcrypt = require('bcryptjs');
    const hashedPassword = bcrypt.hashSync(password, 10);

    // Insert new user
    db.run(
      'INSERT INTO users (first_name, last_name, email, phone, password, role) VALUES (?, ?, ?, ?, ?, ?)',
      [firstName, lastName, email, phone, hashedPassword, role],
      function(err) {
        if (err) {
          console.error('Error creating user:', err);
          return res.status(500).json({ error: 'Internal server error' });
        }

        const userId = this.lastID;

        // Insert family members if provided
        if (familyMembers.length > 0) {
          const familyMemberPromises = familyMembers.map(member => {
            return new Promise((resolve, reject) => {
              const birthDate = member.birthDate ? new Date(member.birthDate) : null;
              const age = birthDate ? Math.floor((new Date() - birthDate) / (365.25 * 24 * 60 * 60 * 1000)) : null;
              
              db.run(
                'INSERT INTO family_members (user_id, name, type, birth_date, age) VALUES (?, ?, ?, ?, ?)',
                [userId, member.name, member.type, member.birthDate, age],
                (err) => {
                  if (err) reject(err);
                  else resolve();
                }
              );
            });
          });

          Promise.all(familyMemberPromises)
            .then(() => {
              res.status(201).json({ 
                message: 'User created successfully',
                userId: userId
              });
            })
            .catch(err => {
              console.error('Error creating family members:', err);
              res.status(500).json({ error: 'User created but failed to add family members' });
            });
        } else {
          res.status(201).json({ 
            message: 'User created successfully',
            userId: userId
          });
        }
      }
    );
  });
});

// Update user
router.put('/users/:id', [
  body('firstName').trim().isLength({ min: 1 }).withMessage('First name is required'),
  body('lastName').trim().isLength({ min: 1 }).withMessage('Last name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('phone').trim().isLength({ min: 1 }).withMessage('Phone number is required'),
  body('role').isIn(['user', 'admin', 'instructor']).withMessage('Invalid role')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { firstName, lastName, email, phone, role } = req.body;

  // Check if email already exists for another user
  db.get('SELECT id FROM users WHERE email = ? AND id != ?', [email, id], (err, existingUser) => {
    if (err) {
      console.error('Error checking existing user:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    db.run(
      'UPDATE users SET first_name = ?, last_name = ?, email = ?, phone = ?, role = ? WHERE id = ?',
      [firstName, lastName, email, phone, role, id],
      function(err) {
        if (err) {
          console.error('Error updating user:', err);
          return res.status(500).json({ error: 'Internal server error' });
        }
        res.json({ message: 'User updated successfully' });
      }
    );
  });
});

// Delete user
router.delete('/users/:id', (req, res) => {
  const { id } = req.params;

  // Check if user has any bookings
  db.get('SELECT COUNT(*) as count FROM bookings WHERE user_id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error checking user bookings:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (row.count > 0) {
      return res.status(400).json({ error: 'Cannot delete user with existing bookings' });
    }

    db.run('DELETE FROM users WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Error deleting user:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }
      res.json({ message: 'User deleted successfully' });
    });
  });
});

// Get user family members
router.get('/users/:id/family-members', (req, res) => {
  const { id } = req.params;
  
  const query = `
    SELECT id, name, type, birth_date, age, created_at
    FROM family_members
    WHERE user_id = ?
    ORDER BY created_at DESC
  `;
  
  db.all(query, [id], (err, rows) => {
    if (err) {
      console.error('Error fetching family members:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    res.json(rows);
  });
});

// Get dashboard stats
router.get('/dashboard', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  
  const queries = {
    todayBookings: 'SELECT COUNT(*) as count FROM bookings b JOIN availability a ON b.availability_id = a.id WHERE a.date = ? AND b.status != "cancelled"',
    totalUsers: 'SELECT COUNT(*) as count FROM users WHERE role = "user"',
    pendingBookings: 'SELECT COUNT(*) as count FROM bookings WHERE status = "pending"',
    monthlyRevenue: 'SELECT COALESCE(SUM(p.price), 0) as total FROM user_packages up JOIN packages p ON up.package_id = p.id WHERE strftime("%Y-%m", up.created_at) = strftime("%Y-%m", "now")'
  };

  const results = {};
  let completedQueries = 0;
  const totalQueries = Object.keys(queries).length;

  Object.keys(queries).forEach(key => {
    const params = key === 'todayBookings' ? [today] : [];
    db.get(queries[key], params, (err, row) => {
      if (err) {
        console.error(`Error fetching ${key}:`, err);
        results[key] = 0;
      } else {
        results[key] = row.count || row.total || 0;
      }
      
      completedQueries++;
      if (completedQueries === totalQueries) {
        res.json(results);
      }
    });
  });
});

module.exports = router;

