const { query, queryOne, run } = require('../database/connection');

class FinancialRecord {
  static async create(recordData) {
    const { userId, categoryId, amount, type, date, description } = recordData;
    
    const sql = `
      INSERT INTO financial_records (user_id, category_id, amount, type, date, description)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    try {
      const result = await run(sql, [userId, categoryId, amount, type, date, description]);
      return await this.findById(result.id);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT') {
        if (error.message.includes('user_id')) {
          throw new Error('Invalid user ID');
        } else if (error.message.includes('category_id')) {
          throw new Error('Invalid category ID');
        }
      }
      throw error;
    }
  }
  
  static async findById(id) {
    const sql = `
      SELECT fr.id, fr.user_id, fr.category_id, fr.amount, fr.type, fr.date, 
             fr.description, fr.created_at, fr.updated_at,
             u.username as user_name,
             c.name as category_name, c.type as category_type
      FROM financial_records fr
      JOIN users u ON fr.user_id = u.id
      JOIN categories c ON fr.category_id = c.id
      WHERE fr.id = ?
    `;
    
    return await queryOne(sql, [id]);
  }
  
  static async findAll(filters = {}) {
    let sql = `
      SELECT fr.id, fr.user_id, fr.category_id, fr.amount, fr.type, fr.date, 
             fr.description, fr.created_at, fr.updated_at,
             u.username as user_name,
             c.name as category_name, c.type as category_type
      FROM financial_records fr
      JOIN users u ON fr.user_id = u.id
      JOIN categories c ON fr.category_id = c.id
      WHERE 1=1
    `;
    const params = [];
    
    if (filters.userId) {
      sql += ' AND fr.user_id = ?';
      params.push(filters.userId);
    }
    
    if (filters.categoryId) {
      sql += ' AND fr.category_id = ?';
      params.push(filters.categoryId);
    }
    
    if (filters.type) {
      sql += ' AND fr.type = ?';
      params.push(filters.type);
    }
    
    if (filters.startDate) {
      sql += ' AND fr.date >= ?';
      params.push(filters.startDate);
    }
    
    if (filters.endDate) {
      sql += ' AND fr.date <= ?';
      params.push(filters.endDate);
    }
    
    if (filters.search) {
      sql += ' AND (fr.description LIKE ? OR c.name LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm);
    }
    
    sql += ' ORDER BY fr.date DESC, fr.created_at DESC';
    
    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }
    
    if (filters.offset) {
      sql += ' OFFSET ?';
      params.push(filters.offset);
    }
    
    return await query(sql, params);
  }
  
  static async findByUserId(userId, filters = {}) {
    return await this.findAll({ ...filters, userId });
  }
  
  static async update(id, updates) {
    const allowedFields = ['category_id', 'amount', 'type', 'date', 'description'];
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
    
    const sql = `UPDATE financial_records SET ${updateFields.join(', ')} WHERE id = ?`;
    
    try {
      await run(sql, params);
      return await this.findById(id);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT') {
        if (error.message.includes('category_id')) {
          throw new Error('Invalid category ID');
        }
      }
      throw error;
    }
  }
  
  static async delete(id) {
    const sql = 'DELETE FROM financial_records WHERE id = ?';
    const result = await run(sql, [id]);
    return result.changes > 0;
  }
  
  static async getSummary(filters = {}) {
    let sql = `
      SELECT 
        type,
        COUNT(*) as count,
        SUM(amount) as total,
        AVG(amount) as average,
        MIN(amount) as minimum,
        MAX(amount) as maximum
      FROM financial_records
      WHERE 1=1
    `;
    const params = [];
    
    if (filters.userId) {
      sql += ' AND user_id = ?';
      params.push(filters.userId);
    }
    
    if (filters.startDate) {
      sql += ' AND date >= ?';
      params.push(filters.startDate);
    }
    
    if (filters.endDate) {
      sql += ' AND date <= ?';
      params.push(filters.endDate);
    }
    
    sql += ' GROUP BY type';
    
    return await query(sql, params);
  }
  
  static async getCategorySummary(filters = {}) {
    let sql = `
      SELECT 
        c.name as category_name,
        c.type as category_type,
        COUNT(*) as count,
        SUM(fr.amount) as total,
        AVG(fr.amount) as average
      FROM financial_records fr
      JOIN categories c ON fr.category_id = c.id
      WHERE 1=1
    `;
    const params = [];
    
    if (filters.userId) {
      sql += ' AND fr.user_id = ?';
      params.push(filters.userId);
    }
    
    if (filters.startDate) {
      sql += ' AND fr.date >= ?';
      params.push(filters.startDate);
    }
    
    if (filters.endDate) {
      sql += ' AND fr.date <= ?';
      params.push(filters.endDate);
    }
    
    sql += ' GROUP BY c.id, c.name, c.type ORDER BY total DESC';
    
    return await query(sql, params);
  }
  
  static async getMonthlyTrends(filters = {}) {
    let sql = `
      SELECT 
        strftime('%Y-%m', date) as month,
        type,
        SUM(amount) as total,
        COUNT(*) as count
      FROM financial_records
      WHERE 1=1
    `;
    const params = [];
    
    if (filters.userId) {
      sql += ' AND user_id = ?';
      params.push(filters.userId);
    }
    
    if (filters.months) {
      sql += ` AND date >= date('now', '-${filters.months} months')`;
    }
    
    sql += ' GROUP BY strftime("%Y-%m", date), type ORDER BY month DESC';
    
    return await query(sql, params);
  }
  
  static async getRecentActivity(filters = {}) {
    const limit = filters.limit || 10;
    
    let sql = `
      SELECT 
        fr.id, fr.amount, fr.type, fr.date, fr.description,
        c.name as category_name,
        u.username as user_name
      FROM financial_records fr
      JOIN categories c ON fr.category_id = c.id
      JOIN users u ON fr.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    
    if (filters.userId) {
      sql += ' AND fr.user_id = ?';
      params.push(filters.userId);
    }
    
    sql += ' ORDER BY fr.created_at DESC LIMIT ?';
    params.push(limit);
    
    return await query(sql, params);
  }
}

module.exports = FinancialRecord;
