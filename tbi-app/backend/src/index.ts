import express, { Request, Response } from 'express';
import cors from 'cors';
import { config } from './config';
import { errorHandler } from './middleware/errorHandler';

const app = express();

// Enable CORS for mobile and web admin
app.use(
  cors({
    origin: config.corsOrigin === '*' ? true : config.corsOrigin,
    credentials: true,
  })
);

app.use(express.json());

// Simulated prototype network delay for realistic UX testing (skipped during tests)
if (config.mockApiDelayMs > 0 && process.env.NODE_ENV !== 'test') {
  app.use((req, res, next) => {
    // Skip artificial delay for health checks
    if (req.path === '/health') return next();
    setTimeout(next, config.mockApiDelayMs);
  });
}


// Basic request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

import router from './routes';
import { LiveLocationService } from './services/liveLocationService';

// Initialize seed active visits and mock locations
LiveLocationService.initSeeds();

// Root status
app.get('/info', (req: Request, res: Response) => {
  res.json({
    name: 'Time Bank of India (TBI) Prototype API',
    status: 'running',
    version: '1.0.0',
    health: '/health',
  });
});

app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    port: config.port,
    environment: config.nodeEnv,
    mockMode: true,
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api', router);
app.use('/', router);


// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Cannot ${req.method} ${req.originalUrl}`,
      statusCode: 404,
      timestamp: new Date().toISOString(),
    },
  });
});

// Global error handler
app.use(errorHandler);

let server: ReturnType<typeof app.listen> | undefined;

if (process.env.NODE_ENV !== 'test') {
  server = app.listen(config.port, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(`  TBI Backend Prototype running on port ${config.port}`);
    console.log(`  Local URL:   http://localhost:${config.port}`);
    console.log(`  Health Check: http://localhost:${config.port}/health`);
    console.log(`=======================================================`);
  });
}

export { app, server };

