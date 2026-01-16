import { NewsFeed } from "../components/NewsFeed";
import { TradingFloor } from "../components/TradingFloor";
import { Leaderboard } from "../components/Leaderboard";
import { NEWS_FEED, STOCKS, LEADERBOARD } from "../data/mockData";
import { useNavigate } from "react-router-dom";

export function Dashboard() {
  const navigate = useNavigate();

  const handleStockClick = (stockId: string) => {
    navigate(`/stock/${stockId}`);
  };

  const handleLiveClick = (nickname: string) => {
    navigate(`/stream/${encodeURIComponent(nickname)}`);
  };

  return (
    <div className="flex-1 grid grid-cols-1 md:grid-cols-[260px_1fr_260px] gap-4 min-h-0 pb-2">
      {/* Left Sidebar: News Feed */}
      <div className="h-full min-h-0 hidden md:block">
        <NewsFeed news={NEWS_FEED} />
      </div>

      {/* Center: Stock Market */}
      <div className="h-full min-h-0">
        <TradingFloor stocks={STOCKS} onStockClick={handleStockClick} />
      </div>

      {/* Right Sidebar: Live Ranking */}
      <div className="h-full min-h-0 hidden md:block">
        <Leaderboard entries={LEADERBOARD} onLiveClick={handleLiveClick} />
      </div>
    </div>
  );
}
