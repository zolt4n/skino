const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const nodemailer = require('nodemailer');

const router = express.Router();
const dbPath = path.join(__dirname, '../database/ski_no.db');
const db = new sqlite3.Database(dbPath);

// Validation middleware
const validateRegistration = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('firstName').notEmpty().trim(),
  body('lastName').notEmpty().trim()
];

const validateLogin = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
];

// Register new user
router.post('/register', validateRegistration, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, firstName, lastName, phone, familyMembers = [] } = req.body;

    // Check if user already exists
    db.get('SELECT id FROM users WHERE email = ?', [email], async (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (user) {
        return res.status(400).json({ error: 'User already exists' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Insert new user
      db.run(
        'INSERT INTO users (email, password, first_name, last_name, phone) VALUES (?, ?, ?, ?, ?)',
        [email, hashedPassword, firstName, lastName, phone || null],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to create user' });
          }

          const userId = this.lastID;

          // Insert family members if any
          if (familyMembers.length > 0) {
            const insertFamilyMember = (index) => {
              if (index >= familyMembers.length) {
                // All family members inserted, send email and respond
                sendWelcomeEmail(email, firstName, lastName, password);
                res.status(201).json({
                  message: 'User registered successfully',
                  user: {
                    id: userId,
                    email,
                    firstName,
                    lastName,
                    phone,
                    role: 'user'
                  }
                });
                return;
              }

              const member = familyMembers[index];
              const birthDate = member.birthDate ? new Date(member.birthDate) : null;
              const age = birthDate ? Math.floor((new Date() - birthDate) / (365.25 * 24 * 60 * 60 * 1000)) : null;

              db.run(
                'INSERT INTO family_members (user_id, name, type, birth_date, age) VALUES (?, ?, ?, ?, ?)',
                [userId, member.name, member.type, member.birthDate, age],
                (err) => {
                  if (err) {
                    console.error('Error creating family member:', err);
                  }
                  insertFamilyMember(index + 1);
                }
              );
            };

            insertFamilyMember(0);
          } else {
            // No family members, send email and respond immediately
            sendWelcomeEmail(email, firstName, lastName, password);
            res.status(201).json({
              message: 'User registered successfully',
              user: {
                id: userId,
                email,
                firstName,
                lastName,
                phone,
                role: 'user'
              }
            });
          }
        }
      );
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Login user
router.post('/login', validateLogin, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Find user
    db.get(
      'SELECT id, email, password, first_name, last_name, role FROM users WHERE email = ?',
      [email],
      async (err, user) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        if (!user) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Check password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate JWT token
        const token = jwt.sign(
          { 
            userId: user.id, 
            email: user.email, 
            role: user.role 
          },
          process.env.JWT_SECRET || 'your-secret-key',
          { expiresIn: '24h' }
        );

        res.json({
          message: 'Login successful',
          token,
          user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            role: user.role
          }
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Verify token
router.get('/verify', (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    db.get(
      'SELECT id, email, first_name, last_name, role FROM users WHERE id = ?',
      [decoded.userId],
      (err, user) => {
        if (err || !user) {
          return res.status(401).json({ error: 'Invalid token' });
        }

        res.json({
          valid: true,
          user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            role: user.role
          }
        });
      }
    );
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Change password
router.post('/change-password', [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 6 })
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const { currentPassword, newPassword } = req.body;

    db.get(
      'SELECT password FROM users WHERE id = ?',
      [decoded.userId],
      async (err, user) => {
        if (err || !user) {
          return res.status(404).json({ error: 'User not found' });
        }

        // Verify current password
        const isValidPassword = await bcrypt.compare(currentPassword, user.password);
        if (!isValidPassword) {
          return res.status(400).json({ error: 'Current password is incorrect' });
        }

        // Hash new password
        const hashedNewPassword = await bcrypt.hash(newPassword, 10);

        // Update password
        db.run(
          'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
          [hashedNewPassword, decoded.userId],
          (err) => {
            if (err) {
              return res.status(500).json({ error: 'Failed to update password' });
            }

            res.json({ message: 'Password updated successfully' });
          }
        );
      }
    );
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Function to send welcome email
const sendWelcomeEmail = async (email, firstName, lastName, password) => {
  try {
    // Create transporter (for development, using Gmail SMTP)
    const transporter = nodemailer.createTransporter({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASS || 'your-app-password'
      }
    });

    // Email content
    const mailOptions = {
      from: process.env.EMAIL_USER || 'your-email@gmail.com',
      to: email,
      subject: '🎿 Bienvenue au Club de Ski Nautique !',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8fafc; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px;">🎿 Ski No Club</h1>
            <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">Votre compte a été créé avec succès !</p>
          </div>
          
          <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
            <h2 style="color: #2d3748; margin-bottom: 20px;">Bonjour ${firstName} ${lastName} !</h2>
            
            <p style="color: #4a5568; line-height: 1.6; margin-bottom: 20px;">
              Nous sommes ravis de vous accueillir dans notre club de ski nautique ! Votre compte a été créé avec succès.
            </p>
            
            <div style="background: #edf2f7; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #2d3748; margin-top: 0;">🔐 Vos identifiants de connexion :</h3>
              <p style="color: #4a5568; margin: 10px 0;"><strong>Email :</strong> ${email}</p>
              <p style="color: #4a5568; margin: 10px 0;"><strong>Mot de passe :</strong> ${password}</p>
            </div>
            
            <div style="background: #e6fffa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #2d3748; margin-top: 0;">⚠️ Important :</h3>
              <p style="color: #4a5568; margin: 10px 0;">
                Pour des raisons de sécurité, nous vous recommandons de changer votre mot de passe après votre première connexion.
              </p>
            </div>
            
            <div style="background: #fef5e7; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #2d3748; margin-top: 0;">🚀 Prochaines étapes :</h3>
              <ul style="color: #4a5568; line-height: 1.6;">
                <li>Connectez-vous à votre compte</li>
                <li>Explorez nos cours disponibles</li>
                <li>Réservez votre première leçon</li>
                <li>Découvrez nos forfaits avantageux</li>
              </ul>
            </div>
            
            <div style="text-align: center; margin-top: 30px;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" 
                 style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; display: inline-block;">
                Se connecter maintenant
              </a>
            </div>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
              <p style="color: #718096; font-size: 14px; text-align: center;">
                Si vous avez des questions, n'hésitez pas à nous contacter.<br>
                📞 Téléphone : +33 1 23 45 67 89<br>
                📧 Email : contact@skino-club.com
              </p>
            </div>
          </div>
        </div>
      `
    };

    // Send email
    await transporter.sendMail(mailOptions);
    console.log(`✅ Welcome email sent to ${email}`);
  } catch (error) {
    console.error('❌ Error sending welcome email:', error);
    // Don't fail the registration if email fails
  }
};

module.exports = router;

