import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding ApexBids Database...');

  // Clean DB
  await prisma.auditLog.deleteMany();
  await prisma.watchlist.deleteMany();
  await prisma.bid.deleteMany();
  await prisma.auction.deleteMany();
  await prisma.user.deleteMany();

  // Create Users
  const adminPasswordHash = await bcrypt.hash('AdminPass123!', 10);
  const userPasswordHash = await bcrypt.hash('UserPass123!', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@apexbids.com',
      password: adminPasswordHash,
      name: 'System Admin',
      role: 'ADMIN',
      balance: 1000000.0,
    },
  });

  const alex = await prisma.user.create({
    data: {
      email: 'alex@example.com',
      password: userPasswordHash,
      name: 'Alex Vance',
      role: 'BUYER',
      balance: 150000.0,
    },
  });

  const sarah = await prisma.user.create({
    data: {
      email: 'sarah@example.com',
      password: userPasswordHash,
      name: 'Sarah Connor',
      role: 'BUYER',
      balance: 120000.0,
    },
  });

  console.log('✅ Created Seed Users: Admin, Alex, Sarah');

  const now = new Date();
  const TEN_MINS = 10 * 60 * 1000;
  const TWO_HOURS = 2 * 60 * 60 * 1000;
  const ONE_DAY = 24 * 60 * 60 * 1000;

  // Auction 1: Live Now - Ducati Panigale V4 S (Ending in 15 mins)
  const ducati = await prisma.auction.create({
    data: {
      title: '2023 Ducati Panigale V4 S Corse Edition',
      make: 'Ducati',
      model: 'Panigale V4 S',
      year: 2023,
      engineCc: 1103,
      mileage: 1850,
      conditionScore: 9.8,
      vin: 'ZDM1DA001NB004912',
      description: 'Pristine 2023 Ducati Panigale V4 S finished in Racing Red with Marchesini forged aluminum wheels, Öhlins Smart EC 2.0 electronic suspension, and Full Akrapovič titanium exhaust system.',
      imageUrl: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=1200&auto=format&fit=crop',
      imagesJson: JSON.stringify([
        'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=1200&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1558981806-ec527fa84c39?q=80&w=1200&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=1200&auto=format&fit=crop'
      ]),
      startingPrice: 18000.0,
      currentPrice: 22500.0,
      reservePrice: 24000.0,
      minBidIncrement: 250.0,
      status: 'LIVE',
      startTime: new Date(now.getTime() - TWO_HOURS),
      endTime: new Date(now.getTime() + TEN_MINS), // Ends in 10 mins
      isReserveMet: false,
    },
  });

  // Initial Bids for Ducati
  await prisma.bid.create({
    data: {
      auctionId: ducati.id,
      buyerId: alex.id,
      amount: 19000.0,
      createdAt: new Date(now.getTime() - 90 * 60 * 1000),
    },
  });

  await prisma.bid.create({
    data: {
      auctionId: ducati.id,
      buyerId: sarah.id,
      amount: 21000.0,
      createdAt: new Date(now.getTime() - 45 * 60 * 1000),
    },
  });

  await prisma.bid.create({
    data: {
      auctionId: ducati.id,
      buyerId: alex.id,
      amount: 22500.0,
      createdAt: new Date(now.getTime() - 15 * 60 * 1000),
    },
  });

  // Auction 2: Live Now - Yamaha YZF-R1M Carbon (Ending in 45 mins)
  const yamaha = await prisma.auction.create({
    data: {
      title: '2022 Yamaha YZF-R1M Limited Edition',
      make: 'Yamaha',
      model: 'YZF-R1M',
      year: 2022,
      engineCc: 998,
      mileage: 3200,
      conditionScore: 9.5,
      vin: 'JYARN65E5NA002814',
      description: 'Carbon fiber bodywork, Öhlins Electronic Racing Suspension (ERS), Communication Control Unit (CCU) with GPS data logging. Track-ready setup with SC Project slip-on exhaust.',
      imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=1200&auto=format&fit=crop',
      imagesJson: JSON.stringify([
        'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=1200&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=1200&auto=format&fit=crop'
      ]),
      startingPrice: 15000.0,
      currentPrice: 18500.0,
      reservePrice: 17500.0,
      minBidIncrement: 200.0,
      status: 'LIVE',
      startTime: new Date(now.getTime() - TWO_HOURS),
      endTime: new Date(now.getTime() + 45 * 60 * 1000),
      isReserveMet: true,
    },
  });

  await prisma.bid.create({
    data: {
      auctionId: yamaha.id,
      buyerId: sarah.id,
      amount: 18500.0,
      createdAt: new Date(now.getTime() - 25 * 60 * 1000),
    },
  });

  // Auction 3: Live Now - BMW S1000RR M Package
  const bmw = await prisma.auction.create({
    data: {
      title: '2024 BMW S1000RR M Motorsport Package',
      make: 'BMW',
      model: 'S1000RR',
      year: 2024,
      engineCc: 999,
      mileage: 450,
      conditionScore: 9.9,
      vin: 'WB10E2108RZE92104',
      description: 'Factory M Package with carbon fiber wheels, M lightweight battery, M chassis kit, and Akrapovič titanium exhaust system. Delivered in iconic Motorsport Tricolor livery.',
      imageUrl: 'https://images.unsplash.com/photo-1609630928812-d195d4651e60?q=80&w=1200&auto=format&fit=crop',
      imagesJson: JSON.stringify([
        'https://images.unsplash.com/photo-1609630928812-d195d4651e60?q=80&w=1200&auto=format&fit=crop'
      ]),
      startingPrice: 20000.0,
      currentPrice: 24200.0,
      reservePrice: 23000.0,
      minBidIncrement: 300.0,
      status: 'LIVE',
      startTime: new Date(now.getTime() - ONE_DAY),
      endTime: new Date(now.getTime() + 3 * 60 * 60 * 1000), // Ends in 3h
      isReserveMet: true,
    },
  });

  await prisma.bid.create({
    data: {
      auctionId: bmw.id,
      buyerId: alex.id,
      amount: 24200.0,
      createdAt: new Date(now.getTime() - 10 * 60 * 1000),
    },
  });

  // Auction 4: Upcoming - Kawasaki Ninja H2 Carbon Supercharged
  await prisma.auction.create({
    data: {
      title: '2021 Kawasaki Ninja H2 Carbon (Supercharged)',
      make: 'Kawasaki',
      model: 'Ninja H2 Carbon',
      year: 2021,
      engineCc: 998,
      mileage: 1200,
      conditionScore: 9.7,
      vin: 'JKAZXT00NMA000319',
      description: 'Supercharged 228hp monster with carbon fiber upper cowl, mirror-finish silver-mirror paint, Brembo Stylema calipers, and KTRC traction control.',
      imageUrl: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?q=80&w=1200&auto=format&fit=crop',
      imagesJson: JSON.stringify([
        'https://images.unsplash.com/photo-1558981806-ec527fa84c39?q=80&w=1200&auto=format&fit=crop'
      ]),
      startingPrice: 28000.0,
      currentPrice: 28000.0,
      reservePrice: 32000.0,
      minBidIncrement: 500.0,
      status: 'SCHEDULED',
      startTime: new Date(now.getTime() + 2 * 60 * 60 * 1000), // Starts in 2h
      endTime: new Date(now.getTime() + ONE_DAY),
      isReserveMet: false,
    },
  });

  // Auction 5: Ended - Triumph Daytona 675R Moto2
  const triumph = await prisma.auction.create({
    data: {
      title: '2017 Triumph Daytona 675R Carbon Edition',
      make: 'Triumph',
      model: 'Daytona 675R',
      year: 2017,
      engineCc: 675,
      mileage: 8500,
      conditionScore: 9.2,
      vin: 'SMTT00D675R819230',
      description: 'Legendary triple-cylinder supersport equipped with Öhlins NIX30 forks, TTX36 rear shock, Brembo monobloc calipers, and quickshifter.',
      imageUrl: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=1200&auto=format&fit=crop',
      imagesJson: JSON.stringify([
        'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=1200&auto=format&fit=crop'
      ]),
      startingPrice: 9000.0,
      currentPrice: 12400.0,
      reservePrice: 11500.0,
      minBidIncrement: 100.0,
      status: 'ENDED',
      startTime: new Date(now.getTime() - 2 * ONE_DAY),
      endTime: new Date(now.getTime() - ONE_DAY),
      isReserveMet: true,
      winnerId: sarah.id,
    },
  });

  await prisma.bid.create({
    data: {
      auctionId: triumph.id,
      buyerId: sarah.id,
      amount: 12400.0,
      createdAt: new Date(now.getTime() - ONE_DAY - 5 * 60 * 1000),
    },
  });

  // Add Watchlist items for Alex and Sarah
  await prisma.watchlist.create({
    data: {
      userId: alex.id,
      auctionId: ducati.id,
    },
  });

  await prisma.watchlist.create({
    data: {
      userId: sarah.id,
      auctionId: ducati.id,
    },
  });

  // Create Audit Logs
  await prisma.auditLog.create({
    data: {
      action: 'SYSTEM_INIT',
      entityType: 'SYSTEM',
      entityId: 'SYSTEM',
      detailsJson: JSON.stringify({ message: 'Database seeded with default auctions and user accounts' }),
    },
  });

  console.log('🎉 Database seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
