const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

// MongoDB Schema for execution logs (same as in execute.js)
const executionLogSchema = new mongoose.Schema({
  code: { type: String, required: true },
  language: { type: String, required: true },
  output: String,
  error: String,
  executionTime: Number,
  memoryUsage: Number,
  timestamp: { type: Date, default: Date.now },
  ip: String,
  userAgent: String
});

const ExecutionLog = mongoose.models.ExecutionLog || mongoose.model('ExecutionLog', executionLogSchema);

// Get all execution logs with pagination and filtering
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const language = req.query.language;
    const hasError = req.query.hasError;
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;

    // Build filter object
    const filter = {};
    
    if (language) {
      filter.language = language;
    }
    
    if (hasError === 'true') {
      filter.error = { $exists: true, $ne: '' };
    } else if (hasError === 'false') {
      filter.$or = [
        { error: { $exists: false } },
        { error: '' }
      ];
    }
    
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) {
        filter.timestamp.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.timestamp.$lte = new Date(endDate);
      }
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get total count for pagination
    const totalLogs = await ExecutionLog.countDocuments(filter);
    const totalPages = Math.ceil(totalLogs / limit);

    // Get logs with pagination
    const logs = await ExecutionLog.find(filter)
      .select('-code') // Exclude code for performance
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    res.json({
      success: true,
      logs,
      pagination: {
        currentPage: page,
        totalPages,
        totalLogs,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });

  } catch (error) {
    console.error('Error fetching logs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch logs',
      message: error.message
    });
  }
});

// Get specific log by ID
router.get('/:id', async (req, res) => {
  try {
    const log = await ExecutionLog.findById(req.params.id);
    
    if (!log) {
      return res.status(404).json({
        success: false,
        error: 'Log not found'
      });
    }

    res.json({
      success: true,
      log
    });

  } catch (error) {
    console.error('Error fetching log:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch log',
      message: error.message
    });
  }
});

// Get execution statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const stats = await ExecutionLog.aggregate([
      {
        $group: {
          _id: null,
          totalExecutions: { $sum: 1 },
          totalErrors: {
            $sum: {
              $cond: [
                { $or: [{ $eq: ['$error', ''] }, { $not: '$error' }] },
                0,
                1
              ]
            }
          },
          avgExecutionTime: { $avg: '$executionTime' },
          avgMemoryUsage: { $avg: '$memoryUsage' }
        }
      }
    ]);

    const languageStats = await ExecutionLog.aggregate([
      {
        $group: {
          _id: '$language',
          count: { $sum: 1 },
          avgExecutionTime: { $avg: '$executionTime' },
          errorCount: {
            $sum: {
              $cond: [
                { $or: [{ $eq: ['$error', ''] }, { $not: '$error' }] },
                0,
                1
              ]
            }
          }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    const recentActivity = await ExecutionLog.aggregate([
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$timestamp'
            }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: -1 }
      },
      {
        $limit: 7
      }
    ]);

    res.json({
      success: true,
      stats: stats[0] || {
        totalExecutions: 0,
        totalErrors: 0,
        avgExecutionTime: 0,
        avgMemoryUsage: 0
      },
      languageStats,
      recentActivity
    });

  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

// Delete log by ID
router.delete('/:id', async (req, res) => {
  try {
    const log = await ExecutionLog.findByIdAndDelete(req.params.id);
    
    if (!log) {
      return res.status(404).json({
        success: false,
        error: 'Log not found'
      });
    }

    res.json({
      success: true,
      message: 'Log deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting log:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete log',
      message: error.message
    });
  }
});

// Clear all logs (admin function)
router.delete('/', async (req, res) => {
  try {
    const result = await ExecutionLog.deleteMany({});
    
    res.json({
      success: true,
      message: `Deleted ${result.deletedCount} logs successfully`
    });

  } catch (error) {
    console.error('Error clearing logs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear logs',
      message: error.message
    });
  }
});

module.exports = router;
