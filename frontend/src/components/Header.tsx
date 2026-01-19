import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { User } from "../data/mockData";
import { Heart, Star, Battery, Info, Ticket, Trophy, Info as InfoIcon } from "lucide-react";
import { Footer } from "./Footer";
import logoImage from "../assets/images/logo.png";

interface HeaderProps {
    user: User;
}

const getClassInfo = (rank: number) => {
    if (rank <= 10) return { label: "WHALE", color: "text-[#FFD700] drop-shadow-[0_0_8px_rgba(255,215,0,0.6)]" };
    if (rank <= 20) return { label: "MASTER", color: "text-[#E0FFFF] drop-shadow-[0_0_8px_rgba(224,255,255,0.6)]" };
    if (rank <= 50) return { label: "DIAMOND", color: "text-[#7FFFD4] drop-shadow-[0_0_5px_rgba(127,255,212,0.5)]" };
    return { label: "CHALLENGER", color: "text-[#FF69B4] drop-shadow-[0_0_5px_rgba(255,105,180,0.5)]" };
};

export function Header({ user }: HeaderProps) {
    const navigate = useNavigate();
    const [showTooltip, setShowTooltip] = useState(false);

    const classInfo = getClassInfo(user.rank);
    const isPositiveRoi = user.roi >= 0;

    return (
        <>
            <style>{`
                .ticket-shape {
                    mask: radial-gradient(circle at 0 50%, transparent 12px, black 13px) 0 0 / 50% 100% no-repeat,
                          radial-gradient(circle at 100% 50%, transparent 12px, black 13px) 100% 0 / 50% 100% no-repeat;
                    mask-composite: add;
                }
                @keyframes marquee {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
                .animate-marquee {
                    animation: marquee 30s linear infinite;
                }
            `}</style>

            <header className="w-full mb-4 z-50">
                {/* 
                   Grid Layout: 3 Columns
                   Mobile: Stacked or compacted.
                   The center column contains User Info + Lottery.
                   We need to ensure Lottery right aligns with the 'Leaderboard' (assuming Leaderboard is in center col below).
                */}
                <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr_260px] gap-4 px-2 md:px-4 py-3 items-center">

                    {/* Left: Logo */}
                    <div className="hidden xl:flex justify-center items-center h-full">
                        <div className="cursor-pointer hover:scale-105 transition-transform" onClick={() => navigate("/")}>
                            <img
                                src={logoImage}
                                alt="Trade Quest Logo"
                                className="h-14 w-auto object-contain drop-shadow-lg"
                            />
                        </div>
                    </div>

                    {/* Center: User Info + Lottery Button (Now flex container to fill space) */}
                    <div className="flex flex-col md:flex-row items-center justify-between gap-3 w-full max-w-[900px] mx-auto xl:mx-0 xl:max-w-none">

                        {/* User Info Capsule - UPDATED */}
                        {/* 
                            Requirements:
                            - Rank > Class > Nickname > Balance > Profit Rate
                            - Increased Width/Height, Simplified UI
                        */}
                        <div
                            onClick={() => navigate("/mypage")}
                            className="flex-1 w-full md:w-auto bg-white/90 backdrop-blur-xl border border-white/50 h-14 md:h-16 flex items-center justify-between px-2 md:px-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] rounded-2xl cursor-pointer hover:bg-white transition-all group shrink-0 min-w-0"
                        >
                            <div className="flex items-center gap-3 md:gap-6 min-w-0 overflow-hidden">
                                {/* Rank */}
                                <div className="flex flex-col items-center min-w-[40px]">
                                    <span className="text-[10px] md:text-[10px] font-bold text-gray-400 tracking-wider">RANK</span>
                                    <div className="flex items-center gap-1">
                                        <Trophy size={14} className="text-[#FFD700]" />
                                        <span className="font-pixel text-xl md:text-2xl text-[#333]">#{user.rank}</span>
                                    </div>
                                </div>

                                <div className="h-8 w-[1px] bg-gray-200" />

                                {/* Class */}
                                <div className="flex flex-col items-start min-w-[60px]">
                                    <span className="text-[10px] md:text-[10px] font-bold text-gray-400 tracking-wider">CLASS</span>
                                    <span className={`font-pixel text-lg md:text-xl font-bold ${classInfo.color}`}>{classInfo.label}</span>
                                </div>

                                <div className="h-8 w-[1px] bg-gray-200" />

                                {/* Nickname */}
                                <div className="flex flex-col min-w-0">
                                    <span className="text-[10px] md:text-[10px] font-bold text-gray-400 tracking-wider">PLAYER</span>
                                    <span className="font-rounded font-bold text-gray-800 text-sm md:text-base truncate max-w-[80px] md:max-w-[120px]">{user.nickname}</span>
                                </div>

                                <div className="h-8 w-[1px] bg-gray-200 hidden sm:block" />

                                {/* Balance */}
                                <div className="hidden sm:flex flex-col items-end min-w-[80px]">
                                    <span className="text-[10px] md:text-[10px] font-bold text-gray-400 tracking-wider">BALANCE</span>
                                    <span className="font-pixel text-lg md:text-xl text-[#333]">₩{user.balance.toLocaleString()}</span>
                                </div>
                            </div>

                            {/* ROI - Right side of capsule */}
                            <div className={`ml-3 px-3 py-1.5 rounded-xl flex items-center gap-2 border shadow-sm ${isPositiveRoi ? "bg-red-500 border-red-400" : "bg-blue-500 border-blue-400"} text-white transition-colors`}>
                                {isPositiveRoi ? <Heart size={14} className="fill-white animate-pulse" /> : <Battery size={14} />}
                                <span className="font-pixel text-lg leading-none">{user.roi}%</span>
                            </div>
                        </div>

                        {/* Lottery Button - TICKET SHAPE, Resized, Tooltip Integration */}
                        <div className="relative shrink-0 w-full md:w-auto">
                            <button
                                className="ticket-shape outline-none w-full md:w-[320px] h-14 md:h-16 flex relative group overflow-hidden bg-[#FFD60A] hover:brightness-110 active:scale-[0.98] transition-all shadow-md items-center"
                                onClick={() => alert("Lottery Ticket System Coming Soon!")}
                            >
                                {/* Ticket Design Background Elements */}
                                <div className="absolute inset-0 border-y-2 border-dashed border-[#B49500]/30 pointer-events-none"></div>
                                <div className="absolute left-[12px] top-0 bottom-0 w-[2px] border-r-2 border-dashed border-[#B49500]/30"></div>
                                <div className="absolute right-[50px] top-0 bottom-0 w-[2px] border-l-2 border-dashed border-[#B49500]/30 hidden md:block"></div>

                                {/* Content */}
                                <div className="flex items-center justify-between w-full px-5 md:pl-6 md:pr-14 z-10">
                                    <div className="flex flex-col items-start gap-0.5">
                                        <div className="flex items-center gap-2">
                                            <span className="font-pixel text-xl md:text-2xl text-[#7A4F01] font-bold">ROUND 42</span>
                                            <div className="px-1.5 py-0.5 bg-[#FF4D4D] text-white text-[10px] font-bold rounded animate-pulse">LIVE</div>
                                        </div>
                                        <span className="font-pixel text-sm md:text-base text-[#7A4F01]/80">PRICE: 100 G / TICKET</span>
                                    </div>

                                    {/* Progress Bar (Visual Only) */}
                                    <div className="hidden md:flex flex-col items-end gap-1 w-20">
                                        <span className="text-[9px] font-bold text-[#7A4F01]/70">SOLD 85%</span>
                                        <div className="w-full h-1.5 bg-[#7A4F01]/20 rounded-full overflow-hidden">
                                            <div className="h-full bg-[#FF4D4D] w-[85%]"></div>
                                        </div>
                                    </div>
                                </div>
                            </button>

                            {/* Tooltip Icon - Positioned absolute on the button or container */}
                            <div
                                className="absolute right-4 top-1/2 -translate-y-1/2 z-20"
                                onMouseEnter={() => setShowTooltip(true)}
                                onMouseLeave={() => setShowTooltip(false)}
                            >
                                <div className="p-2 cursor-help hover:scale-110 transition-transform">
                                    <InfoIcon size={20} className="text-[#7A4F01] opacity-70 hover:opacity-100" />
                                </div>

                                {/* Tooltip Content */}
                                {showTooltip && (
                                    <div className="absolute top-full right-0 mt-3 w-[300px] bg-[#1a1a2e]/95 backdrop-blur-md border border-[#FFD60A] rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] p-5 z-[100] text-left transform translate-y-2">
                                        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/10">
                                            <Ticket className="text-[#FFD60A]" size={16} />
                                            <h3 className="font-bold text-[#FFD60A] text-sm tracking-wide">LOTTERY RULES</h3>
                                        </div>
                                        <p className="text-xs text-slate-300 leading-relaxed">
                                            1 winner is drawn for every <span className="text-white font-bold">100 tickets</span> purchased per round.
                                            Multiple purchases are allowed; however, purchasing over a certain limit in a single round will flag the user as a
                                            <span className="text-[#FF4D4D] font-bold"> 'power user,'</span> and a winning commission fee will be applied.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>

                    {/* Right: Info Icon (Kept for layout balance or removed? User said move tooltip to lottery button. I'll check 'Right: Info Icon' in original code. It was a Game Guide. The new tooltip is for Lottery. I should probably keep the right column for balance or make it empty/hidden to maintain grid if needed, but user said "The right edge of the Lottery Chance button must align perfectly with the right edge of the Leaderboard frame". Leaderboard is likely in the center column of the page body. So I shouldn't treat the Header's 3rd column as the alignment guide necessarily, unless layout matches.
                    Original code had a 3-col grid. 
                    If I want alignment, I should respect the grid.
                    I'll keep an invisible placeholder or just remove the content of the 3rd column if the grid is preserved. Alternatively, I can put the Footer's "Notice" button here if valid? No, Footer is footer.
                    User Requirements: "Place the guide tooltip at the far right inside the lottery button frame." -> Done.
                    So the old right-side Info button is redundant or should be removed? The old tooltip was generic "Game Guide". New tooltip is specific. I'll remove the old Info button to clean up.
                    */}
                    <div className="hidden xl:flex justify-end">
                        {/* Placeholder or Action Buttons could go here */}
                    </div>

                </div>
            </header>

            {/* Sticky Footer Component */}
            <Footer />
        </>
    );
}
