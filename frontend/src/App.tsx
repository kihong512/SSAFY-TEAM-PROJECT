import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Header } from "./components/Header";
import { Dashboard } from "./pages/Dashboard";
import { StockDetail } from "./pages/StockDetail";
import { StreamingPage } from "./pages/StreamingPage";
import { MyPage } from "./pages/MyPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { EntryScreen } from "./pages/EntryScreen";
import { LoginPage } from "./pages/LoginPage";
import { Marquee } from "./components/ui/Marquee";
import { GameProgressBoard } from "./components/GameProgressBoard";


import { Toaster } from "./components/ui/sonner";
import "./styles/fonts.css";

import { MarketProvider } from "./context/MarketContext";
import { UserProvider, useUser } from "./context/UserContext";
import { BroadcastProvider } from "./context/BroadcastContext";

// Wrapper to provide user context to components that still use props (or refactor them)
function AppRoutes() {
  console.log("🚀 AppRoutes 초기화됨");
  const { user, isLoggedIn, login, trade, bankruptcy } = useUser();
  console.log("👤 사용자 상태:", { isLoggedIn, nickname: user.nickname });

  return (
    <BrowserRouter>
      <Toaster position="top-right" expand={false} richColors />
      {!isLoggedIn ? (
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<EntryScreen onLogin={login} />} />
        </Routes>
      ) : (
        <div className="min-h-screen font-sans overflow-hidden flex flex-col relative select-none">
          {/* Global Background - Warm Pastel */}
          <div className="fixed inset-0 z-0 pointer-events-none bg-gradient-to-br from-[var(--color-bg-gradient-start)] via-[var(--color-bg-primary)] to-[var(--color-bg-gradient-end)]">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.5)_2px,transparent_2px),linear-gradient(90deg,rgba(255,255,255,0.5)_2px,transparent_2px)] bg-[size:60px_60px] opacity-40"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-white/20 to-transparent"></div>
          </div>

          <style>{`
            .custom-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
            .custom-scrollbar::-webkit-scrollbar-track { background: rgba(243, 244, 246, 0.5); border-left: 1px solid #fff; }
            .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #374151; border: 2px solid rgba(243, 244, 246, 0.5); border-radius: 4px; }
            .custom-scrollbar::-webkit-scrollbar-thumb:hover { background-color: #1F2937; }
            .font-pixel { font-family: 'VT323', monospace; }
            .font-rounded { font-family: 'Quicksand', sans-serif; }
          `}</style>

          {/* 메인 컨테이너 */}
          <div className="relative z-10 flex flex-col h-screen max-w-[1400px] mx-auto w-full p-2 md:p-4 gap-0.5 pb-14">

            {/* 상단 헤더 */}
            <Header />

            {/* Progress Bars Container */}
            <div className="flex flex-col gap-0.5 shrink-0">
              {/* Session Progress Bar */}
              <div
                className="h-3 w-full bg-white/80 backdrop-blur-sm border border-[var(--color-border)] rounded-full relative overflow-hidden shadow-[0_0_10px_var(--shadow-primary)]"
                title="Current session progress: Day 3 out of 5 days (60% complete)"
              >
                {/* Gradient Bar */}
                <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-[var(--color-primary-light)] via-[var(--color-primary)] to-[var(--color-secondary)] w-[60%] animate-pulse" />

                {/* Scanline/Glint */}
                <div className="absolute inset-0 w-full h-full bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.6)_50%,transparent_100%)] translate-x-[-100%] animate-[shimmer_3s_infinite]" />

                {/* Text */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[10px] font-mono font-bold text-[var(--color-text-primary)] drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)] tracking-wider z-10">
                    SESSION: DAY 3/5
                  </span>
                </div>
              </div>

              {/* Daily Cycle Progress */}
              <GameProgressBoard gameStartTime={Date.now() - 300000} />
            </div>

            {/* 메인 콘텐츠 영역 */}
            <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-2">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/dashboard" element={<Dashboard />} />

                {/* Admin Only Route */}
                <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                  <Route path="/admin" element={<AdminDashboard />} />
                </Route>

                <Route path="/stock/:id" element={<StockDetail user={user} onTrade={trade} />} />
                <Route path="/stream/:userId" element={<StreamingPage />} />
                <Route path="/mypage" element={<MyPage user={user} onBankruptcy={bankruptcy} />} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </div>


          {/* Fixed Bottom Marquee */}
          <div className="fixed bottom-0 left-0 right-0 z-50">
            <Marquee />
          </div>
        </div>
      )}
    </BrowserRouter>
  );
}

export default function App() {
  console.log("📱 App 컴포넌트 렌더링");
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
