import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Footer } from "./components/Footer";
import { AdminDashboard } from "./pages/AdminDashboard";
import { Toaster } from "./components/ui/sonner";
import { StockDetail } from "./pages/StockDetail";
import { StreamingPage } from "./pages/StreamingPage";
import { MyPage } from "./pages/MyPage";
import { EntryScreen } from "./pages/EntryScreen";
import { Dashboard } from "./pages/Dashboard"; // Assuming Dashboard is imported
import { Header } from "./components/Header"; // Assuming Header is imported
import { MarketProvider } from "./contexts/MarketContext"; // Assuming MarketProvider is imported
import { UserProvider } from "./contexts/UserContext"; // Assuming UserProvider is imported
import { useState } from "react"; // Assuming useState is imported

function AppRoutes() {
  const [user, setUser] = useState(null); // Placeholder for user state
  const trade = () => console.log("Trade function called"); // Placeholder for trade function
  const bankruptcy = () => console.log("Bankruptcy function called"); // Placeholder for bankruptcy function

  return (
    <BrowserRouter>
      {user === null ? (
        <EntryScreen setUser={setUser} />
      ) : (
        <div className="relative min-h-screen bg-gradient-to-br from-gray-900 to-black text-white font-sans">
          <Toaster richColors position="top-right" />
          <div className="relative z-10 flex flex-col h-screen max-w-[1400px] mx-auto w-full p-2 md:p-4 gap-2">

            {/* 상단 헤더 */}
            <Header user={user} />

            {/* 메인 콘텐츠 영역 */}
            <div className="flex-1 overflow-y-auto custom-scrollbar pb-16 pt-1 flex flex-col gap-2">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/stock/:id" element={<StockDetail user={user} onTrade={trade} />} />
                <Route path="/stream/:userId" element={<StreamingPage />} />
                <Route path="/mypage" element={<MyPage user={user} onBankruptcy={bankruptcy} />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div >

            <Footer />
          </div >
        </div >
      )}
    </BrowserRouter >
  );
}

export default function App() {
  console.log("📱 App 컴포넌트 렌더링");
  return (
    <MarketProvider>
      <UserProvider>
        <AppRoutes />
      </UserProvider>
    </MarketProvider>
  );
}
