import { Router, Request, Response } from 'express';
import { AuctionService } from '../services/auctionService';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth';
import { prisma } from '../db/prisma';
import { z } from 'zod';

const router = Router();

const placeBidSchema = z.object({
  amount: z.number().positive(),
});

// List auctions with optional filters
router.get('/auctions', async (req: Request, res: Response) => {
  try {
    const { status, search, make } = req.query;
    const auctions = await AuctionService.getAuctions({
      status: status as string,
      search: search as string,
      make: make as string,
    });
    return res.json({ auctions });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to fetch auctions' });
  }
});

// Get single auction detail
router.get('/auctions/:id', async (req: Request, res: Response) => {
  try {
    const auction = await AuctionService.getAuctionById(req.params.id);
    if (!auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }
    return res.json({ auction });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to fetch auction details' });
  }
});

// Place bid on an auction
router.post('/auctions/:id/bid', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { amount } = placeBidSchema.parse(req.body);
    const buyerId = req.user!.id;
    const ipAddress = req.ip;

    const result = await AuctionService.placeBid({
      auctionId: req.params.id,
      buyerId,
      amount,
      ipAddress,
    });

    return res.status(201).json({
      message: result.isSnipeExtended
        ? 'Bid placed successfully! Anti-sniping protection extended the auction by 2 minutes.'
        : 'Bid placed successfully!',
      bid: result.bid,
      auction: result.auction,
      isSnipeExtended: result.isSnipeExtended,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Failed to place bid' });
  }
});

// Toggle watchlist status for an auction
router.post('/auctions/:id/watchlist', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const result = await AuctionService.toggleWatchlist(userId, req.params.id);
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to update watchlist' });
  }
});

// User Bidding History
router.get('/user/bids', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const bids = await prisma.bid.findMany({
      where: { buyerId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        auction: {
          select: { id: true, title: true, imageUrl: true, status: true, currentPrice: true, endTime: true },
        },
      },
    });
    return res.json({ bids });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch user bidding history' });
  }
});

// User Watchlist
router.get('/user/watchlist', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const watchlists = await prisma.watchlist.findMany({
      where: { userId },
      include: {
        auction: {
          include: {
            winner: { select: { id: true, name: true } },
            _count: { select: { bids: true } },
          },
        },
      },
    });
    return res.json({ watchlists });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch watchlist' });
  }
});

// User Dashboard summary
router.get('/user/dashboard', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    
    // User profile with updated balance
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, balance: true },
    });

    // Bids placed by user
    const userBids = await prisma.bid.findMany({
      where: { buyerId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        auction: true,
      },
    });

    // Auctions won by user
    const wonAuctions = await prisma.auction.findMany({
      where: { winnerId: userId, status: 'ENDED' },
    });

    // Watchlist
    const watchlist = await prisma.watchlist.findMany({
      where: { userId },
      include: { auction: true },
    });

    return res.json({
      user,
      activeBidsCount: new Set(userBids.filter(b => b.auction.status === 'LIVE').map(b => b.auctionId)).size,
      wonAuctions,
      watchlist,
      recentBids: userBids.slice(0, 10),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch user dashboard data' });
  }
});

export default router;
