const express = require('express');
const router = express.Router();
const pool = require('../db/connection');
const BusinessRuleValidator = require('../validators/businessRules');
const { startOfWeek, endOfWeek } = require('date-fns');

// Validate a complete week's schedule
router.post('/week', async (req, res, next) => {
  try {
    const { weekDate } = req.body;

    if (!weekDate) {
      return res.status(400).json({ error: 'weekDate is required' });
    }

    const weekStart = startOfWeek(new Date(weekDate));
    const weekEnd = endOfWeek(new Date(weekDate));

    // Get all schedule entries for the week
    const scheduleResult = await pool.query(
      `SELECT se.*, s.name as staff_name, s.tier, c.name as client_name
       FROM schedule_entries se
       JOIN staff s ON se.staff_id = s.id
       JOIN clients c ON se.client_id = c.id
       WHERE se.date >= $1 AND se.date <= $2`,
      [weekStart, weekEnd]
    );

    // Get all staff and clients
    const staffResult = await pool.query('SELECT * FROM staff WHERE active = true');
    const clientResult = await pool.query('SELECT * FROM clients WHERE active = true');

    const validationResults = BusinessRuleValidator.validateCompleteSchedule(
      scheduleResult.rows,
      staffResult.rows,
      clientResult.rows
    );

    // Calculate metrics
    const metrics = calculateWeeklyMetrics(scheduleResult.rows);

    res.json({
      validation: validationResults,
      metrics: metrics,
      scheduleCount: scheduleResult.rows.length
    });
  } catch (error) {
    next(error);
  }
});

// Validate a single schedule entry
router.post('/entry', async (req, res, next) => {
  try {
    const { schedule_entry_id } = req.body;

    if (!schedule_entry_id) {
      return res.status(400).json({ error: 'schedule_entry_id is required' });
    }

    // Get the entry
    const entryResult = await pool.query(
      `SELECT se.*, s.name as staff_name, s.tier, c.name as client_name
       FROM schedule_entries se
       JOIN staff s ON se.staff_id = s.id
       JOIN clients c ON se.client_id = c.id
       WHERE se.id = $1`,
      [schedule_entry_id]
    );

    if (entryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Schedule entry not found' });
    }

    const entry = entryResult.rows[0];

    // Get other entries for the same day to check 4-hour rule
    const dayEntriesResult = await pool.query(
      `SELECT se.*, s.name as staff_name, c.name as client_name
       FROM schedule_entries se
       JOIN staff s ON se.staff_id = s.id
       JOIN clients c ON se.client_id = c.id
       WHERE se.date = $1`,
      [entry.date]
    );

    const errors = [];
    const warnings = [];

    // Run validators
    errors.push(...BusinessRuleValidator.validate4HourRule(entry, dayEntriesResult.rows));
    errors.push(...BusinessRuleValidator.validateEndTime(entry));
    errors.push(...BusinessRuleValidator.validateBreakRequirements(entry, dayEntriesResult.rows));
    warnings.push(...BusinessRuleValidator.validateODNetHours(entry));
    warnings.push(...BusinessRuleValidator.validateNoraUsage(entry, 0));

    res.json({
      entry_id: schedule_entry_id,
      errors,
      warnings,
      isValid: errors.length === 0
    });
  } catch (error) {
    next(error);
  }
});

// Get validation summary for a date
router.get('/date/:date', async (req, res, next) => {
  try {
    const dateStr = req.params.date;

    const entriesResult = await pool.query(
      `SELECT se.*, s.name as staff_name, s.tier, c.name as client_name
       FROM schedule_entries se
       JOIN staff s ON se.staff_id = s.id
       JOIN clients c ON se.client_id = c.id
       WHERE se.date = $1
       ORDER BY se.start_time`,
      [dateStr]
    );

    const validationResults = {
      errors: [],
      warnings: [],
      info: []
    };

    for (const entry of entriesResult.rows) {
      validationResults.errors.push(...BusinessRuleValidator.validate4HourRule(entry, entriesResult.rows));
      validationResults.errors.push(...BusinessRuleValidator.validateEndTime(entry));
      validationResults.errors.push(...BusinessRuleValidator.validateBreakRequirements(entry, entriesResult.rows));
      validationResults.warnings.push(...BusinessRuleValidator.validateODNetHours(entry));
      validationResults.warnings.push(...BusinessRuleValidator.validateNoraUsage(entry, 0));
    }

    const metrics = calculateDailyMetrics(entriesResult.rows);

    res.json({
      date: dateStr,
      scheduleCount: entriesResult.rows.length,
      validation: validationResults,
      metrics: metrics
    });
  } catch (error) {
    next(error);
  }
});

// Helper functions
function calculateWeeklyMetrics(scheduleEntries) {
  const metrics = {
    totalScheduleEntries: scheduleEntries.length,
    totalStaffHours: 0,
    totalODHours: 0,
    totalBreakCoverageHours: 0,
    staffHoursByName: {},
    odHoursByClient: {},
    clientsCovered: new Set(),
    staffUtilized: new Set()
  };

  scheduleEntries.forEach(entry => {
    metrics.clientsCovered.add(entry.client_id);
    metrics.staffUtilized.add(entry.staff_id);

    const hours = entry.scheduled_hours || 0;

    // Track by staff
    if (!metrics.staffHoursByName[entry.staff_name]) {
      metrics.staffHoursByName[entry.staff_name] = 0;
    }
    metrics.staffHoursByName[entry.staff_name] += hours;

    // Track by role
    if (entry.role === 'O&D') {
      metrics.totalODHours += entry.net_od_hours || 0;
      if (!metrics.odHoursByClient[entry.client_name]) {
        metrics.odHoursByClient[entry.client_name] = 0;
      }
      metrics.odHoursByClient[entry.client_name] += entry.net_od_hours || 0;
    } else if (entry.role === 'Break Coverage') {
      metrics.totalBreakCoverageHours += hours;
    } else if (entry.role === '1v1') {
      metrics.totalStaffHours += hours;
    }
  });

  metrics.clientsCovered = metrics.clientsCovered.size;
  metrics.staffUtilized = metrics.staffUtilized.size;

  return metrics;
}

function calculateDailyMetrics(scheduleEntries) {
  const metrics = {
    totalEntries: scheduleEntries.length,
    totalHours: 0,
    totalODHours: 0,
    clientCount: new Set(),
    staffCount: new Set()
  };

  scheduleEntries.forEach(entry => {
    metrics.clientCount.add(entry.client_id);
    metrics.staffCount.add(entry.staff_id);
    metrics.totalHours += entry.scheduled_hours || 0;
    if (entry.role === 'O&D') {
      metrics.totalODHours += entry.net_od_hours || 0;
    }
  });

  metrics.clientCount = metrics.clientCount.size;
  metrics.staffCount = metrics.staffCount.size;

  return metrics;
}

module.exports = router;
