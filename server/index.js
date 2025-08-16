const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const bookingRoutes = require('./routes/bookings');
const adminRoutes = require('./routes/admin');
const instructorRoutes = require('./routes/instructors');
const familyRoutes = require('./routes/family');

const app = express();
const PORT = process.env.PORT || 5000;

// Database initialization
const initializeDatabase = () => {
  return new Promise((resolve, reject) => {
    const dbPath = path.join(__dirname, 'database', 'ski_no.db');
    const db = new sqlite3.Database(dbPath);
    
    console.log('🗄️ Initializing database...');
    
    db.serialize(() => {
      // Create tables if they don't exist
      db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        role TEXT DEFAULT 'user' CHECK(role IN ('user', 'admin', 'instructor')),
        phone TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS family_members (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('child', 'partner')),
        birth_date DATE,
        age INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS boats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('kid', 'big')),
        capacity INTEGER NOT NULL,
        status TEXT DEFAULT 'active' CHECK(status IN ('active', 'maintenance', 'inactive')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS instructors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        specialization TEXT,
        photo_url TEXT,
        status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS pricing (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('license', 'lesson', 'package')),
        category TEXT NOT NULL CHECK (category IN ('adult', 'kid')),
        price DECIMAL(10,2) NOT NULL,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS availability (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        instructor_id INTEGER NOT NULL,
        date DATE NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        status TEXT DEFAULT 'available' CHECK(status IN ('available', 'booked', 'cancelled')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (instructor_id) REFERENCES instructors (id) ON DELETE CASCADE
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        instructor_id INTEGER NOT NULL,
        family_member_id INTEGER,
        availability_id INTEGER NOT NULL,
        boat_type TEXT NOT NULL CHECK(boat_type IN ('kid', 'big')),
        lesson_type TEXT NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'completed', 'cancelled')),
        payment_status TEXT DEFAULT 'pending' CHECK(payment_status IN ('pending', 'paid', 'refunded')),
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (instructor_id) REFERENCES instructors (id) ON DELETE CASCADE,
        FOREIGN KEY (family_member_id) REFERENCES family_members (id) ON DELETE SET NULL,
        FOREIGN KEY (availability_id) REFERENCES availability (id) ON DELETE CASCADE
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS packages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        lesson_count INTEGER NOT NULL,
        discount_percentage DECIMAL(5,2) DEFAULT 0,
        price DECIMAL(10,2) NOT NULL,
        active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS user_packages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        package_id INTEGER NOT NULL,
        lessons_remaining INTEGER NOT NULL,
        purchased_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at DATE,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (package_id) REFERENCES packages (id) ON DELETE CASCADE
      )`);

      // Check if data already exists before inserting initial data
      db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
        if (err) {
          console.error('Error checking existing data:', err);
          db.close();
          reject(err);
          return;
        }

        // Migration: Remove boat_type column from availability table if it exists
        db.all("PRAGMA table_info(availability)", (err, columns) => {
          if (err) {
            console.error('Error checking availability table schema:', err);
            // Continue with initialization even if migration check fails
            checkPricingMigration();
          } else if (columns && columns.length > 0) {
            const hasBoatType = columns.some(col => col.name === 'boat_type');
            if (hasBoatType) {
              console.log('🔄 Migrating availability table: removing boat_type column...');
              // SQLite doesn't support DROP COLUMN directly, so we need to recreate the table
              db.serialize(() => {
                // Create new table with correct schema
                db.run(`CREATE TABLE availability_new (
                  id INTEGER PRIMARY KEY AUTOINCREMENT,
                  instructor_id INTEGER NOT NULL,
                  date DATE NOT NULL,
                  start_time TIME NOT NULL,
                  end_time TIME NOT NULL,
                  status TEXT DEFAULT 'available' CHECK(status IN ('available', 'booked', 'cancelled')),
                  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                  FOREIGN KEY (instructor_id) REFERENCES instructors (id) ON DELETE CASCADE
                )`);
                
                // Copy data from old table to new table
                db.run(`INSERT INTO availability_new (id, instructor_id, date, start_time, end_time, status, created_at)
                        SELECT id, instructor_id, date, start_time, end_time, status, created_at FROM availability`);
                
                // Drop old table and rename new table
                db.run('DROP TABLE availability');
                db.run('ALTER TABLE availability_new RENAME TO availability');
                
                console.log('✅ Migration completed: boat_type column removed from availability table');
                checkPricingMigration();
              });
            } else {
              console.log('✅ Availability table schema is already up to date');
              checkPricingMigration();
            }
          } else {
            console.log('✅ Availability table does not exist yet, will be created with correct schema');
            checkPricingMigration();
          }
        });

        // Migration: Update pricing table schema if it exists with old structure
        function checkPricingMigration() {
          db.all("PRAGMA table_info(pricing)", (err, columns) => {
            if (err) {
              console.error('Error checking pricing table schema:', err);
              // Continue with initialization even if migration check fails
              checkBookingsMigration();
            } else if (columns && columns.length > 0) {
              // Check if old schema exists (has lesson_type column)
              const hasOldSchema = columns.some(col => col.name === 'lesson_type');
              const hasNewSchema = columns.some(col => col.name === 'name');
              
              if (hasOldSchema && !hasNewSchema) {
                console.log('🔄 Migrating pricing table: updating to new schema...');
                // SQLite doesn't support DROP COLUMN directly, so we need to recreate the table
                db.serialize(() => {
                  // Create new table with correct schema
                  db.run(`CREATE TABLE pricing_new (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    type TEXT NOT NULL CHECK (type IN ('license', 'lesson', 'package')),
                    category TEXT NOT NULL CHECK (category IN ('adult', 'kid')),
                    price DECIMAL(10,2) NOT NULL,
                    description TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                  )`);
                  
                  // Drop old table and rename new table
                  db.run('DROP TABLE pricing');
                  db.run('ALTER TABLE pricing_new RENAME TO pricing');
                  
                  console.log('✅ Migration completed: pricing table updated to new schema');
                  checkBookingsMigration();
                });
              } else {
                console.log('✅ Pricing table schema is already up to date');
                checkBookingsMigration();
              }
            } else {
              console.log('✅ Pricing table does not exist yet, will be created with correct schema');
              checkBookingsMigration();
            }
          });
        }

        // Migration: Add missing columns to bookings table if they don't exist
        function checkBookingsMigration() {
          db.all("PRAGMA table_info(bookings)", (err, columns) => {
            if (err) {
              console.error('Error checking bookings table schema:', err);
              // Continue with initialization even if migration check fails
              completeInitialization();
            } else if (columns && columns.length > 0) {
              // Check if required columns exist
              const hasInstructorId = columns.some(col => col.name === 'instructor_id');
              const hasBoatType = columns.some(col => col.name === 'boat_type');
              const hasLessonType = columns.some(col => col.name === 'lesson_type');
              const hasPrice = columns.some(col => col.name === 'price');
              const hasPaymentStatus = columns.some(col => col.name === 'payment_status');
              const hasNotes = columns.some(col => col.name === 'notes');
              const hasUpdatedAt = columns.some(col => col.name === 'updated_at');
              
              const missingColumns = [];
              if (!hasInstructorId) missingColumns.push('instructor_id INTEGER');
              if (!hasBoatType) missingColumns.push('boat_type TEXT NOT NULL CHECK(boat_type IN (\'kid\', \'big\'))');
              if (!hasLessonType) missingColumns.push('lesson_type TEXT NOT NULL');
              if (!hasPrice) missingColumns.push('price DECIMAL(10,2) NOT NULL');
              if (!hasPaymentStatus) missingColumns.push('payment_status TEXT DEFAULT \'pending\' CHECK(payment_status IN (\'pending\', \'paid\', \'refunded\'))');
              if (!hasNotes) missingColumns.push('notes TEXT');
              if (!hasUpdatedAt) missingColumns.push('updated_at DATETIME DEFAULT CURRENT_TIMESTAMP');
              
              if (missingColumns.length > 0) {
                console.log('🔄 Migrating bookings table: adding missing columns...');
                console.log('Missing columns:', missingColumns);
                
                db.serialize(() => {
                  // Add missing columns one by one
                  missingColumns.forEach(columnDef => {
                    const columnName = columnDef.split(' ')[0];
                    try {
                      db.run(`ALTER TABLE bookings ADD COLUMN ${columnDef}`);
                      console.log(`✅ Added column: ${columnName}`);
                    } catch (err) {
                      console.log(`⚠️ Column ${columnName} might already exist or have constraints`);
                    }
                  });
                  
                  // Update existing bookings to set instructor_id based on availability (if it was added)
                  if (!hasInstructorId) {
                    db.run(`UPDATE bookings 
                            SET instructor_id = (
                              SELECT a.instructor_id 
                              FROM availability a 
                              WHERE a.id = bookings.availability_id
                            )`);
                  }
                  
                  console.log('✅ Migration completed: missing columns added to bookings table');
                  completeInitialization();
                });
              } else {
                console.log('✅ Bookings table schema is already up to date');
                completeInitialization();
              }
            } else {
              console.log('✅ Bookings table does not exist yet, will be created with correct schema');
              completeInitialization();
            }
          });
        }

        function completeInitialization() {
          if (row.count === 0) {
            console.log('📝 Inserting initial data...');
            
            // Insert initial data only if tables are empty
            const adminPassword = bcrypt.hashSync('admin123', 10);
            db.run(`INSERT INTO users (email, password, first_name, last_name, role) 
                    VALUES ('admin@skino.com', ?, 'Admin', 'User', 'admin')`, [adminPassword]);

            // Insert initial pricing data
            db.run(`INSERT OR IGNORE INTO pricing (name, type, category, price, description) 
                    VALUES ('License', 'license', 'adult', 50.00, 'Annual license for adults')`);
            db.run(`INSERT OR IGNORE INTO pricing (name, type, category, price, description) 
                    VALUES ('License', 'license', 'kid', 30.00, 'Annual license for kids')`);
            db.run(`INSERT OR IGNORE INTO pricing (name, type, category, price, description) 
                    VALUES ('Single Lesson', 'lesson', 'adult', 40.00, '20-minute lesson for adults')`);
            db.run(`INSERT OR IGNORE INTO pricing (name, type, category, price, description) 
                    VALUES ('Single Lesson', 'lesson', 'kid', 20.00, '20-minute lesson for kids')`);
            db.run(`INSERT OR IGNORE INTO pricing (name, type, category, price, description) 
                    VALUES ('10 Lessons Package', 'package', 'adult', 320.00, '10 lessons package for adults (20% discount)')`);
            db.run(`INSERT OR IGNORE INTO pricing (name, type, category, price, description) 
                    VALUES ('10 Lessons Package', 'package', 'kid', 160.00, '10 lessons package for kids (20% discount)')`);

            db.run(`INSERT INTO boats (name, type, capacity) 
                    VALUES ('Kid Boat 1', 'kid', 4)`);
            db.run(`INSERT INTO boats (name, type, capacity) 
                    VALUES ('Big Boat 1', 'big', 8)`);

            db.run(`INSERT INTO packages (name, lesson_count, discount_percentage, price) 
                    VALUES ('Pack 10 leçons', 10, 20.00, 320.00)`);

            console.log('✅ Initial data inserted successfully');
          } else {
            console.log('✅ Database already contains data, skipping initial data insertion');
          }

          console.log('✅ Database initialized successfully');
          db.close();
          resolve();
        }
      });
    });
  });
};

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files for uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/instructors', instructorRoutes);
app.use('/api/family', familyRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});



// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server after database initialization
initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Ski No server running on port ${PORT}`);
      console.log('📧 Default admin credentials: admin@skino.com / admin123');
    });
  })
  .catch((error) => {
    console.error('❌ Failed to initialize database:', error);
    process.exit(1);
  });

