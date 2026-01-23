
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
    if (stocks.length === 0) return <div>Loading...</div>; // Or better loading state
    return <div>Stock not found</div>;
  }

  return (
    <div className="flex-1 grid grid-cols-[260px_1fr_260px] gap-4 min-h-0 h-full overflow-hidden pb-2">
      {/* Left Sidebar: News Feed (Persistent) */}
      <div className="h-full min-h-0 hidden md:block overflow-hidden rounded-xl shadow-[0_0_15px_rgba(30,58,138,0.1)]">
        <NewsFeed />
      </div>

      {/* Center: Stock Detail & Chart */}
      <div className="h-full min-h-0 overflow-hidden relative z-10">
        <StockDetailCenter stock={stock} user={user} onTrade={onTrade} />
      </div>

      {/* Right Sidebar: Discussion Board */}
      <div className="h-full min-h-0 hidden md:block overflow-hidden rounded-xl shadow-[0_0_15px_rgba(251,191,36,0.1)]">
        <DiscussionBoard stockName={stock.name} stockId={stock.id} />
      </div>
    </div>
  );
}