const dns = require('dns');

// Fix for Windows / ISP DNS blocking MongoDB Atlas SRV and host resolution (skip on Vercel serverless)
if (!process.env.VERCEL) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
    if (dns.setDefaultResultOrder) {
      dns.setDefaultResultOrder('ipv4first');
    }
  } catch (e) { }

  // Hook dns.lookup so that MongoDB Atlas shard connections resolve through 8.8.8.8 even when Windows getaddrinfo fails
  const originalLookup = dns.lookup;
  const atlasResolver = new dns.Resolver();
  try {
    atlasResolver.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
  } catch (e) { }

  dns.lookup = function (hostname, options, callback) {
    if (typeof options === 'function') {
      callback = options;
      options = {};
    }
    if (hostname && typeof hostname === 'string' && (hostname.includes('mongodb.net') || hostname.includes('cwpvxt8'))) {
      atlasResolver.resolve4(hostname, (err, addresses) => {
        if (!err && addresses && addresses.length > 0) {
          if (options && options.all) {
            return callback(null, addresses.map((a) => ({ address: a, family: 4 })));
          }
          return callback(null, addresses[0], 4);
        }
        return originalLookup.call(dns, hostname, options, callback);
      });
    } else {
      return originalLookup.call(dns, hostname, options, callback);
    }
  };
}

const express = require('express');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
const cors = require('cors');
const morgan = require('morgan');

// Load environment variables from server directory
dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = require('./src/config/db');
const { errorHandler, notFound } = require('./src/middlewares/errorHandler');
const { initCronJobs } = require('./src/jobs/recurringTaskJob');
const { setupSwagger } = require('./src/config/swagger');

// Route imports for Task Management Module
const authRoutes = require('./src/routes/authRoutes');
const taskRoutes = require('./src/routes/taskRoutes');
const frequencyRoutes = require('./src/routes/frequencyRoutes');
const holidayRoutes = require('./src/routes/holidayRoutes');
const weeklyOffRoutes = require('./src/routes/weeklyOffRoutes');
const doerScoreRoutes = require('./src/routes/doerScoreRoutes');
const reportRoutes = require('./src/routes/reportRoutes');
const settingsRoutes = require('./src/routes/settingsRoutes');
const userRoutes = require('./src/routes/userRoutes');
const notificationRoutes = require('./src/routes/notificationRoutes');
const departmentRoutes = require('./src/routes/departmentRoutes');
const designationRoutes = require('./src/routes/designationRoutes');
const roleRoutes = require('./src/routes/roleRoutes');
const plantMasterRoutes = require('./src/routes/plantMasterRoutes');
const customerRoutes = require('./src/routes/customerRoutes');
const cityRoutes = require('./src/routes/cityRoutes');
const registrationRequestRoutes = require('./src/routes/registrationRequestRoutes');
const companyRoutes = require('./src/routes/companyRoutes');
const renewalRequestRoutes = require('./src/routes/renewalRequestRoutes');

// CRM Module Routes (Standalone - from Niltone)
const {
  crmRouter,
  leadRoutes,
  followUpRoutes,
  communicationRoutes,
  quotationRoutes,
  salesOrderRoutes,
  sampleRoutes,
  orderRoutes,
  invoicePaymentRoutes,
  qualityServiceTicketRoutes,
  materialRejectRoutes,
  historyRoutes,
  masterRoutes,
  crmReportRoutes,
  migrationRoutes,
} = require('./src/routes/crm');

// Process safety handlers - prevent crash on unhandled async/tenant connection drops
process.on('unhandledRejection', (reason) => {
  console.warn('[Process] Caught unhandled rejection:', reason?.message || reason);
});
process.on('uncaughtException', (err) => {
  console.warn('[Process] Caught uncaught exception:', err.message);
});

// Connect to MongoDB (non-blocking at startup; serverless middleware also awaits connection per request)
const mongoose = require('mongoose');
connectDB().catch((err) => {
  console.error('[DB Init] Initial MongoDB connection error:', err.message);
});

const app = express();

