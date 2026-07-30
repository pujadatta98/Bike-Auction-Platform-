import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Auction } from '../types';
import { CountdownTimer } from './CountdownTimer';
import { Gauge, ShieldCheck, Heart, Gavel, Sparkles, CheckCircle2, Award } from 'lucide-react';
import { toggleWatchlist } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface AuctionCardProps {
  auction: Auction;
  onWatchlistToggled?: () => void;
}

export const AuctionCard: React.FC<AuctionCardProps> = ({ auction, onWatchlistToggled }) => {
  const { user } = useAuth();
  const [isWatchlisted, setIsWatchlisted] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);

  const handleWatchlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await toggleWatchlist(auction.id);
      setIsWatchlisted(res.isWatchlisted);
      if (onWatchlistToggled) onWatchlistToggled();
    } catch (err) {
      console.error(err);
    }
  };

  const isWinnerCurrent = user && auction.winnerId === user.id;

  return (
    <Link
      to={`/auction/${auction.id}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col glass-card rounded-2xl overflow-hidden glass-card-hover border border-gray-800/80 transition-all duration-300"
    >
      {/* Top Banner & Status */}
      <div className="relative h-56 w-full overflow-hidden bg-gray-950">
        <img
          src={auction.imageUrl}
          alt={auction.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/20 to-transparent" />

        {/* Status Badge */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          {auction.status === 'LIVE' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-600/90 text-white shadow-lg backdrop-blur-md animate-pulse">
              <span className="w-2 h-2 rounded-full bg-white animate-ping" /> LIVE
            </span>
          )}
          {auction.status === 'SCHEDULED' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-600/90 text-white shadow-lg backdrop-blur-md">
              UPCOMING
            </span>
          )}
          {auction.status === 'ENDED' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gray-800/90 text-gray-300 shadow-lg backdrop-blur-md border border-gray-700">
              CLOSED
            </span>
          )}

          {auction.isReserveMet ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-950/90 text-emerald-400 border border-emerald-500/50 shadow">
              <CheckCircle2 className="w-3 h-3" /> Reserve Met
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-950/90 text-amber-400 border border-amber-500/50 shadow">
              Reserve Not Met
            </span>
          )}
        </div>

        {/* Watchlist Toggle */}
        <button
          onClick={handleWatchlist}
          className="absolute top-3 right-3 p-2 rounded-full bg-gray-900/80 hover:bg-red-500/20 text-gray-300 hover:text-red-500 border border-gray-700/60 transition-colors backdrop-blur-md"
        >
          <Heart className={`w-4 h-4 ${isWatchlisted ? 'fill-red-500 text-red-500' : ''}`} />
        </button>

        {/* Condition Rating */}
        <div className="absolute bottom-3 left-3 bg-gray-900/80 backdrop-blur-md border border-gray-700/80 px-2.5 py-1 rounded-lg text-xs font-semibold text-gray-300 flex items-center gap-1">
          <Award className="w-3.5 h-3.5 text-amber-400" />
          <span>Condition: {auction.conditionScore}/10</span>
        </div>

        {/* Countdown Overlay */}
        <div className="absolute bottom-3 right-3">
          <CountdownTimer
            endTime={auction.endTime}
            status={auction.status}
            antiSnipeCount={auction.antiSnipeExtensionsCount}
            compact
          />
        </div>
      </div>

      {/* Card Content */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <div className="text-xs font-bold text-gray-400 tracking-wider uppercase mb-1">
            {auction.year} • {auction.make}
          </div>
          <h3 className="text-lg font-bold text-white group-hover:text-red-400 transition-colors line-clamp-1">
            {auction.title}
          </h3>
        </div>

        {/* Key Specs */}
        <div className="grid grid-cols-2 gap-2 py-2 border-y border-gray-800/80 text-xs">
          <div className="flex items-center gap-1.5 text-gray-400">
            <Gauge className="w-3.5 h-3.5 text-gray-500" />
            <span>{auction.engineCc} cc Engine</span>
          </div>
          <div className="flex items-center gap-1.5 text-gray-400">
            <Sparkles className="w-3.5 h-3.5 text-gray-500" />
            <span>{auction.mileage.toLocaleString()} miles</span>
          </div>
        </div>

        {/* Pricing & Bid Status */}
        <div className="flex items-center justify-between pt-1">
          <div>
            <div className="text-[11px] text-gray-400 font-medium">
              {auction.status === 'ENDED' ? 'Final Price' : 'Current Bid'}
            </div>
            <div className="text-xl font-extrabold text-white font-mono flex items-center gap-1">
              ${auction.currentPrice.toLocaleString()}
            </div>
          </div>

          <div className="flex flex-col items-end">
            <div className="text-[11px] text-gray-400 font-medium">Bids Placed</div>
            <div className="text-sm font-bold text-gray-200">{auction._count?.bids || 0} bids</div>
          </div>
        </div>

        {/* Highest bidder highlight */}
        {isWinnerCurrent && auction.status === 'LIVE' && (
          <div className="bg-emerald-950/60 border border-emerald-600/40 text-emerald-400 text-xs px-3 py-1.5 rounded-lg flex items-center justify-between font-semibold">
            <span>You are High Bidder!</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
        )}

        {/* Action Button */}
        <div className="pt-2">
          {auction.status === 'LIVE' ? (
            <div className="w-full py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 text-white text-sm font-bold flex items-center justify-center gap-2 group-hover:from-red-500 group-hover:to-amber-500 shadow-md transition-all">
              <Gavel className="w-4 h-4" /> Place Bid
            </div>
          ) : (
            <div className="w-full py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm font-semibold flex items-center justify-center gap-2 transition-all">
              View Auction Details
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};
