const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const { testConnection } = require('./config/db');

// Route imports
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');
const scholarshipRoutes = require('./routes/scholarshipRoutes');
const adminRoutes = require('./routes/adminRoutes');
const healthRoutes = require('./routes/healthRoutes');
const authController = require('./controllers/authController');
const { errorHandler, notFoundHandler } = require('./middleware/errorMiddleware');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS — allow the deployed Vercel frontend via FRONTEND_URL env var
// In production, set FRONTEND_URL=https://your-app.vercel.app
// In development, FRONTEND_URL=http://localhost:3000
const allowedOrigins = [];

if (process.env.FRONTEND_URL) {
  // Support comma-separated list of origins
  process.env.FRONTEND_URL.split(',').forEach(u => {
    const trimmed = u.trim();
    if (trimmed) allowedOrigins.push(trimmed);
  });
}

// Always allow localhost origins in development
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.push('http://localhost:3000');
  allowedOrigins.push('http://localhost:5173');
  allowedOrigins.push('http://127.0.0.1:3000');
  allowedOrigins.push('http://127.0.0.1:5173');
}

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. curl, Postman, mobile apps)
    if (!origin) return callback(null, true);
    
    // In non-production mode, allow any localhost / 127.0.0.1 origin regardless of port
    if (process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }

    if (allowedOrigins.length === 0) {
      return callback(null, true);
    }
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    // Automatically allow any Vercel domain (e.g. your-app.vercel.app, preview branches)
    try {
      const hostname = new URL(origin).hostname;
      if (hostname.endsWith('.vercel.app')) {
        return callback(null, true);
      }
    } catch {}

    const corsErr = new Error(`CORS: Origin ${origin} not allowed`);
    corsErr.statusCode = 403;
    return callback(corsErr);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploads: internal only
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Fail fast with 503 (instead of hanging/500) when Cloud MySQL env vars are not configured
const requireDbConfig = (req, res, next) => {
  const dbConfigured = Boolean(process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME);
  if (!dbConfigured) {
    return res.status(503).json({
      success: false,
      code: 'DB_NOT_CONFIGURED',
      message: 'Cloud database is not configured on this deployment.'
    });
  }
  next();
};

// Health routes (always available even without DB)
app.use('/api', healthRoutes);
app.use('/', healthRoutes);

// API Routes (mounted with /api prefix)
app.use('/api/auth', requireDbConfig, authRoutes);
app.use('/api/student', requireDbConfig, studentRoutes);
app.use('/api/scholarships', requireDbConfig, scholarshipRoutes);
app.use('/api/admin', requireDbConfig, adminRoutes);

// Direct Aliases (mounted without /api prefix for Vercel serverless rewrites)
app.use('/auth', requireDbConfig, authRoutes);
app.use('/student', requireDbConfig, studentRoutes);
app.use('/scholarships', requireDbConfig, scholarshipRoutes);
app.use('/admin', requireDbConfig, adminRoutes);

// Direct register and login aliases
app.post('/api/register', requireDbConfig, authController.register);
app.post('/api/register/', requireDbConfig, authController.register);
app.post('/register', requireDbConfig, authController.register);
app.post('/register/', requireDbConfig, authController.register);
app.post('/api/login', requireDbConfig, authController.login);
app.post('/api/login/', requireDbConfig, authController.login);
app.post('/login', requireDbConfig, authController.login);
app.post('/login/', requireDbConfig, authController.login);

// Root route welcome message
app.get('/', (req, res) => {
  res.json({
    app: 'SCHOLARO - Eligible Scholarship Finder API',
    status: 'Active',
    healthCheck: '/api/health'
  });
});

// 404 & Global Error Handling Middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Start server — bind to 0.0.0.0 for Render/cloud compatibility
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', async () => {
    console.log(`🚀 SCHOLARO Backend running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    console.log(`👉 Health Check: /api/health`);
    console.log(`🌐 Allowed CORS Origins: ${allowedOrigins.length > 0 ? allowedOrigins.join(', ') : 'All (no FRONTEND_URL set)'}`);

    // Test Database Connection
    await testConnection();
  });
}

module.exports = app;
