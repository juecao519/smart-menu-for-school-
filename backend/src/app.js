const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const { initializeDatabase } = require('./db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const hallRoutes = require('./routes/halls');
const menuRoutes = require('./routes/menu');
const dailyMenuRoutes = require('./routes/dailyMenu');
const orderRoutes = require('./routes/orders');
const feedbackRoutes = require('./routes/feedback');

initializeDatabase();

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/halls', hallRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/daily-menu', dailyMenuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/feedback', feedbackRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use(errorHandler);

module.exports = app;





