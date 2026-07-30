import React, { useState, useEffect } from 'react';
import { fetchUserDashboard } from '../services/api';
import { Auction, Bid } from '../types';
import { Wallet, Trophy, Flame, Heart, Clock, Award, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const BuyerDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<{
    activeBidsCount: number;
    wonAuctions: Auction[];
    watchlist: { auction: Auction }[];
    recentBids: Bid[];
  } | null>(null);
  const [activeTab, setActiveTab] = useState<'bids' | 'won' | 'watchlist'>('bids');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchUserDashboard()
      .then((data) => {
        setDashboardData(data);
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400 animate-pulse">Loading buyer dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Profile Overview Banner */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-gray-800 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center text-2xl font-bold text-white shadow-xl glow-red">
            {user?.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white">{user?.name}</h1>
              <span className="bg-red-500/20 text-red-400 border border-red-500/30 text-xs px-2.5 py-0.5 rounded-full font-semibold">
                Verified Buyer
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">{user?.email}</p>
          </div>
        </div>

        {/* Financial / Credit Metrics */}
        <div className="flex items-center gap-4 bg-gray-950/80 p-4 rounded-2xl border border-gray-800/80">
          <div className="p-3 rounded-xl bg-emerald-950/80 text-emerald-400 border border-emerald-800/80">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-gray-400 font-semibold">Available Bidding Credit</div>
            <div className="text-2xl font-extrabold text-emerald-400 font-mono">
              ${user?.balance?.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="glass-card rounded-2xl p-5 border border-gray-800 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-red-950 text-red-400 border border-red-800">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white font-mono">
              {dashboardData?.activeBidsCount || 0}
            </div>
            <div className="text-xs text-gray-400 font-medium">Active Auctions Bidding</div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 border border-gray-800 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-950 text-amber-400 border border-amber-800">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-amber-400 font-mono">
              {dashboardData?.wonAuctions.length || 0}
            </div>
            <div className="text-xs text-gray-400 font-medium">Auctions Won</div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 border border-gray-800 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-950 text-blue-400 border border-blue-800">
            <Heart className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-blue-400 font-mono">
              {dashboardData?.watchlist.length || 0}
            </div>
            <div className="text-xs text-gray-400 font-medium">Watchlisted Bikes</div>
          </div>
        </div>
      </div>

      {/* Tabs Toolbar */}
      <div className="flex items-center gap-2 border-b border-gray-800 pb-2">
        <button
          onClick={() => setActiveTab('bids')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'bids'
              ? 'bg-red-600 text-white shadow-md'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          <Clock className="w-4 h-4" /> Bidding Activity
        </button>
        <button
          onClick={() => setActiveTab('won')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'won'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          <Trophy className="w-4 h-4" /> Won Motorcycles ({dashboardData?.wonAuctions.length})
        </button>
        <button
          onClick={() => setActiveTab('watchlist')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'watchlist'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          <Heart className="w-4 h-4" /> Watchlist
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'bids' && (
        <div className="glass-card rounded-3xl p-6 border border-gray-800 space-y-4">
          <h3 className="text-base font-bold text-white">Recent Bid History</h3>
          <div className="space-y-3">
            {dashboardData?.recentBids.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between p-4 rounded-2xl bg-gray-950/60 border border-gray-800 hover:border-gray-700 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={b.auction?.imageUrl}
                    alt={b.auction?.title}
                    className="w-16 h-12 object-cover rounded-xl border border-gray-800"
                  />
                  <div>
                    <Link
                      to={`/auction/${b.auctionId}`}
                      className="text-sm font-bold text-white hover:text-red-400 transition-colors"
                    >
                      {b.auction?.title}
                    </Link>
                    <div className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                      <span>Placed on {new Date(b.createdAt).toLocaleString()}</span>
                      <span className="px-2 py-0.2 rounded bg-gray-800 text-gray-300 font-semibold">
                        {b.auction?.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-gray-400 font-medium">Your Bid</div>
                  <div className="text-base font-extrabold text-emerald-400 font-mono">
                    ${b.amount.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'won' && (
        <div className="space-y-4">
          {dashboardData?.wonAuctions.length === 0 ? (
            <div className="glass-card rounded-3xl p-12 text-center text-gray-400 border border-gray-800">
              No won auctions yet. Keep bidding on live motorcycles!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {dashboardData?.wonAuctions.map((auction) => (
                <div
                  key={auction.id}
                  className="glass-card rounded-3xl overflow-hidden border border-amber-500/30 p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40">
                      <Trophy className="w-3.5 h-3.5" /> AUCTION WINNER
                    </span>
                    <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Reserve Met
                    </span>
                  </div>

                  <div className="flex gap-4">
                    <img
                      src={auction.imageUrl}
                      alt={auction.title}
                      className="w-24 h-20 object-cover rounded-2xl border border-gray-800"
                    />
                    <div>
                      <h4 className="text-base font-bold text-white">{auction.title}</h4>
                      <div className="text-xs text-gray-400 mt-1">
                        Year: {auction.year} • Mileage: {auction.mileage.toLocaleString()} mi
                      </div>
                      <div className="text-sm font-extrabold text-emerald-400 font-mono mt-2">
                        Winning Hammer Price: ${auction.currentPrice.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'watchlist' && (
        <div className="space-y-4">
          {dashboardData?.watchlist.length === 0 ? (
            <div className="glass-card rounded-3xl p-12 text-center text-gray-400 border border-gray-800">
              Your watchlist is currently empty. Bookmark auctions to track live updates!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {dashboardData?.watchlist.map(({ auction }) => (
                <Link
                  key={auction.id}
                  to={`/auction/${auction.id}`}
                  className="glass-card rounded-3xl p-4 border border-gray-800 hover:border-red-500/40 transition-colors flex items-center gap-4"
                >
                  <img
                    src={auction.imageUrl}
                    alt={auction.title}
                    className="w-24 h-20 object-cover rounded-2xl border border-gray-800"
                  />
                  <div className="flex-1">
                    <h4 className="text-sm font-bold text-white">{auction.title}</h4>
                    <div className="text-xs text-gray-400 mt-1">Status: {auction.status}</div>
                    <div className="text-sm font-extrabold text-white font-mono mt-1">
                      Current: ${auction.currentPrice.toLocaleString()}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
