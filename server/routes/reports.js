const express = require('express');
const router = express.Router();
const pool = require('../db/connection');
const { startOfWeek, endOfWeek, format } = require('date-fns');
const PDFDocument = require('pdfkit');

// Weekly schedule summary report
router.get('/weekly/:weekDate', async (req, res, next) => {
  try {
    const weekDate = new Date(req.params.weekDate);
    const weekStart = startOfWeek(weekDate);
    const weekEnd = endOfWeek(weekDate);

    // Get schedule entries
    const scheduleResult = await pool.query(
      `SELECT se.*, s.name as staff_name, s.tier, c.name as client_name
       FROM schedule_entries se
       JOIN staff s ON se.staff_id = s.id
       JOIN clients c ON se.client_id = c.id
       WHERE se.date >= $1 AND se.date <= $2
       ORDER BY se.date, se.start_time`,
      [weekStart, weekEnd]
    );

    // Organize by date
    const scheduleByDate = {};
    scheduleResult.rows.forEach(entry => {
      if (!scheduleByDate[entry.date]) {
        scheduleByDate[entry.date] = [];
      }
      scheduleByDate[entry.date].push(entry);
    });

    // Organize by client
    const scheduleByClient = {};
    scheduleResult.rows.forEach(entry => {
      if (!scheduleByClient[entry.client_name]) {
        scheduleByClient[entry.client_name] = [];
      }
      scheduleByClient[entry.client_name].push(entry);
    });

    // Calculate metrics
    const metrics = {
      totalEntries: scheduleResult.rows.length,
      totalStaffHours: 0,
      totalODHours: 0,
      staffCount: new Set(),
      clientCount: new Set(),
      staffHours: {},
      odHours: {}
    };

    scheduleResult.rows.forEach(entry => {
      metrics.staffCount.add(entry.staff_name);
      metrics.clientCount.add(entry.client_name);
      metrics.totalStaffHours += entry.scheduled_hours || 0;

      if (!metrics.staffHours[entry.staff_name]) {
        metrics.staffHours[entry.staff_name] = 0;
      }
      metrics.staffHours[entry.staff_name] += entry.scheduled_hours || 0;

      if (entry.role === 'O&D') {
        metrics.totalODHours += entry.net_od_hours || 0;
        if (!metrics.odHours[entry.client_name]) {
          metrics.odHours[entry.client_name] = 0;
        }
        metrics.odHours[entry.client_name] += entry.net_od_hours || 0;
      }
    });

    metrics.staffCount = metrics.staffCount.size;
    metrics.clientCount = metrics.clientCount.size;

    res.json({
      weekStart: format(weekStart, 'YYYY-MM-DD'),
      weekEnd: format(weekEnd, 'YYYY-MM-DD'),
      scheduleByDate,
      scheduleByClient,
      metrics
    });
  } catch (error) {
    next(error);
  }
});

