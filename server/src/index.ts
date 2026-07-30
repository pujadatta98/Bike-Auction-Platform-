import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import { logger } from './utils/logger';
import { initSocketServer } from './services/socketService';
import { startLifecycleScheduler, stopLifecycleScheduler } from './services/lifecycleService';
import { metricsService } from './services/metricsService';
import authRoutes from './routes/authRoutes';
import auctionRoutes from './routes/auctionRoutes';
import adminRoutes from './routes/adminRoutes';
import healthRoutes from './routes/healthRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Request metrics & logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    metricsService.recordRequest(res.statusCode);
    logger.info({
      method: req.method,
      url: req.url,
      status: res.statusCode,
      durationMs: duration,
    });
  });
  next();
});

// Route mounts
app.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'ApexBids API',
    status: 'online',
    health: '/health',
    endpoints: {
      health: '/health',
      auth: '/api/auth',
      auctions: '/api/auctions',
      admin: '/api/admin',
    },
  });
});

app.use('/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api', auctionRoutes);
app.use('/api/admin', adminRoutes);

// 404 Handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error({ err }, 'Unhandled API Error:');
  res.status(500).json({ error: err.message || 'Internal server error' });
});

const server = http.createServer(app);

// Initialize Socket.io
initSocketServer(server);

// Start Lifecycle Scheduler & Listen if not in test environment
if (process.env.NODE_ENV !== 'test') {
  startLifecycleScheduler();

  server.listen(PORT, () => {
    logger.info(`🔥 ApexBids Server running on http://localhost:${PORT}`);
  });
}

// Graceful Shutdown
const shutdown = () => {
  logger.info('Shutting down server gracefully...');
  stopLifecycleScheduler();
  server.close(() => {
    logger.info('HTTP & WebSocket server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export { app, server };
