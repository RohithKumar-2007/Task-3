// server.js
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import helmet from 'helmet';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import taskRouter from './src/routes/taskRoutes.js';
import { securityHeaders } from './src/middleware/security.js';
import { errorHandler } from './src/middleware/errorHandler.js';
import swaggerSpec from './src/utils/swagger.js';

import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ■■ Middleware Pipeline (ORDER MATTERS) ■■■■■■■■■■■■■■■■■■■■■■■
app.use(helmet({
  contentSecurityPolicy: false
})); // Security headers first
app.use(express.static(path.join(__dirname, 'public'))); // Serve frontend files statically
app.use(cors()); // Cross-origin support
app.use(morgan('dev')); // Request logging
app.use(express.json()); // Parse JSON bodies
app.use(securityHeaders); // Custom security headers

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minute window
  max: 100, // 100 req / IP / window
  message: { error: 'Too many requests, slow down.' },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});
app.use('/api/', limiter);

// ■■ Swagger Documentation (Bonus) ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ■■ Routes ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■
app.use('/api/tasks', taskRouter);

// ■■ Health Check ■■■■■■■■■■■■■■■■■■■■■■■../src/routes/taskRoutes.js
app.get('/health', (req, res) =>
  res.status(200).json({ status: 'ok', uptime: process.uptime() })
);

// Catch-all route for unmatched paths (404)
app.use((req, res, next) => {
  const err = new Error('Resource not found');
  err.status = 404;
  next(err);
});

// ■■ Global Error Handler (must be LAST) ■■■■■■■■■■■■■■■■■■■■■■
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`TaskFlow API running on http://localhost:${PORT}`);
  console.log(`API Docs available at http://localhost:${PORT}/api-docs`);
});
