import { NewsFeed } from "../components/NewsFeed";
import { TradingFloor } from "../components/TradingFloor";
import { Leaderboard } from "../components/Leaderboard";

import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { useEffect, useState } from "react";
import { fetchRankings, type LeaderboardEntry } from "../api/rankingApi";

export function Dashboard() {
  const navigate = useNavigate();
  const { user } = useUser();
  const [rankings, setRankings] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    const loadRankings = async () => {
      try {
        const apiData = await fetchRankings();
        // Transform API data to Component data
        const transformed: LeaderboardEntry[] = apiData.map(entry => ({
          rank: entry.rank,
          nickname: entry.nickname,
          roi: entry.roi,
          totalBalance: entry.totalBalance,
          isLive: entry.isLive,
          isUser: entry.nickname === user.nickname
        }));
        setRankings(transformed);
      } catch (err) {
        console.error("Failed to load rankings", err);
      }
    };

    loadRankings();

    // Optional: Refresh periodically
    const interval = setInterval(loadRankings, 30000); // 30 seconds
    return () => clearInterval(interval);
  }, [user.nickname]);

  const handleStockClick = (stockId: string) => {
    navigate(`/stock/${stockId}`);
  };

  const handleLiveClick = (nickname: string) => {
    // Check if the current user is the one clicking their own broadcast button
    // AND they are actually in the top 3
    const targetEntry = rankings.find(e => e.nickname === nickname);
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
        <NewsFeed />
      </div>

      {/* Center: Stock Market */}
      <div className="h-full min-h-0">
        <TradingFloor onStockClick={handleStockClick} />
      </div>

      {/* Right Sidebar: Live Ranking */}
      <div className="h-full min-h-0 hidden md:block">
        <Leaderboard
          entries={rankings}
          onLiveClick={handleLiveClick}
          currentUserNickname={user.nickname}
        />
      </div>
    </div>
  );
}
