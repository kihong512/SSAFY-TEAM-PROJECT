import type { LeaderboardEntry } from "../api/rankingApi";
import { RetroCard } from "./ui/RetroCard";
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
        <div className="h-full flex flex-col relative overflow-hidden">
            <RetroCard variant="game-panel" title="RANKING" className="h-full flex flex-col relative">

                {/* 
                    Absolute Inset Layout Strategy:
                    Forces the content to fill the exact dimensions of the RetroCard content area.
                */}
                <div className="absolute inset-0 flex flex-col">

                    {/* 1. Static Content: Top 3 Podium (Fixed Top) */}
                    <div className="bg-white p-4 pb-2 border-b-2 border-dashed border-[#FDE047] z-10 shrink-0">
                        <div className="flex flex-col gap-2">
                            {topThree.map((entry) => {
                                const isMyTopRank = currentUserNickname === entry.nickname;
                                return (
                                    <div key={entry.rank} className="relative group">
                                        <div className={`
                                        flex items-center gap-2 p-2 border-[2px] border-black transition-transform hover:-translate-y-0.5 bg-white rounded-none
                                        ${entry.rank === 1 ? 'shadow-[0_0_10px_#FCD34D] border-[#FCD34D]' : ''}
                                        ${entry.rank === 2 ? 'shadow-[0_0_10px_#94A3B8] border-[#94A3B8]' : ''}
                                        ${entry.rank === 3 ? 'shadow-[0_0_10px_#FDA4AF] border-[#FDA4AF]' : ''}
                                        ${entry.isUser ? 'ring-2 ring-purple-500 ring-offset-2' : ''}
                                    `}>
                                            <div className="w-8 h-8 flex items-center justify-center text-xl shrink-0">
                                                {entry.rank === 1 && "🥇"}
                                                {entry.rank === 2 && "🥈"}
                                                {entry.rank === 3 && "🥉"}
                                            </div>

                                            <div className="flex flex-col flex-1 min-w-0">
                                                <span className="font-pixel text-lg text-[#171717] truncate leading-tight">{entry.nickname}</span>
                                                {entry.rank === 1 && (
                                                    <span className="font-rounded text-[9px] font-bold text-[#CA8A04] uppercase tracking-wider animate-pulse leading-none">
                                                        ★ Top ★
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex flex-col items-end gap-1">
                                                <div className="bg-[#FEF08A] text-black border border-black/20 px-1.5 py-0.5 font-pixel text-base rounded-none leading-none">
                                                    {entry.roi}%
                                                </div>
                                                <button
                                                    onClick={() => onLiveClick?.(entry.nickname)}
                                                    className={`cursor-pointer ${isMyTopRank ? 'bg-purple-600 hover:bg-purple-700' : 'bg-red-500 hover:bg-red-600'} text-white text-[9px] font-bold px-1.5 py-0.5 rounded animate-pulse flex items-center gap-1 transition-all hover:scale-105`}
                                                >
                                                    {isMyTopRank ? (
                                                        <>
                                                            <span className="w-1 h-1 bg-white rounded-full inline-block"></span>
                                                            BROADCAST
                                                        </>
                                                    ) : (
                                                        <>
                                                            <span className="w-1 h-1 bg-white rounded-full inline-block"></span>
                                                            LIVE
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                        {entry.rank === 1 && (
                                            <Crown className="absolute -top-3 -right-1 text-[#EAB308] fill-[#EAB308] rotate-12 animate-bounce" size={16} />
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* 2. Scrollable Content: Ranks 4-20 */}
                    {/* flex-1 ensures it takes all remaining height. min-h-0 allows it to shrink below content size to trigger scroll. */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar bg-white p-2 min-h-0">
                        <div className="flex flex-col gap-1 bg-[#FEFCE8] border-2 border-[#FEF08A] p-1.5 rounded-none">
                            {others.map((entry) => (
                                <div
                                    key={entry.rank}
                                    className={`
                                        flex items-center justify-between border-b border-dashed border-[#FDE047] last:border-0 pb-1 last:pb-0 px-1 transition-colors h-7
                                        ${entry.isUser ? 'bg-yellow-200/50 hover:bg-yellow-200 font-bold' : 'hover:bg-white'}
                                    `}
                                >
                                    <div className="flex items-center gap-2">
                                        <span className={`font-pixel text-base w-5 text-right ${entry.isUser ? 'text-purple-600' : 'text-[#CA8A04]'}`}>#{entry.rank}</span>
                                        <span className={`font-rounded text-xs truncate max-w-[100px] ${entry.isUser ? 'text-purple-700 font-bold' : 'text-[#262626] font-bold'}`}>{entry.nickname}</span>
                                    </div>
                                    <span className={`font-pixel text-xs ${entry.roi >= 0 ? "text-[#CA8A04]" : "text-[#4F46E5]"}`}>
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
            </RetroCard>
        </div>
    );
}