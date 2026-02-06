import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { useEffect, useState } from "react";
import { fetchRankings, type LeaderboardEntry } from "../api/rankingApi";
import { NewsFeed } from "../components/NewsFeed";
import { TradingFloor } from "../components/TradingFloor";
import { Leaderboard } from "../components/Leaderboard";
import { PatchNotesPopup } from "../components/PatchNotesPopup";
import { TrendingUp, Newspaper, Trophy } from "lucide-react";

export function Dashboard() {
  const navigate = useNavigate();
  const { user } = useUser();
  const [rankings, setRankings] = useState<LeaderboardEntry[]>([]);
  const [activeMobileTab, setActiveMobileTab] = useState<'trade' | 'news' | 'rank'>('trade');

  useEffect(() => {
    const loadRankings = async () => {
      try {
        const apiData = await fetchRankings();
        const transformed: LeaderboardEntry[] = apiData.map(entry => ({
          rank: entry.rank,
          nickname: entry.nickname,
          roi: entry.roi,
          totalBalance: entry.totalBalance,
          isLive: entry.isLive,
          isUser: entry.nickname === user.nickname
        }));

        // If user is not in the rankings (outside top 20), add them manually
        const userInRankings = transformed.some(entry => entry.isUser);
        if (!userInRankings && user.rank && user.rank > 0) {
          const userInitialBalance = user.initialBalance || 10000000;
          const userRoi = ((user.totalBalance - userInitialBalance) / userInitialBalance) * 100;

          transformed.push({
            rank: user.rank,
            nickname: user.nickname,
            roi: parseFloat(userRoi.toFixed(2)),
            totalBalance: user.totalBalance,
            isLive: user.isStreaming || false,
            isUser: true
          });
        }

        setRankings(transformed);
      } catch (err) {
        console.error("Failed to load rankings", err);
      }
    };

    loadRankings();
    const interval = setInterval(loadRankings, 30000);
    return () => clearInterval(interval);
  }, [user.nickname, user.rank, user.totalBalance, user.initialBalance, user.isStreaming]);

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
      {/* Patch Notes Popup */}
      <PatchNotesPopup />

      {/* Mobile Tab Bar - UI for smaller viewports */}
      <div className="lg:hidden flex p-2 gap-2 bg-white/80 backdrop-blur-md border-b border-gray-200 z-30 shrink-0">
        <button
          onClick={() => setActiveMobileTab('trade')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs transition-all ${activeMobileTab === 'trade'
            ? "bg-[#3B82F6] text-white shadow-lg scale-[1.02]"
            : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
        >
          <TrendingUp size={16} /> 거래소
        </button>
        <button
          onClick={() => setActiveMobileTab('news')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs transition-all ${activeMobileTab === 'news'
            ? "bg-[#3B82F6] text-white shadow-lg scale-[1.02]"
            : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
        >
          <Newspaper size={16} /> 뉴스
        </button>
        <button
          onClick={() => setActiveMobileTab('rank')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs transition-all ${activeMobileTab === 'rank'
            ? "bg-[#3B82F6] text-white shadow-lg scale-[1.02]"
            : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
        >
          <Trophy size={16} /> 랭킹
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden p-2 lg:p-4 gap-4 md:gap-6 relative z-10">

        {/* Background Pattern */}
        <div className="absolute inset-0 pointer-events-none opacity-5"
          style={{ backgroundImage: 'linear-gradient(var(--color-primary) 1px, transparent 1px), linear-gradient(90deg, var(--color-primary) 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
        </div>

        {/* 1. News Feed - Positioned Left on Desktop (Matched to Ranking width) */}
        <div className={`w-full lg:w-64 shrink-0 h-full lg:h-full relative z-20 transition-all duration-300 ${activeMobileTab === 'news' ? 'block' : 'hidden lg:block'
          }`}>
          <div className="h-[calc(100vh-250px)] lg:h-full">
            <NewsFeed />
          </div>
        </div>

        {/* 2. Trading Floor - Positioned Center on Desktop */}
        <div className={`flex-1 flex flex-col min-w-0 relative z-20 transition-all duration-300 ${activeMobileTab === 'trade' ? 'flex' : 'hidden lg:flex'
          }`}>
          <div className="flex-1 min-h-[500px] lg:min-h-0 rounded-xl overflow-hidden shadow-2xl relative">
            <TradingFloor onStockClick={handleStockClick} />
          </div>
        </div>

        {/* 3. Leaderboard - Positioned Right on Desktop */}
        <div className={`w-full lg:w-64 shrink-0 flex flex-col overflow-hidden h-full z-20 transition-all duration-300 ${activeMobileTab === 'rank' ? 'flex' : 'hidden lg:flex'
          }`}>
          <div className="h-[calc(100vh-250px)] lg:h-full">
            <Leaderboard
              entries={rankings}
              onLiveClick={handleLiveClick}
              currentUserNickname={user.nickname}
            />
          </div>
        </div>

      </div>
    </div>
  );
}
