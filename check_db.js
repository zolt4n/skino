const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'server', 'database', 'ski_no.db');
const db = new sqlite3.Database(dbPath);

console.log('Checking database schema...');

// Check bookings table schema
db.all("PRAGMA table_info(bookings)", (err, columns) => {
  if (err) {
    console.error('Error checking bookings table:', err);
  } else {
    console.log('\nBookings table columns:');
    columns.forEach(col => {
      console.log(`- ${col.name} (${col.type})`);
    });
  }
  
  // Check if there are any bookings
  db.get("SELECT COUNT(*) as count FROM bookings", (err, row) => {
    if (err) {
      console.error('Error counting bookings:', err);
    } else {
      console.log(`\nTotal bookings: ${row.count}`);
    }
    
    // Check availability table schema
    db.all("PRAGMA table_info(availability)", (err, columns) => {
      if (err) {
        console.error('Error checking availability table:', err);
      } else {
        console.log('\nAvailability table columns:');
        columns.forEach(col => {
          console.log(`- ${col.name} (${col.type})`);
        });
      }
      
      db.close();
    });
  });
});
