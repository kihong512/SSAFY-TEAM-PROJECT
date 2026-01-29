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

  if (!stock) {
    if (stocks.length === 0) return <div className="text-white font-pixel text-center mt-10">INITIALIZING MARKET DATA...</div>;
    return <div className="text-red-500 font-pixel text-center mt-10">ERROR: ASSET_NOT_FOUND</div>;
  }

  return (
    <div className="flex-1 grid grid-cols-1 md:grid-cols-[280px_1fr_300px] gap-6 min-h-0 h-full overflow-hidden pb-4 px-4">
      {/* Left Sidebar: News Feed (Persistent) */}
      <div className="h-full min-h-0 hidden md:block overflow-hidden relative">
        <NewsFeed />
      </div>

      {/* Center: Stock Detail & Chart */}
      <div className="h-full min-h-0 overflow-hidden relative z-10 flex flex-col">
        <StockDetailCenter stock={stock} user={user} onTrade={onTrade} />
      </div>

      {/* Right Sidebar: Discussion Board */}
      <div className="h-full min-h-0 hidden md:block overflow-hidden relative">
        <DiscussionBoard stockName={stock.name} stockId={stock.id} />
      </div>
    </div>
  );
}