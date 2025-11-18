const express = require('express');
const router = express.Router();
const pool = require('../db/connection');
const { v4: uuidv4 } = require('uuid');

// Get all staff
router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM staff WHERE active = true ORDER BY tier, name'
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// Get staff by ID
router.get('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM staff WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Staff not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Create new staff
router.post('/', async (req, res, next) => {
  try {
    const { name, tier, work_days, target_weekly_hours, qualifications, notes } = req.body;

    // Validation
    if (!name || !tier || tier < 1 || tier > 6) {
      return res.status(400).json({ error: 'Invalid staff data' });
    }

    const id = uuidv4();
    const result = await pool.query(
      `INSERT INTO staff (id, name, tier, work_days, target_weekly_hours, qualifications, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [id, name, tier, work_days || 'Mon,Tue,Wed,Thu,Fri,Sat,Sun', target_weekly_hours || 40, qualifications, notes]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Update staff
router.put('/:id', async (req, res, next) => {
  try {
    const { name, tier, work_days, target_weekly_hours, qualifications, notes, active } = req.body;

    const result = await pool.query(
      `UPDATE staff
       SET name = COALESCE($2, name),
           tier = COALESCE($3, tier),
           work_days = COALESCE($4, work_days),
           target_weekly_hours = COALESCE($5, target_weekly_hours),
           qualifications = COALESCE($6, qualifications),
           notes = COALESCE($7, notes),
           active = COALESCE($8, active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [req.params.id, name, tier, work_days, target_weekly_hours, qualifications, notes, active]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Staff not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Delete staff (soft delete)
router.delete('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE staff SET active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Staff not found' });
    }

    res.json({ message: 'Staff deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// Get staff by tier
router.get('/tier/:tier', async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM staff WHERE tier = $1 AND active = true ORDER BY name',
      [parseInt(req.params.tier)]
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
