import { NewsFeed } from "../components/NewsFeed";
import { TradingFloor } from "../components/TradingFloor";
import { Leaderboard } from "../components/Leaderboard";
import { NEWS_FEED, STOCKS, LEADERBOARD } from "../data/mockData";
import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";

export function Dashboard() {
  const navigate = useNavigate();
  const { user } = useUser();

  const handleStockClick = (stockId: string) => {
    navigate(`/stock/${stockId}`);
  };

  const handleLiveClick = (nickname: string) => {
    // Check if the current user is the one clicking their own broadcast button
    // AND they are actually in the top 3
    const targetEntry = LEADERBOARD.find(e => e.nickname === nickname);
    const isSelf = user.nickname === nickname;
    const isTopRanker = targetEntry && targetEntry.rank <= 3;

    // Only allow broadcaster mode if it's self AND they are top 3
    const canBroadcast = isSelf && isTopRanker;

    navigate(`/stream/${encodeURIComponent(nickname)}`, {
      state: { isBroadcaster: canBroadcast }
    });
  };

  return (
    <div className="flex-1 grid grid-cols-1 md:grid-cols-[260px_1fr_260px] gap-4 min-h-0 pb-2">
      {/* Left Sidebar: News Feed */}
      <div className="h-full min-h-0 hidden md:block">
        <NewsFeed news={NEWS_FEED} />
      </div>

      {/* Center: Stock Market */}
      <div className="h-full min-h-0">
        <TradingFloor onStockClick={handleStockClick} />
      </div>

      {/* Right Sidebar: Live Ranking */}
      <div className="h-full min-h-0 hidden md:block">
        <Leaderboard
          entries={LEADERBOARD}
          onLiveClick={handleLiveClick}
          currentUserNickname={user.nickname}
        />
      </div>
    </div>
  );
}
