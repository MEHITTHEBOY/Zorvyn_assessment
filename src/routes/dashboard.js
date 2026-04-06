const express = require('express');
const FinancialRecord = require('../models/FinancialRecord');
const { authenticate, authorize, authorizeAny } = require('../middleware/auth');

const router = express.Router();

// All dashboard routes require authentication
router.use(authenticate);

// GET /api/dashboard/summary - Get overall financial summary
router.get('/summary', authorizeAny(['read:dashboard', 'read:analytics']), async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const filters = {};
    
    // Users can only view their own data unless they're admin
    if (req.user.role !== 'admin') {
      filters.userId = req.user.id;
    }
    
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    
    const summary = await FinancialRecord.getSummary(filters);
    
    // Calculate totals
    let totalIncome = 0;
    let totalExpenses = 0;
    let netBalance = 0;
    
    summary.forEach(item => {
      if (item.type === 'income') {
        totalIncome = parseFloat(item.total) || 0;
      } else if (item.type === 'expense') {
        totalExpenses = parseFloat(item.total) || 0;
      }
    });
    
    netBalance = totalIncome - totalExpenses;
    
    res.json({
      totalIncome,
      totalExpenses,
      netBalance,
      summary: summary.map(item => ({
        ...item,
        total: parseFloat(item.total) || 0,
        average: parseFloat(item.average) || 0,
        minimum: parseFloat(item.minimum) || 0,
        maximum: parseFloat(item.maximum) || 0
      }))
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/dashboard/categories - Get category-wise totals
router.get('/categories', authorizeAny(['read:dashboard', 'read:analytics']), async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const filters = {};
    
    // Users can only view their own data unless they're admin
    if (req.user.role !== 'admin') {
      filters.userId = req.user.id;
    }
    
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    
    const categorySummary = await FinancialRecord.getCategorySummary(filters);
    
    res.json({
      categories: categorySummary.map(item => ({
        ...item,
        total: parseFloat(item.total) || 0,
        average: parseFloat(item.average) || 0
      }))
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/dashboard/trends - Get monthly/weekly trends
router.get('/trends', authorizeAny(['read:dashboard', 'read:analytics']), async (req, res, next) => {
  try {
    const { months = 12 } = req.query;
    const filters = {};
    
    // Users can only view their own data unless they're admin
    if (req.user.role !== 'admin') {
      filters.userId = req.user.id;
    }
    
    filters.months = parseInt(months);
    
    const trends = await FinancialRecord.getMonthlyTrends(filters);
    
    // Process trends for easier frontend consumption
    const monthlyData = {};
    
    trends.forEach(item => {
      if (!monthlyData[item.month]) {
        monthlyData[item.month] = {
          month: item.month,
          income: 0,
          expenses: 0,
          net: 0,
          transactionCount: 0
        };
      }
      
      const amount = parseFloat(item.total) || 0;
      const count = parseInt(item.count) || 0;
      
      if (item.type === 'income') {
        monthlyData[item.month].income = amount;
      } else if (item.type === 'expense') {
        monthlyData[item.month].expenses = amount;
      }
      
      monthlyData[item.month].transactionCount += count;
    });
    
    // Calculate net balance for each month
    Object.keys(monthlyData).forEach(month => {
      const data = monthlyData[month];
      data.net = data.income - data.expenses;
    });
    
    res.json({
      trends: Object.values(monthlyData).sort((a, b) => b.month.localeCompare(a.month))
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/dashboard/recent - Get recent activity
router.get('/recent', authorizeAny(['read:dashboard', 'read:analytics']), async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;
    const filters = {};
    
    // Users can only view their own data unless they're admin
    if (req.user.role !== 'admin') {
      filters.userId = req.user.id;
    }
    
    filters.limit = parseInt(limit);
    
    const recentActivity = await FinancialRecord.getRecentActivity(filters);
    
    res.json({
      activities: recentActivity.map(item => ({
        ...item,
        amount: parseFloat(item.amount) || 0
      }))
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/dashboard/overview - Complete dashboard overview
router.get('/overview', authorizeAny(['read:dashboard', 'read:analytics']), async (req, res, next) => {
  try {
    const { startDate, endDate, months = 6, recentLimit = 5 } = req.query;
    const filters = {};
    
    // Users can only view their own data unless they're admin
    if (req.user.role !== 'admin') {
      filters.userId = req.user.id;
    }
    
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    
    // Get all dashboard data in parallel
    const [summary, categories, trends, recent] = await Promise.all([
      FinancialRecord.getSummary(filters),
      FinancialRecord.getCategorySummary(filters),
      FinancialRecord.getMonthlyTrends({ ...filters, months: parseInt(months) }),
      FinancialRecord.getRecentActivity({ ...filters, limit: parseInt(recentLimit) })
    ]);
    
    // Process summary
    let totalIncome = 0;
    let totalExpenses = 0;
    
    summary.forEach(item => {
      if (item.type === 'income') {
        totalIncome = parseFloat(item.total) || 0;
      } else if (item.type === 'expense') {
        totalExpenses = parseFloat(item.total) || 0;
      }
    });
    
    // Process trends
    const monthlyData = {};
    trends.forEach(item => {
      if (!monthlyData[item.month]) {
        monthlyData[item.month] = { month: item.month, income: 0, expenses: 0 };
      }
      
      const amount = parseFloat(item.total) || 0;
      if (item.type === 'income') {
        monthlyData[item.month].income = amount;
      } else if (item.type === 'expense') {
        monthlyData[item.month].expenses = amount;
      }
    });
    
    Object.keys(monthlyData).forEach(month => {
      const data = monthlyData[month];
      data.net = data.income - data.expenses;
    });
    
    res.json({
      summary: {
        totalIncome,
        totalExpenses,
        netBalance: totalIncome - totalExpenses,
        stats: summary.map(item => ({
          ...item,
          total: parseFloat(item.total) || 0,
          average: parseFloat(item.average) || 0
        }))
      },
      categories: categories.map(item => ({
        ...item,
        total: parseFloat(item.total) || 0,
        average: parseFloat(item.average) || 0
      })),
      trends: Object.values(monthlyData).sort((a, b) => b.month.localeCompare(a.month)),
      recentActivity: recent.map(item => ({
        ...item,
        amount: parseFloat(item.amount) || 0
      }))
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/dashboard/stats - Additional statistics
router.get('/stats', authorize('read:analytics'), async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const filters = {};
    
    // Users can only view their own data unless they're admin
    if (req.user.role !== 'admin') {
      filters.userId = req.user.id;
    }
    
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    
    // Get detailed statistics
    const [summary, categorySummary] = await Promise.all([
      FinancialRecord.getSummary(filters),
      FinancialRecord.getCategorySummary(filters)
    ]);
    
    // Calculate additional metrics
    let totalTransactions = 0;
    let avgTransactionSize = 0;
    let largestExpense = 0;
    let largestIncome = 0;
    
    summary.forEach(item => {
      totalTransactions += parseInt(item.count) || 0;
      if (item.type === 'expense') {
        largestExpense = Math.max(largestExpense, parseFloat(item.maximum) || 0);
      } else if (item.type === 'income') {
        largestIncome = Math.max(largestIncome, parseFloat(item.maximum) || 0);
      }
    });
    
    if (totalTransactions > 0) {
      const totalAmount = summary.reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0);
      avgTransactionSize = totalAmount / totalTransactions;
    }
    
    // Find top categories
    const topCategories = categorySummary
      .filter(cat => cat.category_type === 'expense')
      .sort((a, b) => parseFloat(b.total) - parseFloat(a.total))
      .slice(0, 5);
    
    res.json({
      totalTransactions,
      avgTransactionSize,
      largestExpense,
      largestIncome,
      topExpenseCategories: topCategories.map(cat => ({
        name: cat.category_name,
        total: parseFloat(cat.total) || 0,
        count: parseInt(cat.count) || 0
      }))
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
