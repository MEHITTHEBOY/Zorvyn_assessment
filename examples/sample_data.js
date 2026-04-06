// Sample data script for testing the Finance Dashboard API
// Run this script after setting up the database to populate it with sample data

const { getDatabase } = require('../src/database/connection');
const bcrypt = require('bcryptjs');

async function createSampleData() {
  const db = getDatabase();
  
  try {
    console.log('Creating sample data...');
    
    // Create sample users
    const users = [
      {
        username: 'admin_user',
        email: 'admin@finance.com',
        password: await bcrypt.hash('admin123', 12),
        role_id: 3 // Admin
      },
      {
        username: 'analyst_user',
        email: 'analyst@finance.com',
        password: await bcrypt.hash('analyst123', 12),
        role_id: 2 // Analyst
      },
      {
        username: 'viewer_user',
        email: 'viewer@finance.com',
        password: await bcrypt.hash('viewer123', 12),
        role_id: 1 // Viewer
      }
    ];
    
    // Insert users
    for (const user of users) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT OR IGNORE INTO users (username, email, password_hash, role_id) VALUES (?, ?, ?, ?)',
          [user.username, user.email, user.password, user.role_id],
          function(err) {
            if (err) reject(err);
            else resolve(this.lastID);
          }
        );
      });
    }
    
    console.log('Sample users created');
    
    // Get user IDs for creating records
    const adminUser = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM users WHERE username = ?', ['admin_user'], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
    
    const analystUser = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM users WHERE username = ?', ['analyst_user'], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
    
    // Create sample financial records
    const records = [
      // Admin user records
      { user_id: adminUser.id, category_id: 1, amount: 5000.00, type: 'income', date: '2024-01-01', description: 'January salary' },
      { user_id: adminUser.id, category_id: 4, amount: 1200.00, type: 'expense', date: '2024-01-05', description: 'Grocery shopping' },
      { user_id: adminUser.id, category_id: 5, amount: 150.00, type: 'expense', date: '2024-01-10', description: 'Gas and transportation' },
      { user_id: adminUser.id, category_id: 6, amount: 1500.00, type: 'expense', date: '2024-01-15', description: 'Monthly rent' },
      { user_id: adminUser.id, category_id: 7, amount: 200.00, type: 'expense', date: '2024-01-20', description: 'Health insurance' },
      { user_id: adminUser.id, category_id: 2, amount: 800.00, type: 'income', date: '2024-01-25', description: 'Freelance project' },
      { user_id: adminUser.id, category_id: 8, amount: 100.00, type: 'expense', date: '2024-01-28', description: 'Movie and entertainment' },
      
      // Analyst user records
      { user_id: analystUser.id, category_id: 1, amount: 4500.00, type: 'income', date: '2024-01-01', description: 'January salary' },
      { user_id: analystUser.id, category_id: 4, amount: 800.00, type: 'expense', date: '2024-01-03', description: 'Weekly groceries' },
      { user_id: analystUser.id, category_id: 5, amount: 75.00, type: 'expense', date: '2024-01-08', description: 'Public transport' },
      { user_id: analystUser.id, category_id: 9, amount: 300.00, type: 'expense', date: '2024-01-12', description: 'New clothes' },
      { user_id: analystUser.id, category_id: 10, amount: 150.00, type: 'expense', date: '2024-01-18', description: 'Online course' },
      { user_id: analystUser.id, category_id: 3, amount: 250.00, type: 'income', date: '2024-01-22', description: 'Investment dividend' },
      { user_id: analystUser.id, category_id: 4, amount: 600.00, type: 'expense', date: '2024-01-26', description: 'Restaurant dining' },
      
      // February records for trend analysis
      { user_id: adminUser.id, category_id: 1, amount: 5200.00, type: 'income', date: '2024-02-01', description: 'February salary + bonus' },
      { user_id: adminUser.id, category_id: 4, amount: 1100.00, type: 'expense', date: '2024-02-05', description: 'Grocery shopping' },
      { user_id: adminUser.id, category_id: 6, amount: 1500.00, type: 'expense', date: '2024-02-15', description: 'Monthly rent' },
      { user_id: adminUser.id, category_id: 2, amount: 1200.00, type: 'income', date: '2024-02-20', description: 'Freelance project' },
      
      { user_id: analystUser.id, category_id: 1, amount: 4500.00, type: 'income', date: '2024-02-01', description: 'February salary' },
      { user_id: analystUser.id, category_id: 4, amount: 900.00, type: 'expense', date: '2024-02-03', description: 'Weekly groceries' },
      { user_id: analystUser.id, category_id: 5, amount: 80.00, type: 'expense', date: '2024-02-08', description: 'Public transport' },
      { user_id: analystUser.id, category_id: 9, amount: 200.00, type: 'expense', date: '2024-02-12', description: 'Winter sale shopping' },
      
      // March records
      { user_id: adminUser.id, category_id: 1, amount: 5000.00, type: 'income', date: '2024-03-01', description: 'March salary' },
      { user_id: adminUser.id, category_id: 4, amount: 1300.00, type: 'expense', date: '2024-03-05', description: 'Grocery shopping' },
      { user_id: adminUser.id, category_id: 6, amount: 1500.00, type: 'expense', date: '2024-03-15', description: 'Monthly rent' },
      { user_id: adminUser.id, category_id: 3, amount: 500.00, type: 'income', date: '2024-03-20', description: 'Investment returns' },
      
      { user_id: analystUser.id, category_id: 1, amount: 4600.00, type: 'income', date: '2024-03-01', description: 'March salary + raise' },
      { user_id: analystUser.id, category_id: 4, amount: 850.00, type: 'expense', date: '2024-03-03', description: 'Weekly groceries' },
      { user_id: analystUser.id, category_id: 7, amount: 150.00, type: 'expense', date: '2024-03-10', description: 'Doctor visit' },
    ];
    
    // Insert financial records
    for (const record of records) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO financial_records (user_id, category_id, amount, type, date, description) VALUES (?, ?, ?, ?, ?, ?)',
          [record.user_id, record.category_id, record.amount, record.type, record.date, record.description],
          function(err) {
            if (err) reject(err);
            else resolve(this.lastID);
          }
        );
      });
    }
    
    console.log('Sample financial records created');
    console.log('\nSample data creation completed!');
    console.log('\nLogin credentials:');
    console.log('Admin: admin@finance.com / admin123');
    console.log('Analyst: analyst@finance.com / analyst123');
    console.log('Viewer: viewer@finance.com / viewer123');
    
  } catch (error) {
    console.error('Error creating sample data:', error);
  }
}

// Run the script if called directly
if (require.main === module) {
  createSampleData();
}

module.exports = { createSampleData };
