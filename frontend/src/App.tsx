import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Header } from "./components/Header";
import { Dashboard } from "./pages/Dashboard";
import { StockDetail } from "./pages/StockDetail";
import { StreamingPage } from "./pages/StreamingPage";
import { MyPage } from "./pages/MyPage";
import { EntryScreen } from "./pages/EntryScreen";
import { CURRENT_USER, type User, STOCKS } from "./data/mockData";
import { Toaster } from "./components/ui/sonner";
import "./styles/fonts.css";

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
      balance: 10000000, // Reset to 10 million
      portfolio: [],
      roi: 0,
      bankruptcyCount: (prev.bankruptcyCount || 0) + 1
      // Keeping transaction history for shame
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

          newTransactions.push({
            id: `tx-${Date.now()}`,
            stockId,
            stockName,
            type: 'buy',
            quantity,
            price,
            timestamp
          });
        } else {
          return prev;
        }
      } else {
        // Sell
        const existingItemIndex = newPortfolio.findIndex(p => p.stockId === stockId);
        if (existingItemIndex >= 0 && newPortfolio[existingItemIndex].quantity >= quantity) {
          newBalance += totalCost;
          const item = newPortfolio[existingItemIndex];
          const newQuantity = item.quantity - quantity;
          if (newQuantity === 0) {
            newPortfolio.splice(existingItemIndex, 1);
          } else {
            newPortfolio[existingItemIndex] = { ...item, quantity: newQuantity };
          }

          newTransactions.push({
            id: `tx-${Date.now()}`,
            stockId,
            stockName,
            type: 'sell',
            quantity,
            price,
            timestamp
          });
        } else {
          return prev;
        }
      }

      return { ...prev, balance: newBalance, portfolio: newPortfolio, transactions: newTransactions };
    });
  };

  return (
    <BrowserRouter>
      <Toaster position="top-right" expand={false} richColors />
      {!isLoggedIn ? (
        // Show Entry Screen
        <Routes>
          <Route path="*" element={<EntryScreen onLogin={handleLogin} />} />
        </Routes>
      ) : (
        // Show Main Application
        <div className="min-h-screen font-sans overflow-hidden flex flex-col relative select-none">
          {/* 
            Global Background: 
            Soft pastel gradient with a digital grid overlay, floating pixel stars, sparkles.
            Similar to image_3.png and image_4.png
          */}
          <div className="fixed inset-0 z-0 pointer-events-none bg-[#C4FAFF]">
            {/* Gradient Base */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#E0F7FA] via-[#E1BEE7] to-[#FFF9C4] opacity-80"></div>

            {/* Digital Grid Overlay */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.4)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.4)_1px,transparent_1px)] bg-[size:40px_40px]"></div>

            {/* Floating Elements */}
            <div className="absolute top-10 left-[10%] w-16 h-16 bg-white/40 blur-xl rounded-full animate-pulse"></div>
            <div className="absolute bottom-20 right-[15%] w-32 h-32 bg-[#FFD60A]/20 blur-2xl rounded-full"></div>

            {/* Pixel Sparkles (CSS generated) */}
            <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-white shadow-[0_0_10px_#fff,4px_0_0_#fff,-4px_0_0_#fff,0_4px_0_#fff,0_-4px_0_#fff] opacity-60 animate-bounce"></div>
            <div className="absolute bottom-1/3 right-1/4 w-1 h-1 bg-[#F72585] shadow-[0_0_5px_#F72585,2px_0_0_#F72585,-2px_0_0_#F72585,0_2px_0_#F72585,0_-2px_0_#F72585] opacity-50 animate-pulse"></div>
          </div>

          <style>{`
            .custom-scrollbar::-webkit-scrollbar {
              width: 16px;
              height: 16px;
            }
            .custom-scrollbar::-webkit-scrollbar-track {
              background: #E0E7FF;
              border-left: 2px solid #fff;
            }
            .custom-scrollbar::-webkit-scrollbar-thumb {
              background-color: #F72585;
              border: 3px solid #E0E7FF;
              border-radius: 8px;
            }
            .custom-scrollbar::-webkit-scrollbar-thumb:hover {
              background-color: #D00060;
            }
            
            .font-pixel {
              font-family: 'VT323', monospace;
            }
            .font-rounded {
                font-family: 'Quicksand', sans-serif;
            }
          `}</style>
          {/* Main Content Layout (Image 2 Structure) */}
          <div className="relative z-10 flex flex-col h-screen max-w-[1400px] mx-auto w-full p-2 md:p-4 gap-2 md:gap-4">

            {/* Top Header Container (Persistent) */}
            <Header user={user} />

            {/* Routes */}
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/stock/:id" element={<StockDetail user={user} onTrade={handleTrade} />} />
              <Route path="/stream/:userId" element={<StreamingPage user={user} onTrade={handleTrade} />} />
              <Route path="/mypage" element={<MyPage user={user} onBankruptcy={handleBankruptcy} />} />
              {/* Redirect any unknown route to home */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

          </div>
        </div>
      )}
    </BrowserRouter>
  );
}
