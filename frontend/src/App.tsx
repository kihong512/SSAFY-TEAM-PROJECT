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
import { Footer } from "./components/Footer";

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
          {/* Global Background */}
          <div className="fixed inset-0 z-0 pointer-events-none bg-[#C4FAFF]">
            <div className="absolute inset-0 bg-gradient-to-br from-[#E0F7FA] via-[#E1BEE7] to-[#FFF9C4] opacity-80"></div>
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.4)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.4)_1px,transparent_1px)] bg-[size:40px_40px]"></div>
          </div>

          <style>{`
            .custom-scrollbar::-webkit-scrollbar { width: 16px; height: 16px; }
            .custom-scrollbar::-webkit-scrollbar-track { background: #E0E7FF; border-left: 2px solid #fff; }
            .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #6797f6ff; border: 3px solid #E0E7FF; border-radius: 8px; }
            .custom-scrollbar::-webkit-scrollbar-thumb:hover { background-color: #6797f6ff; }
            .font-pixel { font-family: 'VT323', monospace; }
            .font-rounded { font-family: 'Quicksand', sans-serif; }
          `}</style>

          {/* 메인 컨테이너 */}
          <div className="relative z-10 flex flex-col h-screen max-w-[1400px] mx-auto w-full p-2 md:p-4 gap-2">

            {/* 상단 헤더 */}
            <Header />

            {/* 메인 콘텐츠 영역 */}
            <div className="flex-1 overflow-y-auto custom-scrollbar pb-16 pt-1 flex flex-col gap-2">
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

            {/* Footer */}
            <Footer />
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
