import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { AuctionGridPage } from './pages/AuctionGridPage';
import { AuctionDetailPage } from './pages/AuctionDetailPage';
import { BuyerDashboardPage } from './pages/BuyerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const ProtectedAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="text-center py-20 text-gray-400">Loading...</div>;
  if (!user || user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return <>{children}</>;
};

export const AppContent: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#0b0f19] text-gray-100 selection:bg-red-500 selection:text-white">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<AuctionGridPage />} />
          <Route path="/auction/:id" element={<AuctionDetailPage />} />
          <Route path="/dashboard" element={<BuyerDashboardPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminDashboardPage />
              </ProtectedAdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800/80 bg-gray-950 py-6 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>© 2026 ApexBids Live Superbike Auction Platform. Production Engineering Assignment.</div>
          <div className="flex items-center gap-4 text-gray-400">
            <span className="hover:text-white cursor-pointer">Architecture</span>
            <span className="hover:text-white cursor-pointer">API Docs</span>
            <span className="hover:text-white cursor-pointer">Observability (/health)</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
