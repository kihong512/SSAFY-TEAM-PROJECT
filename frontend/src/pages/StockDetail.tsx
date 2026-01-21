
import { useParams } from "react-router-dom";
import { NewsFeed } from "../components/NewsFeed";
import { StockDetailCenter } from "../components/StockDetailCenter";
import { DiscussionBoard } from "../components/DiscussionBoard";
import { NEWS_FEED, STOCKS } from "../data/mockData";
import type { User } from "../data/mockData";

interface StockDetailProps {
  user: User;
  onTrade: (stockId: string, quantity: number, isBuy: boolean, price: number) => void;
}

export function StockDetail({ user, onTrade }: StockDetailProps) {
  const { id } = useParams<{ id: string }>();
  const stock = STOCKS.find(s => s.id === id) || STOCKS[0]; // Fallback to first stock if not found

  return (
    <div className="flex-1 grid grid-cols-[260px_1fr_260px] gap-4 min-h-0 h-full overflow-hidden pb-2">
      {/* Left Sidebar: News Feed (Persistent) */}
      <div className="h-full min-h-0 hidden md:block overflow-hidden rounded-xl shadow-[0_0_15px_rgba(30,58,138,0.1)]">
        <NewsFeed news={NEWS_FEED} />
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