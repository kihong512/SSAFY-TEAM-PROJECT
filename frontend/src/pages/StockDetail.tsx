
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
    <div className="flex-1 grid grid-cols-1 md:grid-cols-[260px_1fr_260px] gap-4 min-h-0 pb-2">
      {/* Left Sidebar: News Feed (Persistent) */}
      <div className="h-full min-h-0 hidden md:block">
        <NewsFeed news={NEWS_FEED} />
      </div>

      {/* Center: Stock Detail & Chart */}
      <div className="h-full min-h-0">
        <StockDetailCenter stock={stock} user={user} onTrade={onTrade} />
      </div>

      {/* Right Sidebar: Discussion Board */}
      <div className="h-full min-h-0 hidden md:block">
        <DiscussionBoard stockName={stock.name} stockId={stock.id} />
      </div>
    </div>
  );
}