import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { User } from "../data/mockData";
import { Heart, Star, Battery, Info, Ticket } from "lucide-react";
import { ImageWithFallback } from "./figma/ImageWithFallback";
const logoImage = "https://placehold.co/200";

interface HeaderProps {
    user: User;
}

export function Header({ user }: HeaderProps) {
    const navigate = useNavigate();
    const [showTooltip, setShowTooltip] = useState(false);

    return (
        <header className="w-full mb-4 z-50">
            {/* Grid Layout matching Dashboard: Left Sidebar, Center, Right Sidebar */}
            <div className="grid grid-cols-1 md:grid-cols-[260px_1fr_260px] gap-4 px-4 py-1.5 items-center">

                {/* Left: Logo (Centered in column) */}
                <div className="hidden md:flex justify-center items-center h-full">
                    <div className="cursor-pointer hover:scale-105 transition-transform" onClick={() => navigate("/")}>
                        <img
                            src={logoImage}
                            alt="Trade Quest Logo"
                            className="h-12 w-auto object-contain drop-shadow-md"
                        />
                    </div>
                </div>

                {/* Center: User Info + Lottery Button */}
                <div className="flex items-center gap-4 overflow-x-auto no-scrollbar py-2">

                    {/* User Info Capsule - Left Aligned to Center Column */}
                    <div
                        onClick={() => navigate("/mypage")}
                        className="bg-white/90 backdrop-blur-md border-[3px] border-[#F72585] h-10 flex items-center gap-3 px-3 shadow-[3px_3px_0px_rgba(247,37,133,0.2)] relative rounded-full cursor-pointer hover:bg-white transition-colors active:translate-y-[1px] active:shadow-none shrink-0"
                        style={{
                            boxShadow: "inset 0 1px 4px rgba(255,255,255,0.9), 3px 3px 0px rgba(247,37,133,0.2)"
                        }}
                    >
                        <Star className="absolute -top-2 -left-2 text-[#F72585] fill-[#F72585] rotate-12 drop-shadow-sm animate-pulse" size={16} />

                        {/* LVL/RANK */}
                        <div className="flex items-center gap-2 border-r-2 border-gray-200 pr-2">
                            <div className="flex flex-col items-center leading-none">
                                <span className="font-pixel text-[9px] text-[#4361EE]">LVL</span>
                                <span className="font-pixel text-base text-[#F72585]">{user.level}</span>
                            </div>
                            <div className="flex flex-col items-center leading-none">
                                <span className="font-pixel text-[9px] text-[#560BAD]">RANK</span>
                                <span className="font-pixel text-xs text-[#3A0CA3]">#{user.rank}</span>
                            </div>
                        </div>

                        {/* Nickname */}
                        <div className="flex flex-col w-24">
                            <span className="font-rounded font-bold text-[#86b717] text-xs truncate">{user.nickname}</span>
                            <div className="w-full h-1 bg-[#E5E7EB] rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-[#4ADE80] to-[#22C55E] w-[75%]"></div>
                            </div>
                        </div>

                        {/* Balance */}
                        <div className="flex flex-col items-end border-l-2 border-gray-200 pl-2">
                            <span className="font-pixel text-[9px] text-[#560BAD]">BALANCE</span>
                            <span className="font-pixel text-sm text-[#F72585]">₩{user.balance.toLocaleString()}</span>
                        </div>

                        {/* ROI */}
                        <div className={`px-1.5 py-0.5 rounded-full flex items-center gap-1 border-2 border-white shadow-sm ${user.roi >= 0 ? "bg-[#F72585]" : "bg-[#4361EE]"} text-white`}>
                            {user.roi >= 0 ? <Heart size={10} className="fill-white animate-pulse" /> : <Battery size={10} />}
                            <span className="font-pixel text-xs">{user.roi}%</span>
                        </div>
                    </div>

                    {/* Lottery Button - Using Image */}
                    <button
                        className="h-10 relative group overflow-hidden rounded-full shadow-[3px_3px_0px_rgba(0,0,0,0.2)] hover:scale-105 transition-transform active:translate-y-[1px] active:shadow-none min-w-[280px] shrink-0 border-2 border-[#FFD60A]"
                        onClick={() => alert("Lottery Ticket System Coming Soon!")}
                    >
                        <ImageWithFallback
                            src="https://images.unsplash.com/photo-1722110267428-d633e993e5d0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwaXhlbCUyMGFydCUyMHRyZWFzdXJlJTIwY2hlc3R8ZW58MXx8fHwxNzY4NTI1NDQwfDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                            alt="Lottery"
                            className="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:scale-110 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent flex items-center px-4 gap-2">
                            <Ticket className="text-[#FFD60A] drop-shadow-md animate-bounce" size={18} />
                            <span className="font-pixel text-[#FFD60A] text-sm drop-shadow-[0_2px_0_rgba(0,0,0,0.8)] tracking-wide">LOTTERY CHANCE</span>
                        </div>
                    </button>

                </div>

                {/* Right: Info Icon (Clock Removed) */}
                <div className="flex justify-end hidden md:flex">
                    <div className="relative">
                        <button
                            onMouseEnter={() => setShowTooltip(true)}
                            onMouseLeave={() => setShowTooltip(false)}
                            className="w-10 h-10 bg-[#4361EE] border-[3px] border-[#80D0FF] rounded-full flex items-center justify-center shadow-[0_0_8px_rgba(67,97,238,0.4)] hover:shadow-[0_0_12px_rgba(67,97,238,0.6)] hover:scale-110 transition-all"
                        >
                            <Info size={20} className="text-white drop-shadow-sm" />
                        </button>

                        {/* Tooltip */}
                        {showTooltip && (
                            <div className="absolute top-full right-0 mt-2 w-64 bg-[#1a1a2e] border-2 border-[#4ADE80] rounded-lg shadow-[0_0_20px_rgba(74,222,128,0.5)] p-4 z-[100]">
                                <h3 className="font-pixel text-[#4ADE80] text-sm mb-2 border-b border-[#4ADE80]/30 pb-2">ℹ️ GAME GUIDE</h3>
                                <p className="font-rounded text-xs text-white/80 leading-relaxed">
                                    Win big in the daily lottery! Compete for the top rank and earn special badges.
                                </p>
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </header>
    );
}
