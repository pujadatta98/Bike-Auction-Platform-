import { Router, Request, Response } from 'express';
import { prisma } from '../db/prisma';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  let dbStatus = 'UP';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (err) {
    dbStatus = 'DOWN';
  }

  const isHealthy = dbStatus === 'UP';
  const statusCode = isHealthy ? 200 : 503;

  return res.status(statusCode).json({
    status: isHealthy ? 'OK' : 'DEGRADED',
    timestamp: new Date().toISOString(),
    services: {
      api: 'UP',
      database: dbStatus,
    },
  });
});

router.get('/live', (req: Request, res: Response) => {
  return res.status(200).json({ status: 'ALIVE' });
});

router.get('/ready', async (req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.status(200).json({ status: 'READY' });
  } catch (err) {
    return res.status(503).json({ status: 'NOT_READY', error: 'Database connection failed' });
  }
});

export default router;
