import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '../db/prisma';
import { AuctionService } from '../services/auctionService';

describe('AuctionService Unit & Concurrency Tests', () => {
  let buyerId: string;
  let auctionId: string;

  beforeAll(async () => {
    // Create test buyer
    const user = await prisma.user.create({
      data: {
        email: `testbuyer_${Date.now()}@example.com`,
        password: 'Password123!',
        name: 'Test Buyer',
        role: 'BUYER',
        balance: 100000.0,
      },
    });
    buyerId = user.id;

    // Create test live auction ending in 1 minute (trigger anti-snipe)
    const now = new Date();
    const auction = await prisma.auction.create({
      data: {
        title: 'Test Superbike 1000RR',
        make: 'TestMake',
        model: 'RR1000',
        year: 2024,
        engineCc: 1000,
        mileage: 100,
        description: 'Test vehicle for unit testing',
        imageUrl: 'https://example.com/image.jpg',
        startingPrice: 10000.0,
        currentPrice: 10000.0,
        reservePrice: 12000.0,
        minBidIncrement: 500.0,
        status: 'LIVE',
        startTime: new Date(now.getTime() - 10000),
        endTime: new Date(now.getTime() + 60 * 1000), // 1 minute left -> should trigger anti-snipe!
      },
    });
    auctionId = auction.id;
  });

  afterAll(async () => {
    await prisma.bid.deleteMany({ where: { auctionId } });
    await prisma.auction.delete({ where: { id: auctionId } });
    await prisma.user.delete({ where: { id: buyerId } });
  });

  it('should validate minimum bid amount', async () => {
    await expect(
      AuctionService.placeBid({
        auctionId,
        buyerId,
        amount: 9000.0, // Less than starting price 10000
      })
    ).rejects.toThrow();
  });

  it('should successfully place a valid bid and activate anti-sniping timer extension', async () => {
    const result = await AuctionService.placeBid({
      auctionId,
      buyerId,
      amount: 11000.0,
    });

    expect(result.bid.amount).toBe(11000.0);
    expect(result.auction.currentPrice).toBe(11000.0);
    expect(result.isSnipeExtended).toBe(true); // Should extend by 2 mins since 1 min was remaining
    expect(result.auction.antiSnipeExtensionsCount).toBe(1);
  });

  it('should handle reserve price status update correctly', async () => {
    const result = await AuctionService.placeBid({
      auctionId,
      buyerId,
      amount: 12500.0, // Exceeds reserve price of 12000
    });

    expect(result.bid.amount).toBe(12500.0);
    expect(result.auction.isReserveMet).toBe(true);
  });
});
