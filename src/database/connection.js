const sqlite3 = require('sqlite3').verbose();
const { createConnection, DB_PATH } = require('./init');

// Singleton database connection
let db = null;

function getDatabase() {
  if (!db) {
    db = createConnection();
    
    // Handle connection errors
    db.on('error', (err) => {
      console.error('Database connection error:', err.message);
    });
    
    // Handle process termination
    process.on('SIGINT', () => {
      if (db) {
        db.close((err) => {
          if (err) {
            console.error('Error closing database:', err.message);
          } else {
            console.log('Database connection closed');
          }
          process.exit(0);
        });
      }
    });
  }
  
  return db;
}

// Helper function for running queries with promises
function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
}

// Helper function for running single row queries
function queryOne(sql, params = []) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
}

// Helper function for running insert/update/delete queries
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.run(sql, params, function(err) {
      if (err) {
        reject(err);
      } else {
        resolve({ 
          id: this.lastID, 
          changes: this.changes 
        });
      }
    });
  });
}

module.exports = {
  getDatabase,
  query,
  queryOne,
  run
};
