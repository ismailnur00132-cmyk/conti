const express = require('express');
const router = express.Router();
const pool = require('../db/connection');
const { v4: uuidv4 } = require('uuid');
const BusinessRuleValidator = require('../validators/businessRules');
const { startOfWeek, endOfWeek } = require('date-fns');

// Get schedule for a specific week
router.get('/week/:weekDate', async (req, res, next) => {
  try {
    const weekDate = new Date(req.params.weekDate);
    const weekStart = startOfWeek(weekDate);
    const weekEnd = endOfWeek(weekDate);

    const result = await pool.query(
      `SELECT se.*, s.name as staff_name, s.tier, c.name as client_name
       FROM schedule_entries se
       JOIN staff s ON se.staff_id = s.id
       JOIN clients c ON se.client_id = c.id
       WHERE se.date >= $1 AND se.date <= $2
       ORDER BY se.date, se.start_time`,
      [weekStart, weekEnd]
    );

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// Get schedule for a specific date
router.get('/date/:date', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT se.*, s.name as staff_name, s.tier, c.name as client_name
       FROM schedule_entries se
       JOIN staff s ON se.staff_id = s.id
       JOIN clients c ON se.client_id = c.id
       WHERE se.date = $1
       ORDER BY se.start_time`,
      [req.params.date]
    );

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// Create schedule entry
router.post('/', async (req, res, next) => {
  try {
    const {
      staff_id,
      client_id,
      date,
      start_time,
      end_time,
      role,
      break_start_time,
      break_end_time,
      notes
    } = req.body;

    if (!staff_id || !client_id || !date || !start_time || !end_time || !role) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Fetch existing schedule to validate rules
    const existingSchedule = await pool.query(
      'SELECT * FROM schedule_entries WHERE date = $1',
      [date]
    );

    const newEntry = {
      staff_id,
      client_id,
      date,
      start_time,
      end_time,
      role,
      break_start_time,
      break_end_time,
      notes
    };

    // Validate 4-hour rule
    const fourHourErrors = BusinessRuleValidator.validate4HourRule(newEntry, existingSchedule.rows);
    if (fourHourErrors.length > 0) {
      return res.status(400).json({
        error: 'Business rule violation',
        details: fourHourErrors
      });
    }

    // Validate end time rule
    const endTimeErrors = BusinessRuleValidator.validateEndTime(newEntry);
    if (endTimeErrors.length > 0) {
      return res.status(400).json({
        error: 'Business rule violation',
        details: endTimeErrors
      });
    }

    // Calculate hours
    const scheduledHours = BusinessRuleValidator.calculateHours(start_time, end_time);

    // Calculate net O&D hours if applicable
    let netODHours = null;
    if (role === 'O&D') {
      const breakMinutes = break_start_time && break_end_time
        ? BusinessRuleValidator.calculateHours(break_start_time, break_end_time) * 60
        : 0;
      netODHours = BusinessRuleValidator.calculateNetODHours(scheduledHours, breakMinutes, 0);
    }

    const id = uuidv4();
    const result = await pool.query(
      `INSERT INTO schedule_entries
       (id, staff_id, client_id, date, start_time, end_time, role, scheduled_hours, net_od_hours, break_start_time, break_end_time, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [id, staff_id, client_id, date, start_time, end_time, role, scheduledHours, netODHours, break_start_time, break_end_time, notes]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Update schedule entry
router.put('/:id', async (req, res, next) => {
  try {
    const {
      staff_id,
      client_id,
      date,
      start_time,
      end_time,
      role,
      break_start_time,
      break_end_time,
      notes
    } = req.body;

    // Calculate hours
    const scheduledHours = start_time && end_time
      ? BusinessRuleValidator.calculateHours(start_time, end_time)
      : null;

    let netODHours = null;
    if (role === 'O&D' && break_start_time && break_end_time) {
      const breakMinutes = BusinessRuleValidator.calculateHours(break_start_time, break_end_time) * 60;
      netODHours = BusinessRuleValidator.calculateNetODHours(scheduledHours, breakMinutes, 0);
    }

    const result = await pool.query(
      `UPDATE schedule_entries
       SET staff_id = COALESCE($2, staff_id),
           client_id = COALESCE($3, client_id),
           date = COALESCE($4, date),
           start_time = COALESCE($5, start_time),
           end_time = COALESCE($6, end_time),
           role = COALESCE($7, role),
           scheduled_hours = COALESCE($8, scheduled_hours),
           net_od_hours = COALESCE($9, net_od_hours),
           break_start_time = COALESCE($10, break_start_time),
           break_end_time = COALESCE($11, break_end_time),
           notes = COALESCE($12, notes),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [req.params.id, staff_id, client_id, date, start_time, end_time, role, scheduledHours, netODHours, break_start_time, break_end_time, notes]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Schedule entry not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Delete schedule entry
router.delete('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      'DELETE FROM schedule_entries WHERE id = $1 RETURNING *',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Schedule entry not found' });
    }

    res.json({ message: 'Schedule entry deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
