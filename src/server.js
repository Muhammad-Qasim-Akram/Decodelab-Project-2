const express = require('express');
const userRoutes = require('./routes/users');
const { STATUS_CODES } = require('./utils/statusCodes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('X-Powered-By', 'Decodelab API');
  next();
});

app.get('/health', (req, res) => {
  res.status(STATUS_CODES.OK).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use('/api/users', userRoutes);

app.use((req, res) => {
  res.status(STATUS_CODES.NOT_FOUND).json({
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found`,
    code: 'ROUTE_NOT_FOUND',
  });
});

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(STATUS_CODES.INTERNAL_SERVER_ERROR).json({
    error: 'Internal server error',
    message: 'An unexpected error occurred',
    code: 'SERVER_ERROR',
  });
});

const server = app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`API endpoints: http://localhost:${PORT}/api/users`);
});

module.exports = { app, server };