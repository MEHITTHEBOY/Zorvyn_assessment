const { query, queryOne, run } = require('../database/connection');

class Category {
  static async create(categoryData) {
    const { name, type, description } = categoryData;
    
    const sql = `
      INSERT INTO categories (name, type, description)
      VALUES (?, ?, ?)
    `;
    
    try {
      const result = await run(sql, [name, type, description]);
      return await this.findById(result.id);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new Error('Category name already exists');
      }
      throw error;
    }
  }
  
  static async findById(id) {
    const sql = `
      SELECT id, name, type, description, created_at
      FROM categories
      WHERE id = ?
    `;
    
    return await queryOne(sql, [id]);
  }
  
  static async findByName(name) {
    const sql = `
      SELECT id, name, type, description, created_at
      FROM categories
      WHERE name = ?
    `;
    
    return await queryOne(sql, [name]);
  }
  
  static async findAll(filters = {}) {
    let sql = `
      SELECT id, name, type, description, created_at
      FROM categories
      WHERE 1=1
    `;
    const params = [];
    
    if (filters.type) {
      sql += ' AND type = ?';
      params.push(filters.type);
    }
    
    sql += ' ORDER BY name';
    
    return await query(sql, params);
  }
  
  static async update(id, updates) {
    const allowedFields = ['name', 'type', 'description'];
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
    
    params.push(id);
    
    const sql = `UPDATE categories SET ${updateFields.join(', ')} WHERE id = ?`;
    
    try {
      await run(sql, params);
      return await this.findById(id);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new Error('Category name already exists');
      }
      throw error;
    }
  }
  
  static async delete(id) {
    // Check if category is being used by any records
    const recordCount = await queryOne('SELECT COUNT(*) as count FROM financial_records WHERE category_id = ?', [id]);
    if (recordCount.count > 0) {
      throw new Error('Cannot delete category that is used by financial records');
    }
    
    const sql = 'DELETE FROM categories WHERE id = ?';
    const result = await run(sql, [id]);
    return result.changes > 0;
  }
  
  static async getUsageStats() {
    const sql = `
      SELECT 
        c.id, c.name, c.type,
        COUNT(fr.id) as usage_count,
        COALESCE(SUM(fr.amount), 0) as total_amount
      FROM categories c
      LEFT JOIN financial_records fr ON c.id = fr.category_id
      GROUP BY c.id, c.name, c.type
      ORDER BY usage_count DESC
    `;
    
    return await query(sql);
  }
}

module.exports = Category;
