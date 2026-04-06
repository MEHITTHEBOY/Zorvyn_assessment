const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '..', '..', 'data', 'finance_dashboard.db');

// Create database connection
function createConnection() {
  return new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
      console.error('Error opening database:', err.message);
    } else {
      console.log('Connected to SQLite database');
    }
  });
}

// Initialize database tables
async function initializeDatabase() {
  return new Promise((resolve, reject) => {
    const db = createConnection();
    
    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');
    
    // Create tables
    const tables = [
      // Roles table
      `CREATE TABLE IF NOT EXISTS roles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        description TEXT,
        permissions TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role_id INTEGER NOT NULL,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (role_id) REFERENCES roles (id)
      )`,
      
      // Categories table
      `CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Financial records table
      `CREATE TABLE IF NOT EXISTS financial_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        category_id INTEGER NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
        date DATE NOT NULL,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (category_id) REFERENCES categories (id)
      )`,
      
      // User sessions table for JWT token management
      `CREATE TABLE IF NOT EXISTS user_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token_hash TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`
    ];
    
    let completed = 0;
    const totalOperations = tables.length;
    
    function checkComplete() {
      completed++;
      if (completed === totalOperations) {
        // Create indexes after tables are created
        createIndexes(db, () => {
          // Insert default roles and categories
          insertDefaultData(db, () => {
            db.close((err) => {
              if (err) {
                console.error('Error closing database:', err.message);
                reject(err);
              } else {
                console.log('Database initialization completed');
                resolve();
              }
            });
          });
        });
      }
    }
    
    // Create tables
    tables.forEach((sql, index) => {
      db.run(sql, (err) => {
        if (err) {
          console.error(`Error creating table ${index + 1}:`, err.message);
          reject(err);
        } else {
          console.log(`Table ${index + 1} created successfully`);
          checkComplete();
        }
      });
    });
  });
}

// Create indexes after tables are created
function createIndexes(db, callback) {
  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)',
    'CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)',
    'CREATE INDEX IF NOT EXISTS idx_records_user_id ON financial_records(user_id)',
    'CREATE INDEX IF NOT EXISTS idx_records_date ON financial_records(date)',
    'CREATE INDEX IF NOT EXISTS idx_records_category ON financial_records(category_id)',
    'CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON user_sessions(user_id)',
    'CREATE INDEX IF NOT EXISTS idx_sessions_token ON user_sessions(token_hash)'
  ];
  
  let completed = 0;
  
  function checkComplete() {
    completed++;
    if (completed === indexes.length) {
      callback();
    }
  }
  
  indexes.forEach((sql, index) => {
    db.run(sql, (err) => {
      if (err) {
        console.error(`Error creating index ${index + 1}:`, err.message);
      } else {
        console.log(`Index ${index + 1} created successfully`);
      }
      checkComplete();
    });
  });
}

// Insert default data
function insertDefaultData(db, callback) {
  const defaultRoles = [
    { name: 'viewer', description: 'Can only view dashboard data', permissions: JSON.stringify(['read:dashboard', 'read:records']) },
    { name: 'analyst', description: 'Can view records and access insights', permissions: JSON.stringify(['read:dashboard', 'read:records', 'read:analytics']) },
    { name: 'admin', description: 'Can create, update, and manage records and users', permissions: JSON.stringify(['read:dashboard', 'read:records', 'read:analytics', 'write:records', 'write:users', 'delete:records', 'delete:users']) }
  ];
  
  const defaultCategories = [
    { name: 'Salary', type: 'income', description: 'Monthly salary and wages' },
    { name: 'Freelance', type: 'income', description: 'Freelance work income' },
    { name: 'Investments', type: 'income', description: 'Investment returns and dividends' },
    { name: 'Food & Dining', type: 'expense', description: 'Restaurants and groceries' },
    { name: 'Transportation', type: 'expense', description: 'Gas, public transport, vehicle maintenance' },
    { name: 'Housing', type: 'expense', description: 'Rent, mortgage, utilities' },
    { name: 'Healthcare', type: 'expense', description: 'Medical expenses and insurance' },
    { name: 'Entertainment', type: 'expense', description: 'Movies, games, hobbies' },
    { name: 'Shopping', type: 'expense', description: 'Clothing, electronics, other purchases' },
    { name: 'Education', type: 'expense', description: 'Courses, books, learning materials' }
  ];
  
  let completed = 0;
  const totalOperations = defaultRoles.length + defaultCategories.length;
  
  function checkComplete() {
    completed++;
    if (completed === totalOperations) {
      callback();
    }
  }
  
  // Insert default roles
  defaultRoles.forEach((role, index) => {
    db.run(
      'INSERT OR IGNORE INTO roles (name, description, permissions) VALUES (?, ?, ?)',
      [role.name, role.description, role.permissions],
      (err) => {
        if (err) {
          console.error(`Error inserting role ${role.name}:`, err.message);
        } else {
          checkComplete();
        }
      }
    );
  });
  
  // Insert default categories
  defaultCategories.forEach((category, index) => {
    db.run(
      'INSERT OR IGNORE INTO categories (name, type, description) VALUES (?, ?, ?)',
      [category.name, category.type, category.description],
      (err) => {
        if (err) {
          console.error(`Error inserting category ${category.name}:`, err.message);
        } else {
          checkComplete();
        }
      }
    );
  });
}

module.exports = {
  initializeDatabase,
  createConnection,
  DB_PATH
};