// Ensure MongoDB connection is established on serverless request invocations
app.use(async (req, res, next) => {
  if (req.path === '/api' || req.path === '/api/health' || req.path.startsWith('/api/docs')) {
    return next();
  }
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectDB();
    } catch (e) {
      console.error('[DB Middleware] MongoDB connection error:', e.message);
    }
    if (mongoose.connection.readyState !== 1 && (req.path.startsWith('/api') || req.path.startsWith('/auth'))) {
      return res.status(503).json({
        success: false,
        message: process.env.MONGO_URI
          ? 'Database connection failed. Please try again shortly.'
          : 'Database is not configured (MONGO_URI environment variable is missing on Vercel).',
      });
    }
  }
  next();
});

// Middlewares (allow up to 50mb for high-res camera captures in Base64 / multipart)
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-company-id', 'X-Requested-With'],
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Ensure directories exist (skip/ignore on read-only serverless filesystems like Vercel)
const publicPath = path.join(__dirname, 'public');
const uploadsPath = process.env.VERCEL ? '/tmp/uploads' : path.join(__dirname, 'uploads');
const taskProofPath = path.join(uploadsPath, 'task-proof');
  try {
    if (!fs.existsSync(publicPath)) {
      fs.mkdirSync(publicPath, { recursive: true });
    }
    if (!fs.existsSync(uploadsPath)) {
      fs.mkdirSync(uploadsPath, { recursive: true });
    }
    if (!fs.existsSync(taskProofPath)) {
      fs.mkdirSync(taskProofPath, { recursive: true });
    }
  } catch (e) {
    console.warn('[Server] Skipping local directory creation on read-only filesystem:', e.message);
  }

  // Serve static public folder (frontend assets and SPA files)
  app.use(express.static(publicPath));
  app.use('/public', express.static(publicPath));

  // Serve uploaded proof files statically
  app.use('/uploads', express.static(uploadsPath));

  // Universal viewer / redirector for Cloudinary PDFs and documents
  app.get('/api/view-file', (req, res) => {
    const fileUrl = req.query.url;
    if (!fileUrl) {
      return res.status(400).json({ success: false, message: 'url query parameter is required' });
    }
    const { resolvePdfUrl } = require('./src/config/cloudinary');
    const deliverableUrl = resolvePdfUrl(fileUrl);
    return res.redirect(deliverableUrl);
  });

  // Swagger API Documentation UI (/api/docs)
  setupSwagger(app);

  // Root API Information endpoint
  app.get('/api', (req, res) => {
    res.json({
      success: true,
      name: 'NEXTONE - Task Management System API',
      status: 'ONLINE',
      version: '1.0.0',
      documentation: '/api/docs',
      endpoints: {
        health: '/api/health',
        swaggerDocs: '/api/docs',
        auth: '/api/auth',
        users: '/api/users',
        departments: '/api/departments',
        designations: '/api/designations',
        roles: '/api/roles',
        tasks: '/api/tasks',
        taskFrequency: '/api/task-frequency',
        holidays: '/api/holidays',
        weeklyOff: '/api/weekly-off',
        doerScore: '/api/doer-score',
        reports: '/api/reports',
        taskSettings: '/api/task-settings',
        notifications: '/api/notifications',
        plantMaster: '/api/plant-master',
        customers: '/api/customers',
        cities: '/api/cities',
        registrationRequests: '/api/registration-requests',
      },
      timestamp: new Date().toISOString(),
    });
  });

  // Health check API
  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      status: 'ONLINE',
      message: 'NEXTONE Task Management Module Backend is running smoothly',
      documentation: '/api/docs',
      timestamp: new Date().toISOString(),
    });
  });

  // Mount Routes
  app.use('/api/auth', authRoutes);
  app.use('/auth', authRoutes);
  app.use('/', authRoutes); // Allows POST /forgot-password, /verify-reset-otp, /reset-password directly at root
  app.use('/api/companies', companyRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/departments', departmentRoutes);
  app.use('/api/designations', designationRoutes);
  app.use('/api/roles', roleRoutes);
  app.use('/api/role-master', roleRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/task-frequency', frequencyRoutes);
  app.use('/api/holidays', holidayRoutes);
  app.use('/api/weekly-off', weeklyOffRoutes);
  app.use('/api/doer-score', doerScoreRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/task-settings', settingsRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/plant-master', plantMasterRoutes);
  app.use('/api/customers', customerRoutes);
  app.use('/api/cities', cityRoutes);
  app.use('/api/city-master', cityRoutes);
  app.use('/api/registration-requests', registrationRequestRoutes);
  app.use('/api/approvals', registrationRequestRoutes);
  app.use('/api/renewal-requests', renewalRequestRoutes);
  app.use('/api/company-renewals', renewalRequestRoutes);

  // Mount CRM Module Standalone Routes
  app.use('/api/crm', crmRouter);
  app.use('/api/leads', leadRoutes);
  app.use('/api/followups', followUpRoutes);
  app.use('/api/communications', communicationRoutes);
  app.use('/api/quotations', quotationRoutes);
  app.use('/api/sales-orders', salesOrderRoutes);
  app.use('/api/samples', sampleRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api', invoicePaymentRoutes);
  app.use('/api', qualityServiceTicketRoutes);
  app.use('/api/material-rejections', materialRejectRoutes);
  app.use('/api', historyRoutes);
  app.use('/api', masterRoutes);
  app.use('/api', migrationRoutes);
  app.use('/api/crm-reports', crmReportRoutes);

  // Catch 404 for undefined API routes
  app.use('/api/*', notFound);

  // Serve frontend SPA index.html for all non-API client routes (prevents "Cannot GET /login" on browser refresh)
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/qr')) {
      return next();
    }
    const indexPath = path.join(publicPath, 'index.html');
    if (fs.existsSync(indexPath)) {
      return res.sendFile(indexPath);
    }
    if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
      return res.status(200).json({
        success: true,
        name: 'NEXTONE - Task Management System API',
        status: 'ONLINE',
        documentation: '/api/docs',
        health: '/api/health',
      });
    }
    // In development, automatically redirect frontend browser routes to Vite dev server (port 5173)
    return res.redirect(`http://localhost:5173${req.originalUrl}`);
  });

  // Global Error Handler
  app.use(errorHandler);

  // Initialize Background Automation Cron Jobs only in persistent server mode (not Vercel serverless)
  if (!process.env.VERCEL) {
    initCronJobs();
  }

  const PORT = process.env.PORT || 5001;
  let server;

    // Start server if run directly (not in test or Vercel serverless)
    if (!process.env.VERCEL && (process.env.NODE_ENV !== 'test' || require.main === module)) {
      server = app.listen(PORT, () => {
        console.log(`[NEXTONE Server] Task Management Backend running on port ${PORT}`);
        console.log(`[NEXTONE Server] Swagger Docs: http://localhost:${PORT}/api/docs`);
        const { verifySmtpConnection } = require('./src/services/emailService');
        verifySmtpConnection().catch(() => { });
      });
    }

    const handleVercelRequest = (req, res) => {
      if (req.url && (req.url.includes('__vercel_path=') || req.url.includes('__vercel_prefix='))) {
        const parsed = new URL(req.url, 'http://localhost');
        const prefix = parsed.searchParams.get('__vercel_prefix');
        const subPath = parsed.searchParams.get('__vercel_path') || '';
        parsed.searchParams.delete('__vercel_prefix');
        parsed.searchParams.delete('__vercel_path');
        const qs = parsed.searchParams.toString();
        const basePrefix = prefix === null ? '/api' : prefix ? `/${prefix}` : '';
        const cleanSubPath = subPath.replace(/^\/+/, '');
        const targetPath = `${basePrefix}${cleanSubPath ? `/${cleanSubPath}` : ''}` || '/';
        req.url = `${targetPath}${qs ? `?${qs}` : ''}`;
      } else if (req.url === '/api/index.js' || req.url === '/api/index') {
        req.url = '/api';
      }
      return app(req, res);
    };

    module.exports = { app, server, handleVercelRequest };
