const express = require('express');
const router = express.Router();
const pool = require('../db/connection');
const { v4: uuidv4 } = require('uuid');

// Get all clients
router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT c.*, s.name as primary_therapist_name
       FROM clients c
       LEFT JOIN staff s ON c.primary_therapist_id = s.id
       WHERE c.active = true
       ORDER BY c.name`
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// Get client by ID
router.get('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT c.*, s.name as primary_therapist_name
       FROM clients c
       LEFT JOIN staff s ON c.primary_therapist_id = s.id
       WHERE c.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Create new client
router.post('/', async (req, res, next) => {
  try {
    const { name, primary_therapist_id, weekly_hour_target, od_hours_needed, school_affiliation, notes } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Client name is required' });
    }

    const id = uuidv4();
    const result = await pool.query(
      `INSERT INTO clients (id, name, primary_therapist_id, weekly_hour_target, od_hours_needed, school_affiliation, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [id, name, primary_therapist_id, weekly_hour_target || 6, od_hours_needed || 6, school_affiliation, notes]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Update client
router.put('/:id', async (req, res, next) => {
  try {
    const { name, primary_therapist_id, weekly_hour_target, od_hours_needed, school_affiliation, notes, active } = req.body;

    const result = await pool.query(
      `UPDATE clients
       SET name = COALESCE($2, name),
           primary_therapist_id = COALESCE($3, primary_therapist_id),
           weekly_hour_target = COALESCE($4, weekly_hour_target),
           od_hours_needed = COALESCE($5, od_hours_needed),
           school_affiliation = COALESCE($6, school_affiliation),
           notes = COALESCE($7, notes),
           active = COALESCE($8, active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [req.params.id, name, primary_therapist_id, weekly_hour_target, od_hours_needed, school_affiliation, notes, active]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Delete client (soft delete)
router.delete('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE clients SET active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json({ message: 'Client deleted successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
