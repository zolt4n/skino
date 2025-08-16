const express = require('express');
const { body, validationResult } = require('express-validator');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const dbPath = path.join(__dirname, '../database/ski_no.db');
const db = new sqlite3.Database(dbPath);

// Get user's family members
router.get('/', authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  const query = `
    SELECT id, name, type, birth_date, age, created_at
    FROM family_members
    WHERE user_id = ?
    ORDER BY type, name
  `;
  
  db.all(query, [userId], (err, familyMembers) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(familyMembers);
  });
});

// Add a new family member
router.post('/', [
  authenticateToken,
  body('name').notEmpty().trim(),
  body('type').isIn(['child', 'partner']),
  body('birthDate').optional().isISO8601()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, type, birthDate } = req.body;
  const userId = req.user.id;

  // Calculate age if birth date is provided
  let age = null;
  if (birthDate) {
    const today = new Date();
    const birth = new Date(birthDate);
    age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
  }

  db.run(
    'INSERT INTO family_members (user_id, name, type, birth_date, age) VALUES (?, ?, ?, ?, ?)',
    [userId, name, type, birthDate || null, age],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to add family member' });
      }

      res.status(201).json({
        message: 'Family member added successfully',
        familyMember: {
          id: this.lastID,
          name,
          type,
          birthDate: birthDate || null,
          age
        }
      });
    }
  );
});

// Update family member
router.put('/:id', [
  authenticateToken,
  body('name').optional().notEmpty().trim(),
  body('birthDate').optional().isISO8601()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { name, birthDate } = req.body;
  const userId = req.user.id;

  // Check if family member exists and belongs to user
  db.get(
    'SELECT * FROM family_members WHERE id = ? AND user_id = ?',
    [id, userId],
    (err, familyMember) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (!familyMember) {
        return res.status(404).json({ error: 'Family member not found' });
      }

      // Calculate age if birth date is provided
      let age = familyMember.age;
      if (birthDate) {
        const today = new Date();
        const birth = new Date(birthDate);
        age = today.getFullYear() - birth.getFullYear();
        const monthDiff = today.getMonth() - birth.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
          age--;
        }
      }

      // Build update query dynamically
      const updates = [];
      const params = [];
      
      if (name) {
        updates.push('name = ?');
        params.push(name);
      }
      
      if (birthDate !== undefined) {
        updates.push('birth_date = ?');
        params.push(birthDate);
      }
      
      if (age !== undefined) {
        updates.push('age = ?');
        params.push(age);
      }
      
      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }
      
      params.push(id, userId);
      
      const query = `UPDATE family_members SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`;
      
      db.run(query, params, function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to update family member' });
        }

        if (this.changes === 0) {
          return res.status(404).json({ error: 'Family member not found' });
        }

        res.json({
          message: 'Family member updated successfully',
          familyMember: {
            id: parseInt(id),
            name: name || familyMember.name,
            type: familyMember.type,
            birthDate: birthDate || familyMember.birth_date,
            age
          }
        });
      });
    }
  );
});

// Delete family member
router.delete('/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  // Check if family member has any bookings
  db.get(
    'SELECT COUNT(*) as booking_count FROM bookings WHERE family_member_id = ?',
    [id],
    (err, result) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (result.booking_count > 0) {
        return res.status(400).json({ 
          error: 'Cannot delete family member with existing bookings' 
        });
      }

      // Delete family member
      db.run(
        'DELETE FROM family_members WHERE id = ? AND user_id = ?',
        [id, userId],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to delete family member' });
          }

          if (this.changes === 0) {
            return res.status(404).json({ error: 'Family member not found' });
          }

          res.json({ message: 'Family member deleted successfully' });
        }
      );
    }
  );
});

// Get family member by ID
router.get('/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  db.get(
    'SELECT id, name, type, birth_date, age, created_at FROM family_members WHERE id = ? AND user_id = ?',
    [id, userId],
    (err, familyMember) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (!familyMember) {
        return res.status(404).json({ error: 'Family member not found' });
      }

      res.json(familyMember);
    }
  );
});

// Get family member's bookings
router.get('/:id/bookings', authenticateToken, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  // Verify family member belongs to user
  db.get(
    'SELECT id FROM family_members WHERE id = ? AND user_id = ?',
    [id, userId],
    (err, familyMember) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (!familyMember) {
        return res.status(404).json({ error: 'Family member not found' });
      }

      // Get bookings for this family member
      const query = `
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
          u.first_name as instructor_first_name,
          u.last_name as instructor_last_name
        FROM bookings b
        JOIN availability a ON b.availability_id = a.id
        JOIN boats boat ON a.boat_id = boat.id
        JOIN instructors i ON a.instructor_id = i.id
        JOIN users u ON i.user_id = u.id
        WHERE b.family_member_id = ? AND b.user_id = ?
        ORDER BY a.date DESC, a.start_time DESC
      `;
      
      db.all(query, [id, userId], (err, bookings) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        res.json(bookings);
      });
    }
  );
});

module.exports = router;

