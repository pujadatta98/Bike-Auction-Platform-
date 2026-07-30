import { prisma } from '../db/prisma';
import { logger } from '../utils/logger';
import { emitAuctionEnded, emitAuctionStatusChanged } from './socketService';

let timer: NodeJS.Timeout | null = null;

export function startLifecycleScheduler() {
  logger.info('🚀 Lifecycle Scheduler started (polling interval: 1000ms)');
  
  timer = setInterval(async () => {
    try {
      await processAuctionLifecycle();
    } catch (err) {
      logger.error({ err }, 'Error in Lifecycle Scheduler iteration:');
    }
  }, 1000);
}

export function stopLifecycleScheduler() {
  if (timer) {
    clearInterval(timer);
    timer = null;
    logger.info('Lifecycle Scheduler stopped.');
  }
}

async function processAuctionLifecycle() {
  const now = new Date();

  // 1. Auto-start SCHEDULED auctions
  const startingAuctions = await prisma.auction.findMany({
    where: {
      status: 'SCHEDULED',
      startTime: { lte: now },
    },
  });

  for (const auction of startingAuctions) {
    await prisma.auction.update({
      where: { id: auction.id },
      data: { status: 'LIVE' },
    });

    await prisma.auditLog.create({
      data: {
        action: 'AUCTION_STARTED',
        entityType: 'AUCTION',
        entityId: auction.id,
        detailsJson: JSON.stringify({ message: 'Auction automatically moved to LIVE state based on scheduled start time' }),
      },
    });

    logger.info(`Auction automatically started: ${auction.title} (${auction.id})`);
    emitAuctionStatusChanged(auction.id, 'LIVE');
  }

  // 2. Auto-end expired LIVE auctions
  const expiringAuctions = await prisma.auction.findMany({
    where: {
      status: 'LIVE',
      endTime: { lte: now },
    },
    include: {
      bids: {
        orderBy: { amount: 'desc' },
        take: 1,
        include: {
          buyer: {
            select: { id: true, name: true, email: true },
          },
        },
      },
    },
  });

  for (const auction of expiringAuctions) {
    const topBid = auction.bids[0];
    const isReserveMet = topBid ? topBid.amount >= auction.reservePrice : false;
    const winnerId = isReserveMet && topBid ? topBid.buyerId : null;

    const updated = await prisma.auction.update({
      where: { id: auction.id },
      data: {
        status: 'ENDED',
        isReserveMet,
        winnerId,
      },
      include: {
        winner: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        action: 'AUCTION_ENDED',
        entityType: 'AUCTION',
        entityId: auction.id,
        detailsJson: JSON.stringify({
          finalPrice: updated.currentPrice,
          reserveMet: isReserveMet,
          winnerId,
          winnerName: updated.winner?.name || 'No winner (Reserve not met / No bids)',
        }),
      },
    });

    logger.info(`Auction ended: ${auction.title} (${auction.id}). Winner: ${updated.winner?.name || 'None'}`);
    
    emitAuctionEnded(auction.id, {
      auctionId: auction.id,
      finalPrice: updated.currentPrice,
      isReserveMet,
      winner: updated.winner,
    });
  }
}
