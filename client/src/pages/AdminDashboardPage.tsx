import React, { useState, useEffect } from 'react';
import { fetchAuctions, fetchAdminMetrics, fetchAuditLogs, overrideAuction } from '../services/api';
import { Auction, SystemMetrics, AuditLog } from '../types';
import { CreateAuctionModal } from '../components/CreateAuctionModal';
import {
  ShieldCheck,
  PlusCircle,
  Activity,
  Server,
  Play,
  Pause,
  Clock,
  Square,
  AlertOctagon,
  RefreshCw,
  Cpu,
  Database,
  FileText,
} from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [activeTab, setActiveTab] = useState<'auctions' | 'observability' | 'audit'>('auctions');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadAdminData = async () => {
    try {
      setIsLoading(true);
      const [aucRes, metRes, logRes] = await Promise.all([
        fetchAuctions({ status: 'ALL' }),
        fetchAdminMetrics(),
        fetchAuditLogs(),
      ]);
      setAuctions(aucRes.auctions);
      setMetrics(metRes.metrics);
      setAuditLogs(logRes.logs);
    } catch (err) {
      console.error('Failed to load admin data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
    const interval = setInterval(loadAdminData, 5000); // Polling every 5s for live metrics
    return () => clearInterval(interval);
  }, []);

  const handleOverride = async (auctionId: string, action: string) => {
    try {
      const res = await overrideAuction(auctionId, action);
      setActionMessage(res.message);
      loadAdminData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Failed to execute override action');
    }
  };

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Admin Header Banner */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-amber-500/30 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-xl">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white">System Admin & Observability Console</h1>
              <span className="bg-amber-500/20 text-amber-400 text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                SUPERUSER
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Live auction lifecycle control, WebSocket connection state, real-time metrics, and audit logging.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg transition-all"
          >
            <PlusCircle className="w-5 h-5" /> List New Auction
          </button>
          <button
            onClick={loadAdminData}
            className="p-3 rounded-2xl bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
            title="Refresh dashboard"
          >
            <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {actionMessage && (
        <div className="p-4 rounded-2xl bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-sm font-semibold shadow-lg">
          {actionMessage}
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-800 pb-2">
        <button
          onClick={() => setActiveTab('auctions')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'auctions'
              ? 'bg-amber-500 text-gray-950 font-extrabold shadow-md'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          <Server className="w-4 h-4" /> Auction Lifecycle Management ({auctions.length})
        </button>

        <button
          onClick={() => setActiveTab('observability')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'observability'
              ? 'bg-amber-500 text-gray-950 font-extrabold shadow-md'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          <Activity className="w-4 h-4" /> System Metrics & Health
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'audit'
              ? 'bg-amber-500 text-gray-950 font-extrabold shadow-md'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          <FileText className="w-4 h-4" /> System Audit Log Stream ({auditLogs.length})
        </button>
      </div>

      {/* Tab 1: Auction Lifecycle Management */}
      {activeTab === 'auctions' && (
        <div className="glass-card rounded-3xl p-6 border border-gray-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">Live & Scheduled Auctions Control Table</h3>
            <span className="text-xs text-gray-400">Inline operator action overrides</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="bg-gray-950/80 text-gray-400 uppercase font-bold text-[11px] border-b border-gray-800">
                <tr>
                  <th className="p-3.5">Auction Title</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Current Bid</th>
                  <th className="p-3.5">Reserve Price</th>
                  <th className="p-3.5">Extensions</th>
                  <th className="p-3.5 text-right">Lifecycle Action Overrides</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60 font-medium">
                {auctions.map((auc) => (
                  <tr key={auc.id} className="hover:bg-gray-900/50 transition-colors">
                    <td className="p-3.5 font-bold text-white flex items-center gap-3">
                      <img
                        src={auc.imageUrl}
                        alt={auc.title}
                        className="w-10 h-10 object-cover rounded-lg border border-gray-800"
                      />
                      <div>
                        <div>{auc.title}</div>
                        <div className="text-[10px] text-gray-500 font-mono">ID: {auc.id.substring(0, 8)}...</div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          auc.status === 'LIVE'
                            ? 'bg-red-950 text-red-400 border border-red-800'
                            : auc.status === 'SCHEDULED'
                            ? 'bg-blue-950 text-blue-400 border border-blue-800'
                            : 'bg-gray-900 text-gray-400 border border-gray-700'
                        }`}
                      >
                        {auc.status}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-sm font-bold text-white">
                      ${auc.currentPrice.toLocaleString()}
                    </td>
                    <td className="p-3.5 font-mono text-xs text-amber-400">
                      ${auc.reservePrice.toLocaleString()}
                      <span className="block text-[10px] text-gray-400">
                        {auc.isReserveMet ? '✓ Met' : '✗ Unmet'}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs text-amber-300 font-mono">
                      {auc.antiSnipeExtensionsCount}x
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {auc.status !== 'LIVE' && auc.status !== 'ENDED' && (
                          <button
                            onClick={() => handleOverride(auc.id, 'START')}
                            className="p-1.5 rounded-lg bg-emerald-950 text-emerald-400 hover:bg-emerald-900 border border-emerald-800 text-[11px] font-bold flex items-center gap-1"
                            title="Force Start Auction"
                          >
                            <Play className="w-3.5 h-3.5" /> Start
                          </button>
                        )}
                        {auc.status === 'LIVE' && (
                          <button
                            onClick={() => handleOverride(auc.id, 'PAUSE')}
                            className="p-1.5 rounded-lg bg-blue-950 text-blue-400 hover:bg-blue-900 border border-blue-800 text-[11px] font-bold flex items-center gap-1"
                            title="Pause Auction"
                          >
                            <Pause className="w-3.5 h-3.5" /> Pause
                          </button>
                        )}
                        {auc.status === 'LIVE' && (
                          <button
                            onClick={() => handleOverride(auc.id, 'EXTEND_5M')}
                            className="p-1.5 rounded-lg bg-amber-950 text-amber-400 hover:bg-amber-900 border border-amber-800 text-[11px] font-bold flex items-center gap-1"
                            title="Add +5 Minutes"
                          >
                            <Clock className="w-3.5 h-3.5" /> +5m
                          </button>
                        )}
                        {auc.status === 'LIVE' && (
                          <button
                            onClick={() => handleOverride(auc.id, 'END_NOW')}
                            className="p-1.5 rounded-lg bg-red-950 text-red-400 hover:bg-red-900 border border-red-800 text-[11px] font-bold flex items-center gap-1"
                            title="End Auction Immediately"
                          >
                            <Square className="w-3.5 h-3.5" /> End
                          </button>
                        )}
                        {auc.status !== 'CANCELLED' && auc.status !== 'ENDED' && (
                          <button
                            onClick={() => handleOverride(auc.id, 'CANCEL')}
                            className="p-1.5 rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 text-[11px] font-bold flex items-center gap-1"
                            title="Cancel Auction"
                          >
                            <AlertOctagon className="w-3.5 h-3.5" /> Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: System Metrics & Health */}
      {activeTab === 'observability' && metrics && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="glass-card rounded-3xl p-6 border border-gray-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-400 font-semibold">
                <span>Active WebSockets</span>
                <Activity className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-3xl font-extrabold text-white font-mono">{metrics.activeWebsockets}</div>
              <div className="text-[11px] text-emerald-400 font-medium">Real-time socket subscribers</div>
            </div>

            <div className="glass-card rounded-3xl p-6 border border-gray-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-400 font-semibold">
                <span>Total HTTP Requests</span>
                <Server className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-3xl font-extrabold text-white font-mono">{metrics.totalRequests}</div>
              <div className="text-[11px] text-blue-400 font-medium">API Throughput count</div>
            </div>

            <div className="glass-card rounded-3xl p-6 border border-gray-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-400 font-semibold">
                <span>Total Bids Processed</span>
                <Clock className="w-4 h-4 text-red-400" />
              </div>
              <div className="text-3xl font-extrabold text-white font-mono">{metrics.totalBidsPlaced}</div>
              <div className="text-[11px] text-red-400 font-medium">Atomic bids executed</div>
            </div>

            <div className="glass-card rounded-3xl p-6 border border-gray-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-400 font-semibold">
                <span>Node Heap Memory</span>
                <Cpu className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-3xl font-extrabold text-amber-400 font-mono">{metrics.memoryUsageMb} MB</div>
              <div className="text-[11px] text-gray-400 font-medium">System Uptime: {metrics.uptimeSeconds}s</div>
            </div>
          </div>

          {/* Database Health Card */}
          <div className="glass-card rounded-3xl p-6 border border-gray-800 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-emerald-950 text-emerald-400 border border-emerald-800">
                <Database className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white">SQLite Production Database (Prisma ORM)</h4>
                <p className="text-xs text-gray-400">
                  Status: Healthy • Mutex Concurrency Lock: Active • Thread Safe
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-950 text-emerald-400 border border-emerald-500/50">
              OPERATIONAL 100%
            </span>
          </div>
        </div>
      )}

      {/* Tab 3: System Audit Log Stream */}
      {activeTab === 'audit' && (
        <div className="glass-card rounded-3xl p-6 border border-gray-800 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" /> System Audit Trail Stream
          </h3>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-2xl bg-gray-950/80 border border-gray-800 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-gray-800 font-mono text-[11px] font-bold text-amber-400">
                      {log.action}
                    </span>
                    <span className="text-gray-300 font-semibold">{log.entityType} ({log.entityId})</span>
                  </div>
                  <div className="text-gray-500 text-[11px]">
                    Actor: {log.actor?.name || 'System Auto'} • Details: {log.detailsJson}
                  </div>
                </div>
                <div className="text-[10px] text-gray-500 font-mono whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Auction Modal */}
      <CreateAuctionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={loadAdminData}
      />
    </div>
  );
};
