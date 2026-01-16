import type { LeaderboardEntry } from "../data/mockData";
import { RetroCard } from "./ui/RetroCard";
import { MousePointer2, Crown } from "lucide-react";

interface LeaderboardProps {
    entries: LeaderboardEntry[];
    onLiveClick?: (nickname: string) => void;
}

export function Leaderboard({ entries, onLiveClick }: LeaderboardProps) {
    const topThree = entries.filter(e => e.rank <= 3);
    const others = entries.filter(e => e.rank > 3 && !e.isUser).slice(0, 5);
    const userEntry = entries.find(e => e.isUser);

    return (
        <div className="h-full flex flex-col relative pb-20">
            <RetroCard variant="game-panel" title="RANKING" className="h-full">
                <div className="p-4 flex-1 overflow-y-auto custom-scrollbar bg-white">

                    {/* Podium Style Top 3 */}
                    <div className="flex flex-col gap-4 mb-6">
                        {topThree.map((entry) => (
                            <div key={entry.rank} className="relative group">
                                {/* Rank Container (Sharp) */}
                                <div className={`
                             flex items-center gap-3 p-3 border-[3px] border-black transition-transform hover:-translate-y-1 bg-white rounded-none
                             ${entry.rank === 1 ? 'shadow-[0_0_15px_#FCD34D] border-[#FCD34D]' : ''}
                             ${entry.rank === 2 ? 'shadow-[0_0_15px_#94A3B8] border-[#94A3B8]' : ''}
                             ${entry.rank === 3 ? 'shadow-[0_0_15px_#FDA4AF] border-[#FDA4AF]' : ''}
                             ${entry.rank > 3 ? 'shadow-[4px_4px_0px_rgba(0,0,0,0.15)] hover:shadow-[6px_6px_0px_rgba(0,0,0,0.25)]' : ''}
                         `}>
                                    {/* Medal Icon (Pixel Style) */}
                                    <div className="w-12 h-12 flex items-center justify-center text-3xl shrink-0 filter drop-shadow-sm">
                                        {entry.rank === 1 && "🥇"}
                                        {entry.rank === 2 && "🥈"}
                                        {entry.rank === 3 && "🥉"}
                                    </div>

                                    <div className="flex flex-col flex-1 min-w-0">
                                        <span className="font-pixel text-xl text-[#171717] truncate">{entry.nickname}</span>
                                        {entry.rank === 1 && (
                                            <span className="font-rounded text-[10px] font-bold text-[#CA8A04] uppercase tracking-wider animate-pulse">
                                                ★ Top Trader ★
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex flex-col items-end gap-1">
                                        <div className="bg-[#FEF08A] text-black border border-black/20 px-2 py-1 font-pixel text-lg rounded-none">
                                            {entry.roi}%
                                        </div>
                                        <button
                                            onClick={() => onLiveClick?.(entry.nickname)}
                                            className="bg-red-500 hover:bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-[0_0_8px_rgba(239,68,68,0.6)] animate-pulse flex items-center gap-1 transition-colors"
                                        >
                                            <span className="w-1.5 h-1.5 bg-white rounded-full inline-block"></span>
                                            LIVE
                                        </button>
                                    </div>
                                </div>

                                {/* Sparkles for #1 */}
                                {entry.rank === 1 && (
                                    <>
                                        <Crown className="absolute -top-4 -right-2 text-[#EAB308] fill-[#EAB308] drop-shadow-sm rotate-12 animate-bounce" size={24} />
                                    </>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* List for Others */}
                    <div className="flex flex-col gap-2 bg-[#FEFCE8] border-2 border-[#FEF08A] p-2 rounded-none">
                        {others.map((entry) => (
                            <div key={entry.rank} className="flex items-center justify-between border-b border-dashed border-[#FDE047] last:border-0 pb-1 last:pb-0 hover:bg-white px-1 transition-colors">
                                <div className="flex items-center gap-3">
                                    <span className="font-pixel text-lg text-[#CA8A04] w-6">#{entry.rank}</span>
                                    <span className="font-rounded font-bold text-sm text-[#262626]">{entry.nickname}</span>
                                </div>
                                <span className={`font-pixel text-sm ${entry.roi >= 0 ? "text-[#CA8A04]" : "text-[#4F46E5]"}`}>
                                    {entry.roi}%
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </RetroCard>

            {/* Sticky User Rank (Sharp) */}
            {userEntry && (
                <div className="absolute bottom-0 left-0 right-0 z-30 transform translate-y-2 px-1">
                    <div className="bg-[#FEFCE8] border-[3px] border-black p-3 shadow-lg relative rounded-none">

                        {/* Pixel Cursor Pointing */}
                        <div className="absolute -top-10 right-8 animate-bounce">
                            <div className="bg-[#FDE047] text-black font-pixel text-xs px-2 py-1 border-2 border-black mb-1 shadow-[2px_2px_0_#000] rounded-none">THIS IS YOU!</div>
                            <MousePointer2 className="text-black fill-white h-8 w-8 rotate-[-15deg] drop-shadow-[2px_2px_0_rgba(0,0,0,0.2)]" />
                        </div>

                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="bg-black text-[#FEF08A] w-10 h-10 flex items-center justify-center font-pixel text-xl border-2 border-[#FDE047] shadow-sm rounded-none">
                                    #{userEntry.rank}
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-pixel text-xs text-[#525252] uppercase opacity-70">YOUR RANKING</span>
                                    <span className="font-rounded font-bold text-black text-lg">YOU</span>
                                </div>
                            </div>
                            <span className="font-pixel text-2xl text-[#CA8A04] drop-shadow-sm filter drop-shadow-[1px_1px_0_#fff]">
                                {userEntry.roi}%
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
