const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./server/config/db');
const errorHandler = require('./server/middleware/errorHandler');
const { pingDatabase, startKeepAliveWorker, getKeepAliveStats } = require('./server/workers/keepAliveWorker');

// Initialize Express App
const app = express();

// Initial DB connection attempt
connectDB().catch(err => console.warn('[MongoDB Initial Setup Warning]:', err.message));

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request Logging in Development
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Health Check API (immediate response, includes DB connection state)
app.get('/api/health', (req, res) => {
  const mongoose = require('mongoose');
  res.status(200).json({
    status: 'OK',
    app: 'TechPrep AI',
    version: '1.1.1',
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'connecting_or_disconnected',
    timestamp: new Date().toISOString()
  });
});

// Ensure database is connected before handling API routes (critical for Vercel serverless cold-starts)
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('[API Serverless DB Connection Error]:', err.message);
    res.status(503).json({
      success: false,
      message: 'Database connection failed. Please ensure MongoDB Atlas network access allows 0.0.0.0/0.',
      error: err.message
    });
  }
});

// Keep-Alive & Heartbeat API - Ensures MongoDB Atlas never sleeps or idles
app.all('/api/keepalive', async (req, res) => {
  try {
    const result = await pingDatabase();
    const statusCode = result.success ? 200 : 503;
    res.status(statusCode).json({
      ...result,
      workerStats: getKeepAliveStats()
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      message: 'Keep-alive ping failed',
      error: err.message,
      timestamp: new Date().toISOString()
    });
  }
});

// REST API Routes
app.use('/api/auth', require('./server/routes/authRoutes'));
app.use('/api/quizzes', require('./server/routes/quizRoutes'));
app.use('/api/placements', require('./server/routes/placementRoutes'));
app.use('/api/resumes', require('./server/routes/resumeRoutes'));
app.use('/api/dsa', require('./server/routes/dsaRoutes'));
app.use('/api/planner', require('./server/routes/plannerRoutes'));
app.use('/api/admin', require('./server/routes/adminRoutes'));
app.use('/api/interviews', require('./server/routes/interviewRoutes'));

// Static Frontend Hosting (Serving built React SPA from frontend/dist)
const fs = require('fs');
const frontendDistPath = path.join(__dirname, '../frontend/dist');
const frontendLegacyPath = path.join(__dirname, '../frontend');
const staticRoot = fs.existsSync(frontendDistPath) ? frontendDistPath : frontendLegacyPath;
app.use(express.static(staticRoot));

// 404 Handler for undefined API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ success: false, message: `API endpoint ${req.originalUrl} not found` });
});

// SPA Fallback: serve index.html for client-side React routes
app.get('*', (req, res) => {
  const indexFile = path.join(staticRoot, 'index.html');
  if (fs.existsSync(indexFile)) {
    return res.sendFile(indexFile);
  }
  return res.status(404).send('Frontend build not found. Run npm --prefix frontend run build.');
});

// Central Error Handling Middleware
app.use(errorHandler);

// Start HTTP Server (when running directly or in standalone dev/prod, not on Vercel serverless)
const PORT = process.env.PORT || 5000;
if (!process.env.VERCEL) {
  const server = app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(` TechPrep AI MERN Server running on port ${PORT}`);
    console.log(` Web Frontend: http://localhost:${PORT}`);
    console.log(` REST API:     http://localhost:${PORT}/api/health`);
    console.log(` Keep-Alive:   http://localhost:${PORT}/api/keepalive`);
    console.log(` Mode:         ${process.env.NODE_ENV || 'development'}`);
    console.log(`====================================================`);
  });

  // Start background MongoDB Atlas keep-alive worker
  startKeepAliveWorker(parseInt(process.env.KEEP_ALIVE_INTERVAL_MS, 10) || 240000);

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (err, promise) => {
    console.error(`[Unhandled Server Rejection]: ${err.message}`);
  });
}

module.exports = app;
