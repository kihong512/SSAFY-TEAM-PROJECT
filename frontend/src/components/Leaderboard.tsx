import type { LeaderboardEntry } from "../api/rankingApi";
import { Crown } from "lucide-react";

interface LeaderboardProps {
    entries: LeaderboardEntry[];
    onLiveClick?: (nickname: string) => void;
    currentUserNickname?: string;
}

export function Leaderboard({ entries, onLiveClick, currentUserNickname }: LeaderboardProps) {
    const topThree = entries.filter(e => e.rank <= 3);
    const others = entries.filter(e => e.rank > 3).slice(0, 17); // Show up to rank 20
    const userEntry = entries.find(e => e.isUser);

    return (
        <div className="h-full flex flex-col bg-white/95 backdrop-blur-sm rounded-xl overflow-hidden border-2 border-[var(--color-border)]/30 shadow-[0_8px_30px_var(--shadow-primary)]">

            {/* Header */}
            <div className="h-12 border-b-1 border-[var(--color-border)]/20 flex items-center justify-center gap-2 px-4 bg-slate-800 text-white">
                <span className="text-2xl">🏆</span>
                <span className="text-[#ffbf00] font-mono font-extrabold text-xl tracking-wider">
                    RANKING
                </span>
            </div>

            <div className="flex-1 flex flex-col min-h-0 bg-white/50 relative">

                {/* 1. Top 3 Podium (Fixed Top) */}
                <div className="p-3 border-b-2 border-dashed border-[var(--color-border)]/20 bg-white/60 backdrop-blur-sm z-10 shrink-0">
                    <div className="flex flex-col gap-2">
                        {topThree.map((entry) => {
                            const isMyTopRank = currentUserNickname === entry.nickname;
                            return (
                                <div key={entry.rank} className="relative group">
                                    <div className={`
                                        flex items-center gap-3 p-2 border-2 transition-transform hover:-translate-y-0.5 bg-white rounded-xl
                                        ${entry.rank === 1 ? 'border-yellow-400 border-2' : ''}
                                        ${entry.rank === 2 ? 'border-gray-300 border-2' : ''}
                                        ${entry.rank === 3 ? 'border-orange-300 border-2' : ''}
                                        ${entry.isUser ? 'ring-2 ring-[var(--color-primary)] ring-offset-2' : ''}
                                    `}>
                                        <div className="w-8 h-8 flex items-center justify-center text-xl shrink-0 font-bold">
                                            {entry.rank === 1 && "🥇"}
                                            {entry.rank === 2 && "🥈"}
                                            {entry.rank === 3 && "🥉"}
                                        </div>

                                        <div className="flex flex-col flex-1 min-w-0">
                                            <span className="font-bold text-[15px] truncate leading-tight text-gray-800">{entry.nickname}</span>
                                            {entry.rank === 1 && (
                                                <span className="text-[9px] font-bold text-yellow-600 uppercase tracking-wider animate-pulse leading-none mt-0.5">
                                                    ★ Top Ranker ★
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-col items-end gap-1">
                                            <div className="font-mono font-bold text-sm text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-1.5 py-0.5 rounded">
                                                {entry.roi}%
                                            </div>
                                            <button
                                                onClick={() => onLiveClick?.(entry.nickname)}
                                                className={`cursor-pointer ${isMyTopRank ? 'bg-purple-600 hover:bg-purple-700' : 'bg-red-500 hover:bg-red-600'} text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md animate-pulse flex items-center gap-1 transition-all hover:scale-105 shadow-sm`}
                                            >
                                                <span className="w-1.5 h-1.5 bg-white rounded-lg inline-block animate-ping"></span>
                                                LIVE
                                            </button>
                                        </div>
                                    </div>
                                    {entry.rank === 1 && (
                                        <Crown className="absolute -top-3 -right-2 text-yellow-500 fill-yellow-400 rotate-12 animate-bounce drop-shadow-md" size={20} />
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* 2. Scrollable Content: Ranks 4-20 */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                    {others.map((entry) => (
                        <div
                            key={entry.rank}
                            className={`
                                flex items-center justify-between border-b border-[var(--color-border)]/10 last:border-0 p-2 rounded-lg transition-all h-9
                                ${entry.isUser ? 'bg-[var(--color-primary)]/10 font-bold border-[var(--color-primary)]/30' : 'hover:bg-white/80 bg-white/40'}
                            `}
                        >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                <span className={`font-mono text-lg font-bold w-6 text-center ${entry.isUser ? 'text-[var(--color-primary)]' : 'text-gray-400'}`}>{entry.rank}</span>
                                <span className={`font-mono font-bold text-[15px] truncate ${entry.isUser ? 'text-[var(--color-text-primary)]' : 'text-gray-600'}`}>{entry.nickname}</span>
                            </div>
                            <span className={`font-mono text-[12px] ${entry.roi >= 0 ? "text-[#CA8A04]" : "text-[#4F46E5]"}`}>
                                {entry.roi}%
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* 3. Sticky User Footer (Fixed Bottom as Flex Item) */}
            {/* shrink-0 ensures it never collapses. It sits naturally at the bottom of the flex column. */}
            {userEntry && (
                /* Slim & Sleek Sticky Footer for Benchmarking */
                <div className="shrink-0 bg-[#FFF9C4] border-t-2 border-black/10 px-3 py-1.5 shadow-[0_-4px_6px_rgba(0,0,0,0.05)] relative z-20 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="font-pixel text-xs text-[#CA8A04]">RANK</span>
                        <div className="bg-black text-[#FDE047] font-pixel text-xs px-1.5 py-0.5 border border-[#FDE047] shadow-sm">
                            #{userEntry.rank}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="font-rounded font-bold text-xs text-black/60 uppercase tracking-wide">Return</span>
                        <span className="font-pixel text-lg text-[#D97706] drop-shadow-[1px_1px_0_rgba(255,255,255,0.8)]">
                            {userEntry.roi}%
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}