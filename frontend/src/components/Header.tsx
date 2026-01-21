import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { User } from "../data/mockData";
import { Heart, Battery, Ticket, Trophy, Info as InfoIcon, Plus, Minus } from "lucide-react";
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
    const [ticketQuantity, setTicketQuantity] = useState(1);

    const classInfo = getClassInfo(user.rank);
    const isPositiveRoi = user.roi >= 0;

    const handleQuantityChange = (delta: number) => {
        setTicketQuantity(prev => Math.max(1, Math.min(100, prev + delta)));
    };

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
                {/* Grid Layout: 3 Columns */}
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

                    {/* Center: User Info + Lottery Button */}
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6 xl:gap-10 w-full max-w-[1000px] mx-auto xl:mx-0 xl:max-w-none">

                        {/* User Info Capsule */}
                        <div
                            onClick={() => navigate("/mypage")}
                            className="flex-1 w-full md:w-auto bg-white/90 backdrop-blur-xl border border-white/50 h-14 md:h-16 flex items-center justify-between px-2 md:px-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] rounded-2xl cursor-pointer hover:bg-white transition-all group shrink-0 min-w-0"
                        >
                            <div className="flex items-center gap-3 md:gap-6 min-w-0 overflow-hidden">
                                {/* Rank */}
                                <div className="flex flex-col items-center min-w-[40px]">
                                    <span className="text-[10px] md:text-[10px] font-bold text-gray-400 tracking-wider">RANK</span>
                                    <div className="flex items-center gap-1">
                                        <Trophy size={16} className="text-[#FFD700] fill-[#FFD700] drop-shadow-[0_2px_2px_rgba(0,0,0,0.2)]" />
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

                            {/* ROI */}
                            <div className={`ml-3 px-3 py-1.5 rounded-xl flex items-center gap-2 border shadow-sm ${isPositiveRoi ? "bg-red-500 border-red-400" : "bg-blue-500 border-blue-400"} text-white transition-colors`}>
                                {isPositiveRoi ? <Heart size={14} className="fill-white animate-pulse" /> : <Battery size={14} />}
                                <span className="font-pixel text-lg leading-none">{user.roi}%</span>
                            </div>
                        </div>

                        {/* Lottery Section - Refined Layout */}
                        <div className="relative shrink-0 w-full md:w-auto ml-10">
                            <div
                                className="ticket-shape w-full md:w-[320px] h-16 md:h-20 flex relative overflow-hidden bg-[#FFD60A] shadow-[0_5px_15px_rgba(255,214,10,0.3)] items-center cursor-default"
                            >
                                {/* Ticket Design Background Elements */}
                                <div className="absolute inset-0 border-y-2 border-dashed border-[#B49500]/30 pointer-events-none"></div>
                                <div className="absolute left-[12px] top-0 bottom-0 w-[2px] border-r-2 border-dashed border-[#B49500]/30"></div>
                                <div className="absolute right-[50px] top-0 bottom-0 w-[2px] border-l-2 border-dashed border-[#B49500]/30 hidden md:block z-0"></div>

                                {/* Content Grid */}
                                {/* px-5를 pl-5 pr-0으로 수정하여 오른쪽 패딩을 제거했습니다 */}
                                <div className="grid grid-cols-[1fr_auto_40px] gap-2 w-full pl-5 pr-2 md:pl-6 z-10 h-full items-center">

                                    {/* Left: Info */}
                                    <div className="flex flex-col items-start gap-1">
                                        <span className="font-pixel text-2xl md:text-3xl text-[#7A4F01] font-bold leading-none mt-1">ROUND 42</span>
                                        <span className="font-pixel text-sm md:text-base text-[#7A4F01]/80 leading-none">PRICE: 100 G</span>
                                    </div>

                                    {/* Middle: Controls */}
                                    <div className="flex flex-col items-end justify-center gap-1.5 mr-2">
                                        <div className="flex items-center gap-2 bg-[#F1C40F] rounded px-1 py-0.5 shadow-inner">
                                            <button onClick={() => handleQuantityChange(-1)} className="p-0.5 hover:bg-[#E67E22] rounded text-[#7A4F01] hover:text-white transition-colors cursor-pointer">
                                                <Minus size={12} />
                                            </button>
                                            <span className="font-pixel text-lg text-[#7A4F01] min-w-[20px] text-center leading-none">{ticketQuantity}</span>
                                            <button onClick={() => handleQuantityChange(1)} className="p-0.5 hover:bg-[#E67E22] rounded text-[#7A4F01] hover:text-white transition-colors cursor-pointer">
                                                <Plus size={12} />
                                            </button>
                                        </div>
                                        <button onClick={(e) => { e.stopPropagation(); alert(`Purchasing ${ticketQuantity} tickets...`); }} className="bg-[#FF4D4D] hover:bg-[#FF3333] hover:scale-105 active:scale-95 text-white font-bold text-[10px] md:text-xs px-3 py-1 rounded shadow-md transition-all font-pixel whitespace-nowrap leading-none cursor-pointer">
                                            BUY TICKET
                                        </button>
                                    </div>

                                    {/* Right: Tooltip Trigger (40px 구역 내에서 중앙 정렬됨) */}
                                    <div className="flex items-center justify-center h-full relative mr-1">
                                        <div onMouseEnter={() => setShowTooltip(true)} onMouseLeave={() => setShowTooltip(false)}>
                                            <div className="p-2 cursor-help hover:scale-110 transition-transform">
                                                <InfoIcon size={18} className="text-[#7A4F01]" />
                                            </div>
                                            {showTooltip && (
                                                <div className="absolute top-full right-0 mt-2 w-[280px] bg-[#1a1a2e]/95 backdrop-blur-md border border-[#FFD60A] rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] p-4 z-[100] text-left pointer-events-none">
                                                    <div className="flex items-center gap-2 mb-2 pb-2 border-b border-white/10">
                                                        <Ticket className="text-[#FFD60A]" size={14} />
                                                        <h3 className="font-bold text-[#FFD60A] text-xs tracking-wide">LOTTERY RULES</h3>
                                                    </div>
                                                    <p className="text-[10px] text-slate-300 leading-relaxed font-sans">
                                                        1 winner per 100 tickets.
                                                        Excessive purchases flag as <span className="text-[#FF4D4D] font-bold">'power user'</span> (commission applied).
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>

                    <div className="hidden xl:flex justify-end">
                        {/* Placeholder for grid alignment */}
                    </div>

                </div>
            </header>
            <Footer />
        </>
    );
}
