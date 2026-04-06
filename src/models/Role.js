const { query, queryOne, run } = require('../database/connection');

class Role {
  static async create(roleData) {
    const { name, description, permissions } = roleData;
    
    const sql = `
      INSERT INTO roles (name, description, permissions)
      VALUES (?, ?, ?)
    `;
    
    try {
      const result = await run(sql, [name, description, JSON.stringify(permissions)]);
      return await this.findById(result.id);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new Error('Role name already exists');
      }
      throw error;
    }
  }
  
  static async findById(id) {
    const sql = `
      SELECT id, name, description, permissions, created_at, updated_at
      FROM roles
      WHERE id = ?
    `;
    
    const role = await queryOne(sql, [id]);
    if (role) {
      role.permissions = JSON.parse(role.permissions);
    }
    return role;
  }
  
  static async findByName(name) {
    const sql = `
      SELECT id, name, description, permissions, created_at, updated_at
      FROM roles
      WHERE name = ?
    `;
    
    const role = await queryOne(sql, [name]);
    if (role) {
      role.permissions = JSON.parse(role.permissions);
    }
    return role;
  }
  
  static async findAll() {
    const sql = `
      SELECT id, name, description, permissions, created_at, updated_at
      FROM roles
      ORDER BY name
    `;
    
    const roles = await query(sql);
    return roles.map(role => ({
      ...role,
      permissions: JSON.parse(role.permissions)
    }));
  }
  
  static async update(id, updates) {
    const allowedFields = ['name', 'description', 'permissions'];
    const updateFields = [];
    const params = [];
    
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        if (field === 'permissions') {
          updateFields.push(`${field} = ?`);
          params.push(JSON.stringify(updates[field]));
        } else {
          updateFields.push(`${field} = ?`);
          params.push(updates[field]);
        }
      }
    }
    
    if (updateFields.length === 0) {
      throw new Error('No valid fields to update');
    }
    
    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);
    
    const sql = `UPDATE roles SET ${updateFields.join(', ')} WHERE id = ?`;
    
    try {
      await run(sql, params);
      return await this.findById(id);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new Error('Role name already exists');
      }
      throw error;
    }
  }
  
  static async delete(id) {
    // Check if role is being used by any users
    const userCount = await queryOne('SELECT COUNT(*) as count FROM users WHERE role_id = ?', [id]);
    if (userCount.count > 0) {
      throw new Error('Cannot delete role that is assigned to users');
    }
    
    const sql = 'DELETE FROM roles WHERE id = ?';
    const result = await run(sql, [id]);
    return result.changes > 0;
  }
  
  static async getAvailablePermissions() {
    return [
      'read:dashboard',
      'read:records',
      'read:analytics',
      'write:records',
      'write:users',
      'delete:records',
      'delete:users'
    ];
  }
}

module.exports = Role;
