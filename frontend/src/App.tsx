import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Dashboard } from "./pages/Dashboard";
import { StockDetail } from "./pages/StockDetail";
import { StreamingPage } from "./pages/StreamingPage";
import { MyPage } from "./pages/MyPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { EntryScreen } from "./pages/EntryScreen";


import { Toaster } from "./components/ui/sonner";
import "./styles/fonts.css";

import { MarketProvider } from "./context/MarketContext";
import { UserProvider, useUser } from "./context/UserContext";
import { BroadcastProvider } from "./context/BroadcastContext";

// Wrapper to provide user context to components that still use props (or refactor them)
import { AuthenticatedLayout } from "./components/AuthenticatedLayout";

function AppRoutes() {
  const { user, isLoggedIn, login, trade, bankruptcy, isAuthChecking } = useUser();

  // 1. Initial Auth Check Loading State (Prevents Flicker)
  if (isAuthChecking) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <p className="text-slate-400 font-pixel text-sm animate-pulse">LOADING...</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Toaster position="bottom-right" expand={false} richColors />
      <Routes>
        {/* Public Route: Login */}
        <Route
          path="/login"
          element={!isLoggedIn ? <EntryScreen onLogin={login} /> : <Navigate to="/" replace />}
        />

        {/* Protected Routes: Main App */}
        <Route element={isLoggedIn ? <AuthenticatedLayout /> : <Navigate to="/login" replace />}>
          <Route path="/" element={<Dashboard />} />

          {/* Admin Only Route */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>

          <Route path="/stock/:id" element={<StockDetail user={user} onTrade={trade} />} />
          <Route path="/stream/:userId" element={<StreamingPage />} />
          <Route path="/mypage" element={<MyPage user={user} onBankruptcy={bankruptcy} />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {

  return (
    <MarketProvider>
      <UserProvider>
        <BroadcastProvider>
          <AppRoutes />
        </BroadcastProvider>
      </UserProvider>
    </MarketProvider>
  );
}
