import { useState } from "react";
import { useParams } from "react-router-dom";
import { NewsFeed } from "../components/NewsFeed";
import { StockDetailCenter } from "../components/StockDetailCenter";
import { DiscussionBoard } from "../components/DiscussionBoard";
import { useMarket } from "../context/MarketContext";

import type { User } from "../types";

interface StockDetailProps {
  user: User;
  onTrade: (stockId: string, stockName: string, quantity: number, isBuy: boolean, price: number) => void;
}

export function StockDetail({ user, onTrade }: StockDetailProps) {
  const { id } = useParams<{ id: string }>();
  const { stocks } = useMarket();
  const stock = stocks.find(s => s.id === id);

  // Mobile tab state
  const [activeTab, setActiveTab] = useState<"detail" | "discussion">("detail");

  if (!stock) {
    if (stocks.length === 0) return <div className="text-white font-pixel text-center mt-10">INITIALIZING MARKET DATA...</div>;
    return <div className="text-red-500 font-pixel text-center mt-10">ERROR: ASSET_NOT_FOUND</div>;
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-2 gap-2 relative z-10">
      {/* Mobile Tab Navigation (visible on xl and below) */}
      <div className="xl:hidden flex gap-2 bg-white/90 backdrop-blur-md p-2 rounded-lg border border-gray-200 shadow-sm">
        <button
          onClick={() => setActiveTab("detail")}
          className={`flex-1 px-4 py-2 rounded-lg font-bold text-sm transition-all ${activeTab === "detail"
              ? "bg-blue-500 text-white shadow-md"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
        >
          📊 종목 정보
        </button>
        <button
          onClick={() => setActiveTab("discussion")}
          className={`flex-1 px-4 py-2 rounded-lg font-bold text-sm transition-all ${activeTab === "discussion"
              ? "bg-blue-500 text-white shadow-md"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
        >
          💬 토론방
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden gap-6 relative z-10 min-h-0">
        {/* Left Sidebar: News Feed (Persistent on desktop) */}
        <div className="hidden xl:block w-64 shrink-0 h-full relative z-20">
          <NewsFeed />
        </div>

        {/* Center: Stock Detail & Chart */}
        <div className={`flex-1 flex flex-col gap-4 overflow-hidden min-w-0 relative z-20 ${activeTab === "detail" ? "" : "hidden xl:flex"
          }`}>
          <StockDetailCenter stock={stock} user={user} onTrade={onTrade} />
        </div>

        {/* Right Sidebar: Discussion Board */}
        <div className={`w-full xl:w-64 shrink-0 flex-col overflow-hidden h-full z-20 ${activeTab === "discussion" ? "flex" : "hidden xl:flex"
          }`}>
          <DiscussionBoard stockName={stock.name} stockId={stock.id} />
        </div>
      </div>
    </div>
  );
}