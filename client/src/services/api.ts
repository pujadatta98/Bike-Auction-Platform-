import { User, Auction, Bid, AuditLog, SystemMetrics } from '../types';

const API_BASE = '/api';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('apexbids_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function login(email: string, password: string): Promise<{ token: string; user: User }> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');
  return data;
}

export async function switchPersona(persona: 'admin' | 'alex' | 'sarah'): Promise<{ token: string; user: User }> {
  const res = await fetch(`${API_BASE}/auth/switch-persona`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ persona }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Persona switch failed');
  return data;
}

export async function fetchCurrentUser(): Promise<{ user: User }> {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: getAuthHeader(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch user');
  return data;
}

export async function fetchAuctions(params?: { status?: string; search?: string; make?: string }): Promise<{ auctions: Auction[] }> {
  const query = new URLSearchParams();
  if (params?.status) query.append('status', params.status);
  if (params?.search) query.append('search', params.search);
  if (params?.make) query.append('make', params.make);

  const res = await fetch(`${API_BASE}/auctions?${query.toString()}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch auctions');
  return data;
}

export async function fetchAuctionById(id: string): Promise<{ auction: Auction }> {
  const res = await fetch(`${API_BASE}/auctions/${id}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch auction detail');
  return data;
}

export async function placeBid(auctionId: string, amount: number): Promise<{ message: string; bid: Bid; auction: Auction; isSnipeExtended: boolean }> {
  const res = await fetch(`${API_BASE}/auctions/${auctionId}/bid`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
    },
    body: JSON.stringify({ amount }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to place bid');
  return data;
}

export async function toggleWatchlist(auctionId: string): Promise<{ isWatchlisted: boolean }> {
  const res = await fetch(`${API_BASE}/auctions/${auctionId}/watchlist`, {
    method: 'POST',
    headers: getAuthHeader(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update watchlist');
  return data;
}

export async function fetchUserDashboard(): Promise<{
  user: User;
  activeBidsCount: number;
  wonAuctions: Auction[];
  watchlist: { auction: Auction }[];
  recentBids: Bid[];
}> {
  const res = await fetch(`${API_BASE}/user/dashboard`, {
    headers: getAuthHeader(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch user dashboard');
  return data;
}

// Admin APIs
export async function createAuction(auctionData: any): Promise<{ message: string; auction: Auction }> {
  const res = await fetch(`${API_BASE}/admin/auctions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
    },
    body: JSON.stringify(auctionData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create auction');
  return data;
}

export async function overrideAuction(auctionId: string, action: string): Promise<{ message: string; auction: Auction }> {
  const res = await fetch(`${API_BASE}/admin/auctions/${auctionId}/override`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
    },
    body: JSON.stringify({ action }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to execute admin action');
  return data;
}

export async function fetchAdminMetrics(): Promise<{ metrics: SystemMetrics }> {
  const res = await fetch(`${API_BASE}/admin/metrics`, {
    headers: getAuthHeader(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch metrics');
  return data;
}

export async function fetchAuditLogs(): Promise<{ logs: AuditLog[] }> {
  const res = await fetch(`${API_BASE}/admin/audit-logs`, {
    headers: getAuthHeader(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch audit logs');
  return data;
}
