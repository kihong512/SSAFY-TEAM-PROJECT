import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { useEffect, useState } from "react";
import { fetchRankings, type LeaderboardEntry } from "../api/rankingApi";
import { NewsFeed } from "../components/NewsFeed";
import { TradingFloor } from "../components/TradingFloor";
import { Leaderboard } from "../components/Leaderboard";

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
    const targetEntry = rankings.find(e => e.nickname === nickname);
    const isSelf = user.nickname === nickname;
    const isTopRanker = targetEntry && targetEntry.rank <= 3;
    const canBroadcast = isSelf && isTopRanker;

    navigate(`/stream/${encodeURIComponent(nickname)}`, {
      state: { isBroadcaster: canBroadcast }
    });
  };

  return (
    <div className="flex flex-col h-full overflow-hidden w-full bg-transparent text-[var(--color-text-primary)] selection:bg-[var(--color-primary)] selection:text-white">
      {/* Main Content Area - Refined Padding/Gap */}
      <div className="flex-1 flex overflow-hidden p-2 gap-6 relative z-10">

        {/* Background Pattern (Subtle overlay) */}
        <div className="absolute inset-0 pointer-events-none opacity-5"
          style={{ backgroundImage: 'linear-gradient(var(--color-primary) 1px, transparent 1px), linear-gradient(90deg, var(--color-primary) 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
        </div>

        {/* Left: News (Fixed Width) */}
        <div className="hidden xl:block w-64 shrink-0 h-full relative z-20">
          <NewsFeed />
        </div>

        {/* Center: Stock Terminal (Flex Grow) */}
        <div className="flex-1 flex flex-col gap-4 overflow-hidden min-w-0 relative z-20">

          <div className="flex-1 rounded-xl overflow-hidden shadow-2xl relative">
            {/* Main Terminal Container */}
            <TradingFloor onStockClick={handleStockClick} />
          </div>
        </div>

        {/* Right: Ranking (Fixed Width) */}
        <div className="hidden xl:flex w-64 shrink-0 flex-col overflow-hidden h-full z-20">
          <Leaderboard
            entries={rankings}
            onLiveClick={handleLiveClick}
            currentUserNickname={user.nickname}
          />
        </div>
      </div>
    </div>
  );
}
