const bcrypt = require('bcryptjs');
const { query, queryOne, run } = require('../database/connection');

class User {
  static async create(userData) {
    const { username, email, password, roleId } = userData;
    
    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    
    const sql = `
      INSERT INTO users (username, email, password_hash, role_id)
      VALUES (?, ?, ?, ?)
    `;
    
    try {
      const result = await run(sql, [username, email, passwordHash, roleId]);
      return await this.findById(result.id);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new Error('Username or email already exists');
      }
      throw error;
    }
  }
  
  static async findById(id) {
    const sql = `
      SELECT u.id, u.username, u.email, u.status, u.created_at, u.updated_at,
             r.id as role_id, r.name as role_name, r.description as role_description, r.permissions
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = ?
    `;
    
    const user = await queryOne(sql, [id]);
    if (user) {
      user.permissions = JSON.parse(user.permissions);
    }
    return user;
  }
  
  static async findByEmail(email) {
    const sql = `
      SELECT u.id, u.username, u.email, u.password_hash, u.status, u.created_at, u.updated_at,
             r.id as role_id, r.name as role_name, r.description as role_description, r.permissions
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.email = ?
    `;
    
    const user = await queryOne(sql, [email]);
    if (user) {
      user.permissions = JSON.parse(user.permissions);
    }
    return user;
  }
  
  static async findByUsername(username) {
    const sql = `
      SELECT u.id, u.username, u.email, u.password_hash, u.status, u.created_at, u.updated_at,
             r.id as role_id, r.name as role_name, r.description as role_description, r.permissions
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.username = ?
    `;
    
    const user = await queryOne(sql, [username]);
    if (user) {
      user.permissions = JSON.parse(user.permissions);
    }
    return user;
  }
  
  static async findAll(filters = {}) {
    let sql = `
      SELECT u.id, u.username, u.email, u.status, u.created_at, u.updated_at,
             r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE 1=1
    `;
    const params = [];
    
    if (filters.status) {
      sql += ' AND u.status = ?';
      params.push(filters.status);
    }
    
    if (filters.role) {
      sql += ' AND r.name = ?';
      params.push(filters.role);
    }
    
    sql += ' ORDER BY u.created_at DESC';
    
    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }
    
    return await query(sql, params);
  }
  
  static async update(id, updates) {
    const allowedFields = ['username', 'email', 'role_id', 'status'];
    const updateFields = [];
    const params = [];
    
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        updateFields.push(`${field} = ?`);
        params.push(updates[field]);
      }
    }
    
    if (updateFields.length === 0) {
      throw new Error('No valid fields to update');
    }
    
    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);
    
    const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
    
    try {
      await run(sql, params);
      return await this.findById(id);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new Error('Username or email already exists');
      }
      throw error;
    }
  }
  
  static async updatePassword(id, newPassword) {
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(newPassword, saltRounds);
    
    const sql = `
      UPDATE users 
      SET password_hash = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `;
    
    await run(sql, [passwordHash, id]);
  }
  
  static async delete(id) {
    const sql = 'DELETE FROM users WHERE id = ?';
    const result = await run(sql, [id]);
    return result.changes > 0;
  }
  
  static async validatePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }
  
  static async hasPermission(userId, permission) {
    const user = await this.findById(userId);
    if (!user) {
      return false;
    }
    
    return user.permissions.includes(permission);
  }
}

module.exports = User;
