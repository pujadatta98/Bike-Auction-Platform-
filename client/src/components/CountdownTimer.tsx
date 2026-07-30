import React, { useState, useEffect } from 'react';
import { Clock, ShieldAlert } from 'lucide-react';

interface CountdownTimerProps {
  endTime: string;
  status: string;
  antiSnipeCount?: number;
  compact?: boolean;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  endTime,
  status,
  antiSnipeCount = 0,
  compact = false,
}) => {
  const [timeLeft, setTimeLeft] = useState<{
    hours: number;
    minutes: number;
    seconds: number;
    totalMs: number;
    isExpired: boolean;
  }>({ hours: 0, minutes: 0, seconds: 0, totalMs: 0, isExpired: false });

  useEffect(() => {
    const calculateTime = () => {
      const target = new Date(endTime).getTime();
      const now = new Date().getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0, totalMs: 0, isExpired: true });
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds, totalMs: diff, isExpired: false });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [endTime]);

  if (status === 'ENDED' || timeLeft.isExpired) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-gray-800 text-gray-400 border border-gray-700">
        <Clock className="w-3.5 h-3.5" /> Bidding Ended
      </span>
    );
  }

  if (status === 'SCHEDULED') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-blue-950 text-blue-400 border border-blue-800">
        <Clock className="w-3.5 h-3.5" /> Upcoming
      </span>
    );
  }

  const isCritical = timeLeft.totalMs < 2 * 60 * 1000; // Under 2 mins
  const isWarning = timeLeft.totalMs < 5 * 60 * 1000; // Under 5 mins

  if (compact) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold border transition-colors ${
          isCritical
            ? 'bg-red-950/80 text-red-400 border-red-500 animate-pulse'
            : isWarning
            ? 'bg-amber-950/80 text-amber-400 border-amber-500'
            : 'bg-emerald-950/80 text-emerald-400 border-emerald-500/50'
        }`}
      >
        <Clock className="w-3.5 h-3.5" />
        <span>
          {String(timeLeft.hours).padStart(2, '0')}:{String(timeLeft.minutes).padStart(2, '0')}:
          {String(timeLeft.seconds).padStart(2, '0')}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <div
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border font-mono font-bold text-base shadow-lg ${
            isCritical
              ? 'bg-red-950/90 text-red-400 border-red-500 animate-pulse glow-red'
              : isWarning
              ? 'bg-amber-950/90 text-amber-300 border-amber-500/80'
              : 'bg-gray-900/90 text-emerald-400 border-emerald-500/40'
          }`}
        >
          <Clock className="w-4 h-4 text-gray-400" />
          <div className="flex gap-1 items-center">
            <span className="bg-black/40 px-2 py-0.5 rounded text-lg">{String(timeLeft.hours).padStart(2, '0')}h</span>
            <span>:</span>
            <span className="bg-black/40 px-2 py-0.5 rounded text-lg">{String(timeLeft.minutes).padStart(2, '0')}m</span>
            <span>:</span>
            <span className="bg-black/40 px-2 py-0.5 rounded text-lg">{String(timeLeft.seconds).padStart(2, '0')}s</span>
          </div>
        </div>
      </div>

      {antiSnipeCount > 0 && (
        <div className="flex items-center gap-1.5 text-[11px] text-amber-400 font-medium">
          <ShieldAlert className="w-3.5 h-3.5" /> Anti-Snipe Extended ({antiSnipeCount}x)
        </div>
      )}
    </div>
  );
};
