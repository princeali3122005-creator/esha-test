import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Route Imports
import authRoutes from './routes/auth.js';
import videoRoutes from './routes/videos.js';
import paymentRoutes from './routes/payments.js';
import adminRoutes from './routes/admin.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Resolve __dirname in ES module scope
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads folder exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Global Middlewares
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Express raw body is only needed for stripe webhooks, other routes use JSON
app.use((req, res, next) => {
  if (req.originalUrl === '/api/payments/webhook') {
    next();
  } else {
    express.json()(req, res, next);
  }
});

// Serve uploaded image assets statically
app.use('/uploads', express.static(uploadDir));

// Route Bindings
app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    apiMode: process.env.API_MODE || 'MOCK'
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Express global error:', err.stack || err);
  res.status(500).json({ error: err.message || 'Internal server error occurred' });
});

// Start Express Listener
app.listen(PORT, () => {
  console.log(`========================================`);
  console.log(`🚀 AI Video Generator Backend running!`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`🛠️  Mode: ${process.env.API_MODE || 'MOCK'}`);
  console.log(`========================================`);
});
