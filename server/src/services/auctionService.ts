import { prisma } from '../db/prisma';
import { auctionLock } from '../utils/lock';
import { metricsService } from './metricsService';
import { logger } from '../utils/logger';
import { emitBidPlaced, emitTimerExtended } from './socketService';

export interface PlaceBidParams {
  auctionId: string;
  buyerId: string;
  amount: number;
  ipAddress?: string;
}

export class AuctionService {
  /**
   * Place a bid atomically with mutex locking to handle high concurrency
   */
  static async placeBid({ auctionId, buyerId, amount, ipAddress }: PlaceBidParams) {
    const releaseLock = await auctionLock.acquire(auctionId);

    try {
      // Fetch auction & buyer in single transaction read
      const auction = await prisma.auction.findUnique({
        where: { id: auctionId },
        include: {
          bids: {
            orderBy: { amount: 'desc' },
            take: 1,
          },
        },
      });

      if (!auction) {
        throw new Error('Auction not found');
      }

      if (auction.status !== 'LIVE') {
        throw new Error(`Auction is not live. Current status: ${auction.status}`);
      }

      const now = new Date();
      if (now > auction.endTime) {
        // Auction expired, auto-end it
        await prisma.auction.update({
          where: { id: auctionId },
          data: { status: 'ENDED' },
        });
        throw new Error('Auction has expired and is now closed for bidding');
      }

      const buyer = await prisma.user.findUnique({
        where: { id: buyerId },
      });

      if (!buyer) {
        throw new Error('Buyer user account not found');
      }

      if (buyer.balance < amount) {
        throw new Error(`Insufficient wallet credit. Available: $${buyer.balance.toLocaleString()}, Required: $${amount.toLocaleString()}`);
      }

      // Check minimum valid bid
      const highestBid = auction.bids[0]?.amount || auction.startingPrice;
      const minRequired = auction.bids.length === 0 ? auction.startingPrice : highestBid + auction.minBidIncrement;

      if (amount < minRequired) {
        throw new Error(
          `Bid amount must be at least $${minRequired.toLocaleString()} (minimum increment of $${auction.minBidIncrement.toLocaleString()})`
        );
      }

      // Anti-sniping check: if remaining time <= 2 minutes (120,000 ms), extend by 2 minutes
      const remainingMs = auction.endTime.getTime() - now.getTime();
      let extendedEndTime: Date | null = null;
      let isSnipeExtended = false;

      if (remainingMs > 0 && remainingMs <= 2 * 60 * 1000) {
        extendedEndTime = new Date(auction.endTime.getTime() + 2 * 60 * 1000);
        isSnipeExtended = true;
      }

      const isReserveMet = amount >= auction.reservePrice || auction.isReserveMet;
      const newEndTime = extendedEndTime || auction.endTime;
      const newExtensionCount = isSnipeExtended ? auction.antiSnipeExtensionsCount + 1 : auction.antiSnipeExtensionsCount;

      // Atomic DB transaction
      const [newBid, updatedAuction] = await prisma.$transaction([
        prisma.bid.create({
          data: {
            auctionId,
            buyerId,
            amount,
          },
          include: {
            buyer: {
              select: { id: true, name: true, email: true },
            },
          },
        }),
        prisma.auction.update({
          where: { id: auctionId },
          data: {
            currentPrice: amount,
            isReserveMet,
            winnerId: buyerId,
            endTime: newEndTime,
            antiSnipeExtensionsCount: newExtensionCount,
          },
          include: {
            winner: {
              select: { id: true, name: true },
            },
          },
        }),
        prisma.auditLog.create({
          data: {
            action: 'BID_PLACED',
            entityType: 'BID',
            entityId: auctionId,
            actorId: buyerId,
            ipAddress,
            detailsJson: JSON.stringify({
              amount,
              isSnipeExtended,
              newEndTime: newEndTime.toISOString(),
              reserveMet: isReserveMet,
            }),
          },
        }),
      ]);

      // Metrics & Logging
      metricsService.incrementBids();
      logger.info(
        `Bid placed: User ${buyer.name} ($${amount}) on Auction ${auction.title} (${auctionId}). Snipe extension: ${isSnipeExtended}`
      );

      // Broadcast Socket events
      emitBidPlaced(auctionId, {
        bid: newBid,
        currentPrice: updatedAuction.currentPrice,
        isReserveMet: updatedAuction.isReserveMet,
        endTime: updatedAuction.endTime,
        winner: updatedAuction.winner,
      });

      if (isSnipeExtended) {
        emitTimerExtended(auctionId, {
          newEndTime: updatedAuction.endTime,
          extensionsCount: updatedAuction.antiSnipeExtensionsCount,
          message: 'Anti-sniping protection activated! Auction extended by 2 minutes.',
        });
      }

      return {
        bid: newBid,
        auction: updatedAuction,
        isSnipeExtended,
      };
    } finally {
      releaseLock();
    }
  }

  /**
   * Fetch all auctions with optional state & query filters
   */
  static async getAuctions(query?: { status?: string; search?: string; make?: string }) {
    const where: any = {};

    if (query?.status && query.status !== 'ALL') {
      where.status = query.status;
    }

    if (query?.make && query.make !== 'ALL') {
      where.make = query.make;
    }

    if (query?.search) {
      where.OR = [
        { title: { contains: query.search } },
        { make: { contains: query.search } },
        { model: { contains: query.search } },
        { description: { contains: query.search } },
      ];
    }

    return prisma.auction.findMany({
      where,
      orderBy: { endTime: 'asc' },
      include: {
        winner: {
          select: { id: true, name: true },
        },
        _count: {
          select: { bids: true },
        },
      },
    });
  }

  /**
   * Get detail for a specific auction
   */
  static async getAuctionById(id: string) {
    const auction = await prisma.auction.findUnique({
      where: { id },
      include: {
        bids: {
          orderBy: { amount: 'desc' },
          include: {
            buyer: {
              select: { id: true, name: true },
            },
          },
        },
        winner: {
          select: { id: true, name: true },
        },
        _count: {
          select: { watchlists: true },
        },
      },
    });

    return auction;
  }

  /**
   * Toggle watchlist item for a user
   */
  static async toggleWatchlist(userId: string, auctionId: string) {
    const existing = await prisma.watchlist.findUnique({
      where: {
        userId_auctionId: { userId, auctionId },
      },
    });

    if (existing) {
      await prisma.watchlist.delete({
        where: { id: existing.id },
      });
      return { isWatchlisted: false };
    } else {
      await prisma.watchlist.create({
        data: { userId, auctionId },
      });
      return { isWatchlisted: true };
    }
  }
}
