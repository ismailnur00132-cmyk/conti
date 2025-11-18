const express = require('express');
const cors = require('cors');
require('dotenv').config();

const staffRoutes = require('./routes/staff');
const clientRoutes = require('./routes/clients');
const scheduleRoutes = require('./routes/schedule');
const validationRoutes = require('./routes/validation');
const reportRoutes = require('./routes/reports');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/staff', staffRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/validation', validationRoutes);
app.use('/api/reports', reportRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    details: err.details || null
  });
});

app.listen(PORT, () => {
  console.log(`BTC-R Scheduling Server running on port ${PORT}`);
});

module.exports = app;
