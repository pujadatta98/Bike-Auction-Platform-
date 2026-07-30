import React, { useState, useEffect } from 'react';
import { Auction } from '../types';
import { fetchAuctions } from '../services/api';
import { AuctionCard } from '../components/AuctionCard';
import { Search, Flame, ShieldAlert, Sparkles, Filter, RefreshCw } from 'lucide-react';
import { getSocket } from '../services/socket';

export const AuctionGridPage: React.FC = () => {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('LIVE');
  const [makeFilter, setMakeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadAuctions = async () => {
    try {
      setIsLoading(true);
      const res = await fetchAuctions({
        status: statusFilter,
        make: makeFilter,
        search: searchQuery,
      });
      setAuctions(res.auctions);
    } catch (err) {
      console.error('Failed to load auctions', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAuctions();
  }, [statusFilter, makeFilter]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      loadAuctions();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // WebSocket real-time grid updates
  useEffect(() => {
    const socket = getSocket();

    const handleAuctionUpdated = () => {
      loadAuctions();
    };

    const handleStatusChanged = () => {
      loadAuctions();
    };

    socket.on('auction_updated', handleAuctionUpdated);
    socket.on('auction_status_changed', handleStatusChanged);

    return () => {
      socket.off('auction_updated', handleAuctionUpdated);
      socket.off('auction_status_changed', handleStatusChanged);
    };
  }, []);

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden glass-card border border-red-500/20 p-8 sm:p-12">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/80 border border-red-500/30 text-red-400 text-xs font-bold uppercase tracking-wider">
            <Flame className="w-4 h-4 text-red-500 fill-current" /> Live Multi-Auction Marketplace
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Bid on Premium Used Superbikes & Motorcycles in <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-amber-400 to-amber-500">Real-Time</span>
          </h1>
          <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
            Experience ultra-low latency WebSocket bidding, atomic reserve price protection, and integrated anti-sniping extension timers for transparent superbike auctions.
          </p>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-800/80 max-w-lg">
            <div>
              <div className="text-2xl font-extrabold text-white font-mono">
                {auctions.filter((a) => a.status === 'LIVE').length}
              </div>
              <div className="text-xs text-gray-400 font-medium">Live Auctions</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-amber-400 font-mono flex items-center gap-1">
                <ShieldAlert className="w-4 h-4" /> 2 Min
              </div>
              <div className="text-xs text-gray-400 font-medium">Anti-Snipe Rule</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-emerald-400 font-mono">100%</div>
              <div className="text-xs text-gray-400 font-medium">Atomic Bid Safety</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-gray-900/60 p-4 rounded-2xl border border-gray-800 backdrop-blur-md">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 bg-gray-950 p-1 rounded-xl border border-gray-800 w-full md:w-auto overflow-x-auto">
          {[
            { id: 'ALL', label: 'All Auctions' },
            { id: 'LIVE', label: '🔥 Live Now' },
            { id: 'SCHEDULED', label: 'Upcoming' },
            { id: 'ENDED', label: 'Ended' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Make Filter */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Make Filter Dropdown */}
          <div className="relative">
            <select
              value={makeFilter}
              onChange={(e) => setMakeFilter(e.target.value)}
              className="bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-xs font-semibold text-gray-300 focus:border-red-500 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Makes</option>
              <option value="Ducati">Ducati</option>
              <option value="Yamaha">Yamaha</option>
              <option value="BMW">BMW</option>
              <option value="Kawasaki">Kawasaki</option>
              <option value="Triumph">Triumph</option>
            </select>
          </div>

          {/* Search Box */}
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search make, model, VIN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:border-red-500 focus:outline-none"
            />
          </div>

          <button
            onClick={loadAuctions}
            className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Grid Display */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-96 rounded-2xl bg-gray-900/40 animate-pulse border border-gray-800" />
          ))}
        </div>
      ) : auctions.length === 0 ? (
        <div className="text-center py-16 space-y-3 glass-card rounded-2xl border border-gray-800">
          <Sparkles className="w-10 h-10 text-gray-600 mx-auto" />
          <h3 className="text-lg font-bold text-gray-300">No auctions match your current filters</h3>
          <p className="text-xs text-gray-500">Try adjusting your search terms or status tab filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {auctions.map((auction) => (
            <AuctionCard key={auction.id} auction={auction} onWatchlistToggled={loadAuctions} />
          ))}
        </div>
      )}
    </div>
  );
};