// Generate PDF report
router.post('/pdf/weekly', async (req, res, next) => {
  try {
    const { weekDate } = req.body;

    if (!weekDate) {
      return res.status(400).json({ error: 'weekDate is required' });
    }

    const weekDateObj = new Date(weekDate);
    const weekStart = startOfWeek(weekDateObj);
    const weekEnd = endOfWeek(weekDateObj);

    // Get schedule entries
    const scheduleResult = await pool.query(
      `SELECT se.*, s.name as staff_name, s.tier, c.name as client_name
       FROM schedule_entries se
       JOIN staff s ON se.staff_id = s.id
       JOIN clients c ON se.client_id = c.id
       WHERE se.date >= $1 AND se.date <= $2
       ORDER BY se.date, se.start_time`,
      [weekStart, weekEnd]
    );

    const doc = new PDFDocument();
    const filename = `BTC-R_Schedule_${format(weekStart, 'YYYY-MM-DD')}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    doc.pipe(res);

    // Title
    doc.fontSize(20).font('Helvetica-Bold').text('BTC-R Weekly Schedule Report', { align: 'center' });
    doc.fontSize(12).font('Helvetica').text(
      `Week of ${format(weekStart, 'MMMM d, YYYY')} - ${format(weekEnd, 'MMMM d, YYYY')}`,
      { align: 'center' }
    );
    doc.moveDown();

    // Summary metrics
    const metrics = calculateMetrics(scheduleResult.rows);
    doc.fontSize(11).font('Helvetica-Bold').text('SUMMARY METRICS');
    doc.fontSize(10).font('Helvetica');
    doc.text(`Total Schedule Entries: ${metrics.totalEntries}`);
    doc.text(`Staff Utilized: ${metrics.staffCount}`);
    doc.text(`Clients Covered: ${metrics.clientCount}`);
    doc.text(`Total O&D Hours: ${metrics.totalODHours.toFixed(1)}`);
    doc.moveDown();

    // Daily schedules
    Object.keys(scheduleResult.rows.reduce((acc, e) => { acc[e.date] = true; return acc; }, {})).sort().forEach(date => {
      const dayEntries = scheduleResult.rows.filter(e => e.date === date);

      doc.fontSize(12).font('Helvetica-Bold').text(`${format(new Date(date), 'EEEE, MMMM d, YYYY')}`);
      doc.fontSize(10).font('Helvetica');

      dayEntries.forEach(entry => {
        doc.text(`  ${entry.start_time}-${entry.end_time}: ${entry.staff_name} with ${entry.client_name} (${entry.role})`);
      });

      doc.moveDown(0.3);
    });

    doc.end();
  } catch (error) {
    next(error);
  }
});

// Staff hours summary
router.get('/staff-hours/:weekDate', async (req, res, next) => {
  try {
    const weekDate = new Date(req.params.weekDate);
    const weekStart = startOfWeek(weekDate);
    const weekEnd = endOfWeek(weekDate);

    const result = await pool.query(
      `SELECT se.staff_id, s.name, s.target_weekly_hours,
              SUM(se.scheduled_hours) as total_hours,
              COUNT(*) as entry_count
       FROM schedule_entries se
       JOIN staff s ON se.staff_id = s.id
       WHERE se.date >= $1 AND se.date <= $2
       GROUP BY se.staff_id, s.name, s.target_weekly_hours
       ORDER BY s.name`,
      [weekStart, weekEnd]
    );

    const staffHours = result.rows.map(row => ({
      ...row,
      total_hours: parseFloat(row.total_hours) || 0,
      variance: parseFloat(row.total_hours) - row.target_weekly_hours || 0
    }));

    res.json({
      weekStart: format(weekStart, 'YYYY-MM-DD'),
      weekEnd: format(weekEnd, 'YYYY-MM-DD'),
      staffHours
    });
  } catch (error) {
    next(error);
  }
});

// Client coverage summary
router.get('/client-coverage/:weekDate', async (req, res, next) => {
  try {
    const weekDate = new Date(req.params.weekDate);
    const weekStart = startOfWeek(weekDate);
    const weekEnd = endOfWeek(weekDate);

    const result = await pool.query(
      `SELECT se.client_id, c.name, c.weekly_hour_target, c.od_hours_needed,
              SUM(CASE WHEN se.role = '1v1' THEN se.scheduled_hours ELSE 0 END) as therapy_hours,
              SUM(CASE WHEN se.role = 'O&D' THEN se.net_od_hours ELSE 0 END) as od_hours
       FROM schedule_entries se
       JOIN clients c ON se.client_id = c.id
       WHERE se.date >= $1 AND se.date <= $2
       GROUP BY se.client_id, c.name, c.weekly_hour_target, c.od_hours_needed
       ORDER BY c.name`,
      [weekStart, weekEnd]
    );

    const clientCoverage = result.rows.map(row => ({
      ...row,
      therapy_hours: parseFloat(row.therapy_hours) || 0,
      od_hours: parseFloat(row.od_hours) || 0,
      therapy_target_met: (parseFloat(row.therapy_hours) || 0) >= row.weekly_hour_target,
      od_target_met: (parseFloat(row.od_hours) || 0) >= row.od_hours_needed
    }));

    res.json({
      weekStart: format(weekStart, 'YYYY-MM-DD'),
      weekEnd: format(weekEnd, 'YYYY-MM-DD'),
      clientCoverage
    });
  } catch (error) {
    next(error);
  }
});

function calculateMetrics(entries) {
  const metrics = {
    totalEntries: entries.length,
    totalStaffHours: 0,
    totalODHours: 0,
    staffCount: new Set(),
    clientCount: new Set()
  };

  entries.forEach(entry => {
    metrics.staffCount.add(entry.staff_name);
    metrics.clientCount.add(entry.client_name);
    metrics.totalStaffHours += entry.scheduled_hours || 0;
    if (entry.role === 'O&D') {
      metrics.totalODHours += entry.net_od_hours || 0;
    }
  });

  metrics.staffCount = metrics.staffCount.size;
  metrics.clientCount = metrics.clientCount.size;

  return metrics;
}

module.exports = router;
