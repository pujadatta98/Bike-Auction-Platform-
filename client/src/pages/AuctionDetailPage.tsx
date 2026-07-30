import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Auction, Bid } from '../types';
import { fetchAuctionById, placeBid, toggleWatchlist } from '../services/api';
import { CountdownTimer } from '../components/CountdownTimer';
import {
  Gavel,
  ShieldAlert,
  Award,
  Gauge,
  CheckCircle2,
  AlertCircle,
  Eye,
  Heart,
  ArrowLeft,
  DollarSign,
  TrendingUp,
  UserCheck,
  History,
  Sparkles,
} from 'lucide-react';
import { subscribeToAuction, unsubscribeFromAuction, getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';

export const AuctionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, refreshUser } = useAuth();
  const [auction, setAuction] = useState<Auction | null>(null);
  const [bidAmount, setBidAmount] = useState<number>(0);
  const [viewerCount, setViewerCount] = useState<number>(1);
  const [bids, setBids] = useState<Bid[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [activeImage, setActiveImage] = useState<string>('');
  const [antiSnipeNotification, setAntiSnipeNotification] = useState<string | null>(null);

  const loadAuctionDetail = async () => {
    if (!id) return;
    try {
      const res = await fetchAuctionById(id);
      setAuction(res.auction);
      setBids(res.auction.bids || []);
      setActiveImage(res.auction.imageUrl);

      // Pre-fill minimum valid bid
      const highest = res.auction.bids?.[0]?.amount || res.auction.startingPrice;
      const minRequired = res.auction.bids?.length === 0 ? res.auction.startingPrice : highest + res.auction.minBidIncrement;
      setBidAmount(minRequired);
    } catch (err: any) {
      setError(err.message || 'Failed to load auction details');
    }
  };

  useEffect(() => {
    loadAuctionDetail();

    if (id) {
      subscribeToAuction(id);
      const socket = getSocket();

      const handleBidPlaced = (data: any) => {
        setBids((prev) => [data.bid, ...prev]);
        setAuction((prev) =>
          prev
            ? {
                ...prev,
                currentPrice: data.currentPrice,
                isReserveMet: data.isReserveMet,
                endTime: data.endTime,
                winner: data.winner,
              }
            : null
        );

        // Update default bid input
        const newMin = data.currentPrice + (auction?.minBidIncrement || 100);
        setBidAmount(newMin);
      };

      const handleTimerExtended = (data: any) => {
        setAuction((prev) => (prev ? { ...prev, endTime: data.newEndTime, antiSnipeExtensionsCount: data.extensionsCount } : null));
        setAntiSnipeNotification(data.message);
        setTimeout(() => setAntiSnipeNotification(null), 8000);
      };

      const handleViewerCount = (data: any) => {
        if (data.auctionId === id) {
          setViewerCount(data.count);
        }
      };

      const handleAuctionEnded = (data: any) => {
        setAuction((prev) => (prev ? { ...prev, status: 'ENDED', winner: data.winner } : null));
      };

      socket.on('bid_placed', handleBidPlaced);
      socket.on('timer_extended', handleTimerExtended);
      socket.on('viewer_count', handleViewerCount);
      socket.on('auction_ended', handleAuctionEnded);

      return () => {
        unsubscribeFromAuction(id);
        socket.off('bid_placed', handleBidPlaced);
        socket.off('timer_extended', handleTimerExtended);
        socket.off('viewer_count', handleViewerCount);
        socket.off('auction_ended', handleAuctionEnded);
      };
    }
  }, [id]);

  const handlePlaceBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !auction) return;
    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const res = await placeBid(id, bidAmount);
      setSuccessMessage(res.message);
      await refreshUser();
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: any) {
      setError(err.message || 'Failed to place bid');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickAdd = (increment: number) => {
    if (!auction) return;
    const currentHigh = bids[0]?.amount || auction.startingPrice;
    const nextAmount = currentHigh + increment;
    setBidAmount(nextAmount);
  };

  if (!auction) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400 animate-pulse">Loading live superbike details...</div>
      </div>
    );
  }

  const galleryImages: string[] = JSON.parse(auction.imagesJson || '[]');
  const isHighBidder = user && auction.winnerId === user.id;
  const highestBidValue = bids[0]?.amount || auction.startingPrice;
  const minRequiredBid = bids.length === 0 ? auction.startingPrice : highestBidValue + auction.minBidIncrement;

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      {/* Back Button & Top Toolbar */}
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Auctions Grid
        </Link>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-950/80 border border-blue-800/80 text-blue-400 text-xs font-semibold">
            <Eye className="w-3.5 h-3.5" />
            <span>{viewerCount} Live Viewers</span>
          </div>
        </div>
      </div>

      {/* Anti-Snipe Alert Toast */}
      {antiSnipeNotification && (
        <div className="p-4 rounded-2xl bg-amber-950/90 border border-amber-500/80 text-amber-300 text-sm font-semibold flex items-center gap-3 shadow-2xl animate-bounce">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0" />
          <span>{antiSnipeNotification}</span>
        </div>
      )}

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (Images + Specs) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Hero Gallery */}
          <div className="relative rounded-3xl overflow-hidden glass-card border border-gray-800 bg-gray-950 h-[400px] sm:h-[480px]">
            <img src={activeImage} alt={auction.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-transparent opacity-60" />

            {/* Badges */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-600 text-white shadow-lg">
                {auction.status}
              </span>
              {auction.isReserveMet ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-950 text-emerald-400 border border-emerald-500/50">
                  <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" /> Reserve Met
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-950 text-amber-400 border border-amber-500/50">
                  Reserve Pending (${auction.reservePrice.toLocaleString()})
                </span>
              )}
            </div>
          </div>

          {/* Image Thumbnails */}
          {galleryImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(imgUrl)}
                  className={`w-24 h-16 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                    activeImage === imgUrl ? 'border-red-500 scale-105' : 'border-gray-800 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={imgUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Bike Overview & Specification Sheet */}
          <div className="glass-card rounded-3xl p-6 border border-gray-800 space-y-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" /> Vehicle Specifications & Inspection Report
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-gray-800 text-xs">
              <div className="bg-gray-950/60 p-3 rounded-2xl border border-gray-800/80">
                <div className="text-gray-400">Year / Make</div>
                <div className="text-sm font-bold text-white mt-1">
                  {auction.year} {auction.make}
                </div>
              </div>
              <div className="bg-gray-950/60 p-3 rounded-2xl border border-gray-800/80">
                <div className="text-gray-400">Displacement</div>
                <div className="text-sm font-bold text-white mt-1">{auction.engineCc} cc</div>
              </div>
              <div className="bg-gray-950/60 p-3 rounded-2xl border border-gray-800/80">
                <div className="text-gray-400">Odometer</div>
                <div className="text-sm font-bold text-white mt-1">{auction.mileage.toLocaleString()} mi</div>
              </div>
              <div className="bg-gray-950/60 p-3 rounded-2xl border border-gray-800/80">
                <div className="text-gray-400">Condition Rating</div>
                <div className="text-sm font-bold text-amber-400 mt-1 flex items-center gap-1">
                  <Award className="w-4 h-4" /> {auction.conditionScore}/10
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-gray-300 mb-1">Seller Notes & Description</h3>
              <p className="text-xs text-gray-400 leading-relaxed bg-gray-950/40 p-4 rounded-2xl border border-gray-800/60">
                {auction.description}
              </p>
            </div>

            {auction.vin && (
              <div className="text-xs text-gray-400 flex items-center gap-2">
                <span className="font-semibold text-gray-300">VIN:</span>
                <code className="bg-gray-950 px-2 py-1 rounded text-gray-300 font-mono">{auction.vin}</code>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (Live Bidding Panel & Bid Stream) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Header Title & Price Box */}
          <div className="glass-card rounded-3xl p-6 border border-gray-800 space-y-4">
            <div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                {auction.year} • {auction.make}
              </div>
              <h1 className="text-2xl font-extrabold text-white mt-1">{auction.title}</h1>
            </div>

            {/* Countdown Box */}
            <div className="py-2">
              <div className="text-xs text-gray-400 font-semibold mb-1">Auction Time Remaining:</div>
              <CountdownTimer
                endTime={auction.endTime}
                status={auction.status}
                antiSnipeCount={auction.antiSnipeExtensionsCount}
              />
            </div>

            {/* Price Box */}
            <div className="bg-gray-950/80 p-4 rounded-2xl border border-gray-800 space-y-1">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>{auction.status === 'ENDED' ? 'Final Hammer Price' : 'Current High Bid'}</span>
                <span>Min Increment: ${auction.minBidIncrement.toLocaleString()}</span>
              </div>
              <div className="text-3xl font-extrabold text-white font-mono flex items-center gap-2">
                ${auction.currentPrice.toLocaleString()}
                {auction.isReserveMet && (
                  <span className="text-xs font-sans text-emerald-400 font-semibold px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40">
                    Reserve Met
                  </span>
                )}
              </div>
              {auction.winner && (
                <div className="text-xs text-emerald-400 flex items-center gap-1 pt-1 font-semibold">
                  <UserCheck className="w-3.5 h-3.5" /> High Bidder: {auction.winner.name}
                  {isHighBidder && ' (You!)'}
                </div>
              )}
            </div>

            {/* Bidding Form */}
            {auction.status === 'LIVE' ? (
              <form onSubmit={handlePlaceBidSubmit} className="space-y-4 pt-2">
                {error && (
                  <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {successMessage && (
                  <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{successMessage}</span>
                  </div>
                )}

                {/* Quick Increment Buttons */}
                <div>
                  <div className="text-xs font-semibold text-gray-400 mb-1.5">Quick Bid Increments:</div>
                  <div className="grid grid-cols-4 gap-2">
                    {[100, 250, 500, 1000].map((inc) => (
                      <button
                        key={inc}
                        type="button"
                        onClick={() => handleQuickAdd(inc)}
                        className="py-1.5 px-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-mono font-bold text-gray-200 hover:border-red-500/50 transition-colors"
                      >
                        +${inc}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Bid Input */}
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Enter Bid Amount ($ USD)
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3.5 top-3 w-4 h-4 text-gray-500" />
                    <input
                      type="number"
                      required
                      min={minRequiredBid}
                      step={auction.minBidIncrement}
                      value={bidAmount}
                      onChange={(e) => setBidAmount(Number(e.target.value))}
                      className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-9 pr-4 py-2.5 text-base font-mono font-bold text-white focus:border-red-500 focus:outline-none"
                    />
                  </div>
                  <div className="text-[11px] text-gray-400 mt-1">
                    Minimum required bid: <span className="font-mono text-gray-200">${minRequiredBid.toLocaleString()}</span>
                  </div>
                </div>

                {/* Submit Bid Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-red-600 via-red-500 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-xl hover:shadow-red-500/25 transition-all disabled:opacity-50"
                >
                  <Gavel className="w-5 h-5" />
                  {isSubmitting ? 'Submitting Bid...' : `Submit Bid of $${bidAmount.toLocaleString()}`}
                </button>
              </form>
            ) : (
              <div className="p-4 rounded-2xl bg-gray-900 border border-gray-800 text-center space-y-1">
                <div className="text-sm font-bold text-gray-300">Bidding for this auction has closed</div>
                {auction.winner ? (
                  <div className="text-xs text-emerald-400 font-semibold">
                    Won by {auction.winner.name} for ${auction.currentPrice.toLocaleString()}
                  </div>
                ) : (
                  <div className="text-xs text-amber-400">Auction ended without meeting reserve price</div>
                )}
              </div>
            )}
          </div>

          {/* Real-time Bid Stream Feed */}
          <div className="glass-card rounded-3xl p-6 border border-gray-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <History className="w-4 h-4 text-red-500" /> Live Bid Activity Stream ({bids.length})
              </h3>
              <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                WebSocket Stream
              </span>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {bids.length === 0 ? (
                <div className="text-xs text-gray-500 text-center py-6">
                  No bids placed yet. Be the first to bid!
                </div>
              ) : (
                bids.map((b, idx) => (
                  <div
                    key={b.id || idx}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                      idx === 0
                        ? 'bg-red-950/40 border-red-500/50 text-white font-semibold shadow-md'
                        : 'bg-gray-950/60 border-gray-800/80 text-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                          idx === 0 ? 'bg-red-600 text-white' : 'bg-gray-800 text-gray-400'
                        }`}
                      >
                        #{bids.length - idx}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-gray-200">
                          {b.buyer?.name || 'Registered Buyer'}
                          {idx === 0 && <span className="ml-1 text-[10px] text-amber-400">(Highest)</span>}
                        </div>
                        <div className="text-[10px] text-gray-500 font-mono">
                          {new Date(b.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>

                    <div className="text-sm font-extrabold font-mono text-emerald-400">
                      ${b.amount.toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
