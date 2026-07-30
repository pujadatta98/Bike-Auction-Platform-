import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Zap, ShieldCheck, UserCheck, Wallet, Activity, Flame, LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../services/socket';

export const Navbar: React.FC = () => {
  const { user, switchUserPersona, logout } = useAuth();
  const location = useLocation();
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isPersonaOpen, setIsPersonaOpen] = useState<boolean>(false);

  useEffect(() => {
    const socket = getSocket();
    setIsConnected(socket.connected);

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-50 bg-[#0b0f19]/90 backdrop-blur-md border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-red-600 via-red-500 to-amber-500 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform glow-red">
              <Zap className="w-6 h-6 text-white fill-current" />
            </div>
            <div>
              <span className="font-display font-extrabold text-xl tracking-tight text-white">
                Apex<span className="text-red-500">Bids</span>
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                Live Superbike Auctions
              </span>
            </div>
          </Link>

          {/* Nav Links */}
          <div className="hidden md:flex items-center gap-1">
            <Link
              to="/"
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                isActive('/')
                  ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                  : 'text-gray-300 hover:text-white hover:bg-gray-800/60'
              }`}
            >
              <Flame className="w-4 h-4 text-red-500" />
              Live Auctions
            </Link>

            {user && (
              <Link
                to="/dashboard"
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                  isActive('/dashboard')
                    ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                    : 'text-gray-300 hover:text-white hover:bg-gray-800/60'
                }`}
              >
                <Wallet className="w-4 h-4 text-blue-400" />
                Buyer Dashboard
              </Link>
            )}

            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                  isActive('/admin')
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                    : 'text-gray-300 hover:text-white hover:bg-gray-800/60'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                Admin Panel & Observability
              </Link>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3">
            {/* WebSocket Indicator */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                isConnected
                  ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60'
                  : 'bg-red-950/60 text-red-400 border-red-800/60 animate-pulse'
              }`}
              title={isConnected ? 'Real-Time WebSocket Connected' : 'WebSocket Disconnected'}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-emerald-400 animate-ping' : 'bg-red-400'
                }`}
              />
              <Activity className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isConnected ? 'WS Live' : 'Reconnecting...'}</span>
            </div>

            {/* Persona Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsPersonaOpen(!isPersonaOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-700 text-xs font-semibold text-gray-200 hover:border-gray-600 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-blue-400" />
                <span>Switch Persona</span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              </button>

              {isPersonaOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl py-2 z-50 glass-card">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                    Quick Persona Switch
                  </div>
                  <button
                    onClick={() => {
                      switchUserPersona('alex');
                      setIsPersonaOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs font-medium flex items-center justify-between hover:bg-gray-800 ${
                      user?.email === 'alex@example.com' ? 'text-red-400 bg-red-950/30' : 'text-gray-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-blue-400" />
                      <div>
                        <div className="font-semibold">Alex Vance</div>
                        <div className="text-[10px] text-gray-400">Buyer 1 ($150k limit)</div>
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      switchUserPersona('sarah');
                      setIsPersonaOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs font-medium flex items-center justify-between hover:bg-gray-800 ${
                      user?.email === 'sarah@example.com' ? 'text-red-400 bg-red-950/30' : 'text-gray-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-emerald-400" />
                      <div>
                        <div className="font-semibold">Sarah Connor</div>
                        <div className="text-[10px] text-gray-400">Buyer 2 ($120k limit)</div>
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      switchUserPersona('admin');
                      setIsPersonaOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs font-medium flex items-center justify-between hover:bg-gray-800 ${
                      user?.email === 'admin@apexbids.com' ? 'text-amber-400 bg-amber-950/30' : 'text-gray-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-amber-400" />
                      <div>
                        <div className="font-semibold text-amber-400">System Admin</div>
                        <div className="text-[10px] text-gray-400">Full Operator Rights</div>
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Active User Badge */}
            {user && (
              <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 px-3 py-1.5 rounded-xl">
                <div className="text-right hidden sm:block">
                  <div className="text-xs font-bold text-gray-200 flex items-center gap-1 justify-end">
                    {user.name}
                    {user.role === 'ADMIN' && (
                      <span className="bg-amber-500/20 text-amber-400 text-[10px] px-1.5 py-0.2 rounded">
                        ADMIN
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-emerald-400 font-mono font-medium">
                    Credit: ${user.balance?.toLocaleString()}
                  </div>
                </div>
                <button
                  onClick={logout}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-gray-800 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
