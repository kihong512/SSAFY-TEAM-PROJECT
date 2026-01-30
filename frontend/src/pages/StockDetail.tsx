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
    <div className="flex-1 flex overflow-hidden p-2 gap-6 relative z-10">
      {/* Left Sidebar: News Feed (Persistent) */}
      <div className="hidden xl:block w-64 shrink-0 h-full relative z-20">
        <NewsFeed />
      </div>

      {/* Center: Stock Detail & Chart */}
      <div className="flex-1 flex flex-col gap-4 overflow-hidden min-w-0 relative z-20">
        <StockDetailCenter stock={stock} user={user} onTrade={onTrade} />
      </div>

      {/* Right Sidebar: Discussion Board */}
      <div className="hidden xl:flex w-64 shrink-0 flex-col overflow-hidden h-full z-20">
        <DiscussionBoard stockName={stock.name} stockId={stock.id} />
      </div>
    </div>
  );
}