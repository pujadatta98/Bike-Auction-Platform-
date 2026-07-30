export interface User {
  id: string;
  email: string;
  name: string;
  role: 'BUYER' | 'ADMIN';
  balance: number;
}

export interface Bid {
  id: string;
  auctionId: string;
  buyerId: string;
  buyer?: {
    id: string;
    name: string;
    email?: string;
  };
  auction?: Auction;
  amount: number;
  createdAt: string;
}

export interface Auction {
  id: string;
  title: string;
  make: string;
  model: string;
  year: number;
  engineCc: number;
  mileage: number;
  conditionScore: number;
  vin?: string;
  description: string;
  imageUrl: string;
  imagesJson: string;
  startingPrice: number;
  currentPrice: number;
  reservePrice: number;
  minBidIncrement: number;
  status: 'DRAFT' | 'SCHEDULED' | 'LIVE' | 'ENDED' | 'CANCELLED';
  startTime: string;
  endTime: string;
  isReserveMet: boolean;
  antiSnipeExtensionsCount: number;
  winnerId?: string;
  winner?: {
    id: string;
    name: string;
    email?: string;
  };
  bids?: Bid[];
  _count?: {
    bids: number;
    watchlists?: number;
  };
}

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorId?: string;
  actor?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  detailsJson: string;
  ipAddress?: string;
  createdAt: string;
}

export interface SystemMetrics {
  totalRequests: number;
  requestsByStatus: Record<string, number>;
  activeWebsockets: number;
  totalBidsPlaced: number;
  uptimeSeconds: number;
  memoryUsageMb: number;
  systemStartTime: string;
  liveAuctionsCount: number;
  totalAuctionsCount: number;
  totalUsersCount: number;
}
