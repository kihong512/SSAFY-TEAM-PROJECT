import type { LeaderboardEntry } from "../api/rankingApi";
import { useNavigate } from "react-router-dom";
import { Crown, Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

interface LeaderboardProps {
    entries: LeaderboardEntry[];
    onLiveClick?: (nickname: string) => void;
    currentUserNickname?: string;
}

export function Leaderboard({ entries, onLiveClick, currentUserNickname }: LeaderboardProps) {
    const navigate = useNavigate();
    const topThree = entries.filter(e => e.rank <= 3);
    const others = entries.filter(e => e.rank > 3).slice(0, 17); // Show up to rank 20
    const userEntry = entries.find(e => e.isUser);

    // Debug logging
    console.log('Leaderboard Debug:', {
        entriesCount: entries.length,
        currentUserNickname,
        userEntry,
        allEntries: entries.map(e => ({ nickname: e.nickname, isUser: e.isUser, rank: e.rank }))
    });

    return (
        <div className="h-full flex flex-col bg-white/95 backdrop-blur-sm rounded-xl overflow-hidden border-2 border-[var(--color-border)]/30 shadow-[0_8px_30px_var(--shadow-primary)]">

            {/* Header */}
            <div className="h-12 border-[var(--color-border)]/20 flex items-center justify-center gap-2 px-4 bg-[#f5f5f5] text-white">
                <span className="text-3xl">🏆</span>
                <span className="text-[#314158] font-extrabold text-xl pt-1.5 tracking-wider">
                    순위
                </span>
                <Tooltip delayDuration={0}>
                    <TooltipTrigger asChild>
                        <Info size={16} className="text-slate-400 cursor-help mt-1.5 hover:text-slate-600 transition-colors" />
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="bg-slate-900 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 rounded-2xl p-4 backdrop-blur-xl">
                        <div className="flex items-center gap-2 mb-3 border-b border-white/10 pb-2">
                            <Crown className="text-[#FFD700]" size={16} fill="currentColor" />
                            <h3 className="font-bold text-xs text-amber-200 tracking-wider">랭킹 시스템</h3>
                        </div>
                        <div className="text-[10px] text-slate-300 space-y-2 font-medium mb-2 leading-relaxed opacity-90">
                            실시간 수익률을 기준으로 순위가 산정됩니다.
                        </div>
                        <div className="text-[10px] text-slate-300 space-y-2 font-medium leading-relaxed opacity-90">
                            <p className="flex justify-between gap-4"><span>집계 기준:</span> <span className="text-white font-bold">실시간 수익률</span></p>
                            <div className="flex flex-col gap-1 mt-2 p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                                <p className="flex justify-between items-center text-sm">
                                    <span className="font-bold text-yellow-500">🏆 TOP 3 특전</span>
                                </p>
                                <ul className="list-disc list-inside space-y-0.5 mt-1 text-[10px] text-yellow-200/90">
                                    <li>방송 권한 부여</li>
                                    <li>일정 방송 시간마다 <span className="text-yellow-400 font-bold">랜덤 복권 1주</span> 지급</li>
                                </ul>
                            </div>
                        </div>
                    </TooltipContent>
                </Tooltip>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col relative">

                {/* 1. Top 3 Podium - Fixed Top */}
                <div className="p-2 space-y-1.5 bg-gradient-to-b from-white/50 to-transparent z-10 shrink-0 border-b-2 border-[var(--color-border)]/10">
                    {topThree.map((entry) => {
                        const isMyTopRank = currentUserNickname === entry.nickname;
                        const isOnline = entry.isLive;

                        const borderColor = entry.rank === 1 ? '#FFD700' : entry.rank === 2 ? '#C0C0C0' : '#CD7F32';
                        const shadowColor = entry.rank === 1 ? 'rgba(255,215,0,0.4)' : entry.rank === 2 ? 'rgba(192,192,192,0.4)' : 'rgba(205,127,50,0.4)';

                        return (
                            <div
                                key={entry.rank}
                                className="relative rounded-lg p-2 z-10 bg-white/90 backdrop-blur-sm flex items-center gap-2 transition-all hover:scale-[1.01] hover:shadow-lg"
                                style={{
                                    border: `2px solid ${borderColor}`,
                                    boxShadow: `0 2px 8px ${shadowColor}`
                                }}
                            >
                                {/* Rank Icon */}
                                <div className="text-lg">
                                    {entry.rank === 1 && "🥇"}
                                    {entry.rank === 2 && "🥈"}
                                    {entry.rank === 3 && "🥉"}
                                </div>

                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <span className="font-bold text-[#2D1B4E] truncate text-sm">{entry.nickname}</span>
                                        {entry.rank === 1 && <Crown size={12} className="text-[#FFD700] animate-bounce" />}
                                    </div>
                                    <div className={`text-xs font-mono font-bold ${entry.roi >= 0 ? 'text-[#FF4D6D]' : 'text-[#9333EA]'}`}>
                                        {entry.roi}%
                                    </div>
                                </div>

                                {/* Live Button */}
                                <button
                                    disabled={!isOnline && !isMyTopRank}
                                    onClick={() => {
                                        if (isMyTopRank) {
                                            navigate(`/stream/${encodeURIComponent(entry.nickname)}`);
                                        } else if (isOnline) {
                                            onLiveClick?.(entry.nickname);
                                        }
                                    }}
                                    className={`
                                        px-2 py-1 rounded-md text-[10px] font-bold transition-all
                                        ${isMyTopRank
                                            ? 'bg-[#FF00FF] text-white shadow-[0_0_10px_rgba(255,0,255,0.4)] animate-pulse cursor-pointer hover:scale-105'
                                            : isOnline
                                                ? 'bg-[#FF4D6D] text-white shadow-[0_0_10px_rgba(255,77,109,0.4)] animate-pulse cursor-pointer hover:scale-105'
                                                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                        }
                                    `}
                                >
                                    {isMyTopRank ? 'BROADCAST' : (isOnline ? 'LIVE' : 'OFFLINE')}
                                </button>
                            </div>
                        )
                    })}
                </div>

                {/* 2. Scrollable List Ranks 4+ */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 pt-2 space-y-1 bg-white/40">
                    {others.map((entry) => (
                        <div key={entry.rank} className="flex items-center p-2 pl-2 rounded-lg hover:bg-white/80 transition-colors border border-transparent hover:border-[var(--color-primary)]/20 text-sm gap-3">
                            <span className="text-[var(--color-text-secondary)] font-bold w-10 text-center shrink-0">#{entry.rank}</span>
                            <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                                <span className="text-[var(--color-text-primary)] font-bold text-left truncate text-sm">{entry.nickname}</span>
                                <span className={`text-xs font-bold text-left ${entry.roi > 0 ? "text-[#FF4D6D]" : "text-[var(--color-text-muted)]"}`}>
                                    {entry.roi}%
                                </span>
                            </div>
                        </div>
                    ))}
                </div>

                {/* 3. Sticky User Rank */}
                {userEntry && (
                    <div className="bg-gradient-to-r from-[var(--color-bg-secondary)] to-[var(--color-accent)] p-2 border-t-2 border-[var(--color-primary)]/30 shrink-0 flex items-center justify-between relative z-20 shadow-[0_-8px_20px_var(--shadow-light)]">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <span className="text-[var(--color-primary)] text-base font-bold shrink-0">#{userEntry.rank}</span>
                            <span className="text-[var(--color-text-primary)] font-bold text-base text-left truncate">{userEntry.nickname}</span>
                        </div>
                        <span className={`text-base font-bold text-right shrink-0 max-w-[100px] truncate ${userEntry.roi >= 0 ? "text-[var(--color-primary)]" : "text-[var(--color-text-muted)]"}`}>
                            {userEntry.roi}%
                        </span>
                    </div>
                )}
            </div>
        </div >
    );
}