import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Header } from "./components/Header";
import { Dashboard } from "./pages/Dashboard";
import { StockDetail } from "./pages/StockDetail";
import { StreamingPage } from "./pages/StreamingPage";
import { MyPage } from "./pages/MyPage";
import { EntryScreen } from "./pages/EntryScreen";
import { Footer } from "./components/Footer"; // 1. Footer 임포트 추가
import { CURRENT_USER, type User, STOCKS } from "./data/mockData";
import { Toaster } from "./components/ui/sonner";
import "./styles/fonts.css";

import { MarketProvider } from "./context/MarketContext";

export default function App() {
  const [user, setUser] = useState<User>(CURRENT_USER);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLogin = (nickname: string) => {
    setUser(prev => ({ ...prev, nickname }));
    setIsLoggedIn(true);
  };

  const handleBankruptcy = () => {
    setUser(prev => ({
      ...prev,
      balance: 10000000,
      portfolio: [],
      roi: 0,
      bankruptcyCount: (prev.bankruptcyCount || 0) + 1
    }));
  };

  const handleTrade = (stockId: string, quantity: number, isBuy: boolean, price: number) => {
    setUser(prev => {
      let newBalance = prev.balance;
      let newPortfolio = [...(prev.portfolio || [])];
      let newTransactions = [...(prev.transactions || [])];
      const totalCost = price * quantity;
      const stockName = STOCKS.find(s => s.id === stockId)?.name || stockId;
      const timestamp = new Date().toLocaleString();

      if (isBuy) {
        if (newBalance >= totalCost) {
          newBalance -= totalCost;
          const existingItemIndex = newPortfolio.findIndex(p => p.stockId === stockId);
          if (existingItemIndex >= 0) {
            const item = newPortfolio[existingItemIndex];
            const newQuantity = item.quantity + quantity;
            const newAveragePrice = ((item.averagePrice * item.quantity) + totalCost) / newQuantity;
            newPortfolio[existingItemIndex] = { ...item, quantity: newQuantity, averagePrice: newAveragePrice };
          } else {
            newPortfolio.push({ stockId, quantity, averagePrice: price });
          }
          newTransactions.push({ id: `tx-${Date.now()}`, stockId, stockName, type: 'buy', quantity, price, timestamp });
        } else return prev;
      } else {
        const existingItemIndex = newPortfolio.findIndex(p => p.stockId === stockId);
        if (existingItemIndex >= 0 && newPortfolio[existingItemIndex].quantity >= quantity) {
          newBalance += totalCost;
          const item = newPortfolio[existingItemIndex];
          const newQuantity = item.quantity - quantity;
          if (newQuantity === 0) newPortfolio.splice(existingItemIndex, 1);
          else newPortfolio[existingItemIndex] = { ...item, quantity: newQuantity };
          newTransactions.push({ id: `tx-${Date.now()}`, stockId, stockName, type: 'sell', quantity, price, timestamp });
        } else return prev;
      }
      return { ...prev, balance: newBalance, portfolio: newPortfolio, transactions: newTransactions };
    });
  };

  return (
    <MarketProvider>
      <BrowserRouter>
        <Toaster position="top-right" expand={false} richColors />
        {!isLoggedIn ? (
          <Routes>
            <Route path="*" element={<EntryScreen onLogin={handleLogin} />} />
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
              .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #F72585; border: 3px solid #E0E7FF; border-radius: 8px; }
              .custom-scrollbar::-webkit-scrollbar-thumb:hover { background-color: #D00060; }
              .font-pixel { font-family: 'VT323', monospace; }
              .font-rounded { font-family: 'Quicksand', sans-serif; }
            `}</style>

            {/* 2. 메인 컨테이너 구조 수정 */}
            // App.tsx 내부의 레이아웃 부분
            <div className="relative z-10 flex flex-col h-screen max-w-[1400px] mx-auto w-full p-2 md:p-4 gap-2">

              {/* 상단 헤더 */}
              <Header user={user} />

              {/* 메인 콘텐츠 영역: 여기에 스크롤과 여백을 설정합니다. */}
              <div className="flex-1 overflow-y-auto custom-scrollbar 
                              /* 1. 하단 여백을 충분히(pb-24) 주어 Footer 공간을 확보합니다. */
                              pb-16 pt-1 
                              /* 2. 섹션들이 헤더 쪽으로 바짝 붙도록 간격을 조정합니다. */
                              flex flex-col gap-2">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/stock/:id" element={<StockDetail user={user} onTrade={handleTrade} />} />
                  <Route path="/stream/:userId" element={<StreamingPage user={user} onTrade={handleTrade} />} />
                  <Route path="/mypage" element={<MyPage user={user} onBankruptcy={handleBankruptcy} />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>

              {/* 3. Footer는 최하단에 배치 (컴포넌트로 유지) */}
              <Footer />
            </div>
          </div>
        )}
      </BrowserRouter>
    </MarketProvider>
  );
}