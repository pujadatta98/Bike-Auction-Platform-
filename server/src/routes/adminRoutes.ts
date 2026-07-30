import { Router, Response } from 'express';
import { prisma } from '../db/prisma';
import { authenticateToken, requireAdmin, AuthenticatedRequest } from '../middleware/auth';
import { metricsService } from '../services/metricsService';
import { emitAuctionStatusChanged, emitTimerExtended } from '../services/socketService';
import { z } from 'zod';

const router = Router();

// Protect all admin routes with authentication + admin role requirement
router.use(authenticateToken as any, requireAdmin as any);

const createAuctionSchema = z.object({
  title: z.string().min(3),
  make: z.string().min(2),
  model: z.string().min(1),
  year: z.number().int().min(1900).max(2030),
  engineCc: z.number().int().positive(),
  mileage: z.number().int().nonnegative(),
  conditionScore: z.number().min(1).max(10).default(9.0),
  vin: z.string().optional(),
  description: z.string().min(10),
  imageUrl: z.string().url(),
  imagesJson: z.string().optional().default('[]'),
  startingPrice: z.number().positive(),
  reservePrice: z.number().positive(),
  minBidIncrement: z.number().positive().default(100.0),
  durationMinutes: z.number().positive().default(60), // Duration in minutes from now or custom startTime
  startTime: z.string().optional(),
});

/**
 * Create a new Auction
 */
router.post('/auctions', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createAuctionSchema.parse(req.body);
    const start = data.startTime ? new Date(data.startTime) : new Date();
    const end = new Date(start.getTime() + data.durationMinutes * 60 * 1000);
    const status = start <= new Date() ? 'LIVE' : 'SCHEDULED';

    const auction = await prisma.auction.create({
      data: {
        title: data.title,
        make: data.make,
        model: data.model,
        year: data.year,
        engineCc: data.engineCc,
        mileage: data.mileage,
        conditionScore: data.conditionScore,
        vin: data.vin,
        description: data.description,
        imageUrl: data.imageUrl,
        imagesJson: data.imagesJson || JSON.stringify([data.imageUrl]),
        startingPrice: data.startingPrice,
        currentPrice: data.startingPrice,
        reservePrice: data.reservePrice,
        minBidIncrement: data.minBidIncrement,
        status,
        startTime: start,
        endTime: end,
        isReserveMet: false,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: 'AUCTION_CREATED',
        entityType: 'AUCTION',
        entityId: auction.id,
        actorId: req.user!.id,
        detailsJson: JSON.stringify({ title: auction.title, startingPrice: auction.startingPrice, status }),
      },
    });

    emitAuctionStatusChanged(auction.id, status);

    return res.status(201).json({ message: 'Auction created successfully', auction });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Failed to create auction' });
  }
});

/**
 * Admin override auction state: START, PAUSE, EXTEND_5M, END_NOW, CANCEL
 */
router.post('/auctions/:id/override', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { action } = req.body; // 'START' | 'PAUSE' | 'EXTEND_5M' | 'END_NOW' | 'CANCEL'
    const auctionId = req.params.id;

    const auction = await prisma.auction.findUnique({ where: { id: auctionId } });
    if (!auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }

    let updateData: any = {};
    const now = new Date();

    switch (action) {
      case 'START':
        updateData = { status: 'LIVE', startTime: now };
        break;
      case 'PAUSE':
        updateData = { status: 'SCHEDULED' };
        break;
      case 'EXTEND_5M':
        const currentEnd = new Date(Math.max(auction.endTime.getTime(), now.getTime()));
        const newEnd = new Date(currentEnd.getTime() + 5 * 60 * 1000);
        updateData = { endTime: newEnd, antiSnipeExtensionsCount: auction.antiSnipeExtensionsCount + 1 };
        emitTimerExtended(auctionId, {
          newEndTime: newEnd,
          extensionsCount: auction.antiSnipeExtensionsCount + 1,
          message: 'Admin extended auction timer by 5 minutes.',
        });
        break;
      case 'END_NOW':
        updateData = { status: 'ENDED', endTime: now };
        break;
      case 'CANCEL':
        updateData = { status: 'CANCELLED' };
        break;
      default:
        return res.status(400).json({ error: 'Invalid admin override action' });
    }

    const updated = await prisma.auction.update({
      where: { id: auctionId },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        action: `ADMIN_OVERRIDE_${action}`,
        entityType: 'AUCTION',
        entityId: auctionId,
        actorId: req.user!.id,
        detailsJson: JSON.stringify({ action, previousStatus: auction.status, newStatus: updated.status }),
      },
    });

    emitAuctionStatusChanged(auctionId, updated.status);

    return res.json({ message: `Auction action ${action} executed successfully`, auction: updated });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to execute override action' });
  }
});

/**
 * System Observability Metrics endpoint
 */
router.get('/metrics', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const liveMetrics = metricsService.getMetrics();
    const liveAuctionsCount = await prisma.auction.count({ where: { status: 'LIVE' } });
    const totalAuctionsCount = await prisma.auction.count();
    const totalUsersCount = await prisma.user.count();

    return res.json({
      metrics: {
        ...liveMetrics,
        liveAuctionsCount,
        totalAuctionsCount,
        totalUsersCount,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

/**
 * Audit Logs endpoint
 */
router.get('/audit-logs', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        actor: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });
    return res.json({ logs });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

export default router;
