import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

// Wait, Step 1073 says line 5.

import { Zap, Plus, Minus, ChevronRight, TrendingUp, TrendingDown, Clock } from "lucide-react";
import { useUser } from "../context/UserContext";
import { useMarket } from "../context/MarketContext";
import { lotteryApi } from "../api/lotteryApi";

import logoImage from "../assets/images/logo.png";

export function Header() {
    const navigate = useNavigate();
    const { user, buyLottery, stompClient, refreshUser } = useUser();
    const { stocks } = useMarket();

    const [showTooltip, setShowTooltip] = useState(false);
    const [ticketQuantity, setTicketQuantity] = useState(1);

    // Calculate Day Count (Mock Start: 2023-01-01)



    // Lottery State
    const [currentRound, setCurrentRound] = useState<number>(() => {
        const saved = localStorage.getItem('lottery_round');
        return saved ? parseInt(saved) : 1;
    });
    const [ticketPrice, setTicketPrice] = useState<number>(1000); // Default 1,000원
    const [soldCount, setSoldCount] = useState<number>(() => {
        const saved = localStorage.getItem('lottery_sold');
        return saved ? parseInt(saved) : 0;
    });


    // Real-time calculation using stocks from MarketContext
    const stockPortfolioValue = user.portfolio.reduce((sum, item) => {
        const stock = stocks.find(s => s.id === item.stockId);
        return sum + (stock ? stock.price * item.quantity : 0);
    }, 0);

    const totalAssets = user.balance + stockPortfolioValue;
    const totalProfit = totalAssets - 10000000; // Initial balance dummy
    const profitRate = (totalProfit / 10000000) * 100;

    const isPositiveRoi = profitRate >= 0;

    // Fetch Lottery Info Function (Reusable)
    const fetchLotteryInfo = async () => {
        try {
            const data = await lotteryApi.getCurrentRound();
            console.log("🎯 Lottery Info Fetched:", data);
            if (data) {
                setCurrentRound(data.roundNumber);
                setTicketPrice(data.ticketPrice);
                setSoldCount(data.soldTickets || 0);

                // Persistence
                localStorage.setItem('lottery_round', data.roundNumber.toString());
                localStorage.setItem('lottery_sold', (data.soldTickets || 0).toString());
            }
        } catch (error) {
            console.error("Lottery API load failed", error);
        }
    };

    // Initial Fetch
    useEffect(() => {
        fetchLotteryInfo();
        refreshUser(); // Ensure fresh data on mount
    }, []);

    // Subscribe to Real-time Updates (WebSocket)
    useEffect(() => {
        if (!stompClient || !stompClient.connected) return;

        console.log("🎟️ Lottery Real-time Subscription Active");

        // Connect 시 최신 정보 한 번 더 동기화
        fetchLotteryInfo();

        const subscription = stompClient.subscribe('/topic/lottery/updates', (message) => {
            try {
                const data = JSON.parse(message.body);

                // Case 1: Drawing Completed
                if (data.type === 'DRAWING_COMPLETED') {
                    console.log("🎉 추첨 완료!", data);
                    toast.success(`🎉 ${data.roundNumber}회차 추첨 완료! 당첨자: ${data.winnerNickname} `);

                    // 약간의 딜레이 후 다음 라운드 정보 로딩
                    setTimeout(() => {
                        fetchLotteryInfo(); // 다음 라운드 정보 가져오기 (Backend에서 자동생성)
                        refreshUser();      // 내 당첨금/잔액 갱신
                    }, 2000);
                }

                // Case 2: Ticket Purchased (Update Progress)
                else if (data.type === 'TICKET_PURCHASED' || data.soldTickets !== undefined) {
                    setSoldCount(data.soldTickets);
                    localStorage.setItem('lottery_sold', data.soldTickets.toString());

                    if (data.roundNumber) {
                        setCurrentRound(data.roundNumber);
                        localStorage.setItem('lottery_round', data.roundNumber.toString());
                    }
                    if (data.ticketPrice) setTicketPrice(data.ticketPrice);
                }
            } catch (e) {
                console.error("Lottery update parse error:", e);
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, [stompClient]); // stompClient가 연결되면 재실행

    const handleQuantityChange = (delta: number) => {
        setTicketQuantity(prev => Math.max(1, Math.min(100, prev + delta)));
    };

    const handleBuyTicket = async (e: React.MouseEvent) => {
        e.stopPropagation();
        // Use the dynamic ticketPrice
        const success = await buyLottery(ticketQuantity, ticketPrice);
        if (success) {
            toast.success(`${ticketQuantity}장의 티켓 구매 완료! 🎟️`);
            setTicketQuantity(1); // Reset
            fetchLotteryInfo(); // Refresh immediate state
            refreshUser(); // Force update user balance
        }
    };


    return (
        <>
            <style>{`
                .ticket - shape {
                mask: radial - gradient(circle at 0 50 %, transparent 12px, black 13px) 0 0 / 50 % 100 % no - repeat,
                    radial - gradient(circle at 100 % 50 %, transparent 12px, black 13px) 100 % 0 / 50 % 100 % no - repeat;
                mask - composite: add;
            }
            @keyframes marquee {
                0 % { transform: translateX(0); }
                100 % { transform: translateX(-50 %); }
            }
                            .animate - marquee {
                animation: marquee 30s linear infinite;
            }
            `}</style>

            <header className="w-full mb-1 z-50">
                {/* Responsive Flex Container - Matches Body Layout Logic */}
                <div className="flex flex-nowrap gap-4 px-4 pt-2 pb-3 items-center w-full">

                    {/* Left: Logo (Matches Left Sidebar approx width or shrink-0) - CENTERED */}
                    <div className="shrink-0 flex items-center justify-center h-14 md:h-24 w-auto md:w-[200px]">
                        <div className="cursor-pointer hover:scale-105 transition-transform origin-center h-full flex items-center" onClick={() => navigate("/")}>
                            <img
                                src={logoImage}
                                alt="Trade Quest Logo"
                                className="h-full w-auto object-contain drop-shadow-lg"
                            />
                        </div>
                    </div>

                    {/* Center: User Info (Fills available space) */}
                    <div className="flex-1 min-w-0 flex justify-center items-center h-14 md:h-20">

                        {/* User Info Capsule - IMPROVED */}
                        <div
                            onClick={() => navigate("/mypage")}
                            className="
                                w-[800px] h-full flex items-center px-4 md:px-6 gap-4 md:gap-6
                                bg-white/90 backdrop-blur-xl border border-gray-200
                                shadow-[0_4px_12px_rgba(0,0,0,0.05)]
                                hover:border-[var(--color-primary)]/50 hover:bg-white
                                hover:shadow-[0_8px_30px_var(--shadow-primary)] hover:-translate-y-0.5
                                active:scale-[0.98]
                                rounded-2xl cursor-pointer transition-all duration-300
                                group relative
                            "
                        >
                            {/* Subtle Gradient Background */}
                            <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200 opacity-0 group-hover:opacity-50 transition-opacity duration-300"></div>

                            {/* Real-Time Day Tracker (5-Day Cycle) */}
                            <div className="relative shrink-0 w-10 h-10 md:w-14 md:h-14 group-hover:scale-105 transition-transform duration-300 group/timer cursor-help">
                                {/* Base Circle Background */}
                                <div className="absolute inset-0 bg-gray-100 rounded-full shadow-inner"></div>

                                {/* SVG Circular Progress */}
                                <svg viewBox="0 0 100 100" className="w-full h-full rotate-[-90deg]">
                                    {/* Definitions for gradients */}
                                    <defs>
                                        <linearGradient id="activeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#3B82F6" />
                                            <stop offset="100%" stopColor="#1E40AF" />
                                        </linearGradient>
                                    </defs>

                                    {/* Render 5 Segments */}
                                    {[1, 2, 3, 4, 5].map((day, index) => {
                                        // Calculate segment geometry
                                        const totalSegments = 5;
                                        const gap = 8; // Gap in degrees
                                        const segmentAngle = (360 - (totalSegments * gap)) / totalSegments;
                                        const startAngle = index * (segmentAngle + gap);
                                        const endAngle = startAngle + segmentAngle;

                                        // Trig helper to get coordinates
                                        const polarToCartesian = (centerX: number, centerY: number, radius: number, angleInDegrees: number) => {
                                            const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
                                            return {
                                                x: centerX + (radius * Math.cos(angleInRadians)),
                                                y: centerY + (radius * Math.sin(angleInRadians))
                                            };
                                        }

                                        // Create path command
                                        const start = polarToCartesian(50, 50, 45, endAngle); // 45% radius (stroke width 10%)
                                        const end = polarToCartesian(50, 50, 45, startAngle);
                                        const largeArcFlag = segmentAngle <= 180 ? "0" : "1";
                                        const d = [
                                            "M", start.x, start.y,
                                            "A", 45, 45, 0, largeArcFlag, 0, end.x, end.y
                                        ].join(" ");

                                        // Determine active state (Real World Day)
                                        // 0=Sun, 1=Mon, ..., 6=Sat
                                        // We map Mon(1) -> 1, Fri(5) -> 5.
                                        // If Sat(6) or Sun(0), we show full or empty? User said Mon-Fri cycle.
                                        // Let's assume clamping: Weekends show as "Done" (5) or "Waiting" (1).
                                        // Let's match typical expected behavior: Mon=1 segment, Fri=5 segments.
                                        const today = new Date().getDay(); // 0-6
                                        // Adjust so Mon(1)=1, Fri(5)=5. Sat(6)/Sun(0) handled as needed.
                                        const currentDay = (today === 0 || today === 6) ? 5 : today;
                                        const isActive = day <= currentDay;

                                        return (
                                            <path
                                                key={day}
                                                d={d}
                                                fill="none"
                                                stroke={isActive ? "url(#activeGradient)" : "#E5E7EB"}
                                                strokeWidth="10"
                                                strokeLinecap="round" // Round ends for modern look
                                                style={{
                                                    transformOrigin: "center",
                                                    transform: `rotate(${90}deg)`, // Adjust rotation to verify start point
                                                    transition: "stroke 0.5s ease"
                                                }}
                                            />
                                        );
                                    })}
                                </svg>

                                {/* Center Text */}
                                {/* Center Text (D-Day) */}
                                <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
                                    <span className="font-pixel text-[12px] md:text-sm font-black text-[#1E40AF] leading-none tracking-tight mt-0.5">
                                        {(() => {
                                            const day = new Date().getDay();
                                            if (day === 5) return "D-Day";
                                            if (day === 0 || day === 6) return "END";
                                            if (day >= 1 && day < 5) return `D-${5 - day}`;
                                            return "END";
                                        })()}
                                    </span>
                                </div>

                                {/* Custom Tooltip (On Hover) */}
                                <div className="absolute top-[120%] left-1/2 -translate-x-1/2 w-max bg-slate-900 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 rounded-lg p-3 z-[100] animate-in fade-in zoom-in-95 duration-200 backdrop-blur-xl opacity-0 group-hover/timer:opacity-100 transition-opacity pointer-events-none">
                                    <div className="flex items-center gap-2 mb-1 border-b border-white/10 pb-2">
                                        <Clock className="text-[#FFD700]" size={14} />
                                        <h3 className="font-bold text-xs text-amber-200 tracking-wider">시즌 종료</h3>
                                    </div>
                                    <div className="text-sm text-slate-300 space-y-1 font-medium leading-relaxed opacity-90 text-center">
                                        <p>금요일</p>
                                        <p className="text-white font-bold text-sm">저녁 6시</p>
                                    </div>
                                    {/* Arrow */}
                                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-900 rotate-45 border-t border-l border-white/10"></div>
                                </div>
                            </div>

                            {/* 2. Info Grid (Unified) */}
                            <div className="flex-1 flex items-center justify-between gap-4 md:gap-8 min-w-0 relative z-10">

                                {/* Nickname (Expanded) */}
                                <div className="flex flex-col items-start justify-center min-w-0 flex-[1.2]">
                                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-0.5 group-hover:!text-[#3B82F6] transition-colors">닉네임</span>
                                    <span className="text-base md:text-xl font-bold text-gray-900 truncate w-full leading-tight group-hover:!text-[#1E40AF] transition-colors">
                                        {user.nickname}
                                    </span>
                                </div>

                                {/* Vertical Divider (Very Subtle) */}
                                <div className="w-[2px] h-8 bg-gradient-to-b from-transparent via-gray-200 to-transparent hidden md:block group-hover:via-blue-400 transition-colors"></div>

                                {/* Balance */}
                                <div className="flex flex-col items-end md:items-start justify-center min-w-0 flex-[1.5]">
                                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-0.5 group-hover:!text-[#3B82F6] transition-colors">예수금</span>
                                    <span className="font-mono text-base md:text-xl font-bold text-gray-900 tracking-tight group-hover:!text-[#1E40AF] transition-colors">
                                        ₩ {Math.floor(user.balance).toLocaleString()}
                                    </span>
                                </div>

                                {/* Vertical Divider (Very Subtle) */}
                                <div className="w-[2px] h-8 bg-gradient-to-b from-transparent via-gray-200 to-transparent hidden md:block group-hover:via-blue-400 transition-colors"></div>

                                {/* ROI Badge (Desktop) */}
                                <div className="hidden md:flex items-center shrink-0 relative group/roi">
                                    <div className={`
                                    flex items-center gap-1.5 px-3 py-1.5 rounded-xl border cursor-help transition-all duration-300
                                    ${isPositiveRoi
                                            ? "bg-red-50 text-red-600 border-red-100 group-hover/roi:bg-red-100"
                                            : "bg-blue-50 text-blue-600 border-blue-100 group-hover/roi:bg-blue-100"
                                        }
                                `}>
                                        {isPositiveRoi ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                                        <span className="font-mono font-bold text-sm">{isPositiveRoi ? "+" : ""}{profitRate.toFixed(1)}%</span>
                                    </div>

                                    {/* ROI Calculation Tooltip */}
                                    <div className="absolute top-[125%] right-0 w-[280px] bg-slate-900 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 rounded-2xl p-4 z-[100] animate-in fade-in zoom-in-95 duration-200 backdrop-blur-xl opacity-0 group-hover/roi:opacity-100 transition-all pointer-events-none translate-y-2 group-hover/roi:translate-y-0">
                                        <div className="flex items-center gap-2 mb-3 border-b border-white/10 pb-2">
                                            <TrendingUp className={`text-${isPositiveRoi ? 'red' : 'blue'}-400`} size={16} />
                                            <h3 className="font-bold text-sm text-slate-200 tracking-wider">수익률 산정 방식</h3>
                                        </div>

                                        <div className="text-[10px] text-slate-300 space-y-2 font-medium mb-3 leading-relaxed opacity-90">
                                            초기 자본금 <span className="text-white font-bold">1,000만원</span> 대비 현재 총 자산의 증감률
                                        </div>

                                        <div className="bg-black/20 rounded-lg p-3 space-y-2 border border-white/5">
                                            <div className="flex justify-between items-center text-[10px]">
                                                <span className="text-slate-400 text-sm font-bold">초기 지급금</span>
                                                <span className="text-slate-300 font-bold text-sm text-right">₩ 10,000,000</span>
                                            </div>
                                            <div className="flex justify-between items-center text-[10px]">
                                                <span className="text-slate-400 text-sm font-bold">현재 자산</span>
                                                <span className="text-blue-400 font-bold text-sm text-right">₩ {Math.floor(totalAssets).toLocaleString()}</span>
                                            </div>
                                        </div>

                                        <p className="text-[10px] text-slate-500 italic mt-3 text-right">
                                            * 실시간 시장 가격 반영
                                        </p>

                                        {/* Arrow */}
                                        <div className="absolute -top-1.5 right-6 w-3 h-3 bg-slate-900 rotate-45 border-t border-l border-white/10"></div>
                                    </div>
                                </div>
                            </div>

                            {/* 3. Chevron (Action Cue) */}
                            <div className="shrink-0 text-gray-400 group-hover:text-[var(--color-primary)] group-hover:translate-x-1 transition-all duration-300 pl-2 cursor-pointer" onClick={() => navigate("/mypage")}>
                                <ChevronRight size={27} strokeWidth={5} />
                            </div>
                        </div>

                        {/* Right: Lottery Banner - Reduced & Fixed */}
                        <div className="shrink-0 h-14 md:h-24 w-[170px] md:w-[240px] pl-2 md:pl-4">
                            <div
                                className="w-full h-full relative group/lottery"
                                onMouseEnter={() => setShowTooltip(true)}
                                onMouseLeave={() => setShowTooltip(false)}
                            >
                                {/* Background Glow & Flames (Behind Ticket) */}
                                {soldCount >= 80 && (
                                    <div className="absolute inset-0 z-0 pointer-events-none">
                                        <div className="absolute -bottom-6 left-[15%] w-10 h-20 bg-orange-600/25 blur-2xl rounded-full animate-[flame_1.2s_infinite]"></div>
                                        <div className="absolute -bottom-6 left-[35%] w-8 h-18 bg-red-500/25 blur-2xl rounded-full animate-[flame_1.8s_infinite_0.2s]"></div>
                                        <div className="absolute -bottom-6 left-[55%] w-12 h-22 bg-amber-500/20 blur-2xl rounded-full animate-[flame_1.5s_infinite_0.4s]"></div>
                                        <div className="absolute -bottom-6 left-[75%] w-9 h-19 bg-orange-400/25 blur-2xl rounded-full animate-[flame_2s_infinite_0.1s]"></div>
                                    </div>
                                )}

                                {/* Ticket Wrapper for Shadow/Glow (Preserves shadow through masking) */}
                                <div className={`relative w-full h-full p-[2px] transition-all duration-700
                                 ${soldCount >= 80
                                        ? 'animate-intense-glow'
                                        : 'drop-shadow-[0_10px_30px_rgba(180,83,9,0.35)]'}`}>
                                    {/* Premium Ticket Body with Physical Cutouts */}
                                    <div className={`ticket-shape relative w-full h-full flex items-center 
                                     bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#B45309] 
                                     rounded-2xl overflow-hidden 
                                     border border-white/40 backdrop-blur-[2px] z-10
                                     transition-all duration-500 ease-out
                                     group-hover/lottery:-translate-y-1 group-hover/lottery:rotate-1`}>

                                        {/* Persistent Shine Sweep Animation */}
                                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-[-35deg] -translate-x-full animate-shine pointer-events-none"></div>

                                        {/* Critical Participation Effects (Inner Heat) */}
                                        {soldCount >= 80 && (
                                            <div className="absolute inset-0 bg-gradient-to-t from-yellow-500/40 via-transparent to-transparent animate-pulse pointer-events-none"></div>
                                        )}

                                        {/* Laminated Finish Overlay */}
                                        <div className="absolute inset-0 bg-white/10 pointer-events-none"></div>

                                        <div className="flex w-full h-full items-center z-10 px-4">
                                            {/* Left: Round Info */}
                                            <div className="flex-[1.2] flex flex-col items-center justify-center pr-3 border-r border-black/10">
                                                <span className="text-[8px] md:text-[9px] font-bold text-black/50 tracking-[0.2em] uppercase mb-0.5">복권</span>
                                                <div className="flex items-baseline gap-0.5">
                                                    <span className="text-lg md:text-xl font-black text-black leading-none tracking-tighter drop-shadow-sm">
                                                        {currentRound}
                                                    </span>
                                                    <span className="text-[7px] md:text-[8px] font-bold text-black/40 leading-none">회차</span>
                                                </div>
                                            </div>

                                            {/* Right: Quantity & Action */}
                                            <div className="flex-[1.8] flex flex-col items-center justify-center pl-3 gap-1.5 md:gap-2">

                                                {/* Premium Quantity Selector */}
                                                <div className="flex items-center gap-2 bg-black/5 rounded-full px-2 py-1 backdrop-blur-md border border-white/20 group/qty shadow-inner">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleQuantityChange(-1); }}
                                                        className="w-4 h-4 md:w-5 md:h-5 rounded-full bg-black/10 flex items-center justify-center text-black hover:bg-black/20 transition-all active:scale-90 cursor-pointer"
                                                    >
                                                        <Minus size={10} strokeWidth={3} />
                                                    </button>

                                                    <div className="relative flex items-center justify-center gap-1 min-w-[30px] md:min-w-[40px]">
                                                        {/* Mini Sphere Motif */}
                                                        <div className="w-1.5 h-1.5 rounded-full bg-gradient-to-br from-white to-orange-300 shadow-[0_0_5px_white] hidden md:block"></div>
                                                        <span className="font-bold text-sm md:text-lg text-black leading-none">{ticketQuantity}</span>
                                                    </div>

                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleQuantityChange(1); }}
                                                        className="w-4 h-4 md:w-5 md:h-5 rounded-full bg-black/10 flex items-center justify-center text-black hover:bg-black/20 transition-all active:scale-90 cursor-pointer"
                                                    >
                                                        <Plus size={10} strokeWidth={3} />
                                                    </button>
                                                </div>

                                                {/* Premium BUY Button (Action Chip) */}
                                                <button
                                                    onClick={handleBuyTicket}
                                                    className="w-full bg-[#1A1A1A] hover:bg-black text-[#FDE68A] font-bold text-[9px] md:text-[11px] py-1 md:py-1.5 px-3 rounded-full
                                                 shadow-[0_4px_15px_rgba(0,0,0,0.3)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.4)]
                                                 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer relative overflow-hidden group/btn"
                                                >
                                                    {/* Energy Glow */}
                                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#F59E0B]/20 to-transparent -translate-x-full group-hover/btn:animate-[shimmer_2s_infinite]"></div>
                                                    <span className="relative z-10 flex items-center justify-center gap-1 tracking-tight">
                                                        구매<span className="opacity-40">|</span>₩{(ticketQuantity * ticketPrice).toLocaleString()}
                                                    </span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Refined Tooltip */}
                                {showTooltip && (
                                    <div className="absolute top-[110%] right-0 w-[260px] bg-slate-900 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-amber-500/30 rounded-2xl p-4 z-[100] animate-in fade-in zoom-in-95 duration-200 backdrop-blur-xl">
                                        <div className="flex items-center gap-2 mb-3 border-b border-white/10 pb-2">
                                            <Zap className="text-amber-400" size={16} fill="currentColor" />
                                            <h3 className="font-bold text-sm text-amber-200 tracking-wider">복권 시스템</h3>
                                        </div>
                                        <div className="text-[10px] text-slate-300 space-y-2 font-medium mb-3 leading-relaxed opacity-90">
                                            100장 판매 시 1명을 추첨해 당첨금을 지급합니다.
                                        </div>
                                        <div className="text-[10px] text-slate-300 space-y-2 font-medium">
                                            <p className="flex justify-between"><span>최대 발행량:</span> <span className="text-white font-bold">100 티켓</span></p>
                                            <p className="flex justify-between"><span>총 상금:</span> <span className="text-amber-400 font-bold">판매액의 50%</span></p>
                                            <p className="flex justify-between"><span>소각율:</span> <span className="text-red-400 font-bold">50% 소각</span></p>
                                            <div className="mt-3 pt-2 border-t border-white/5">
                                                <div className="flex justify-between mb-1.5">
                                                    <span className="text-slate-400 uppercase">현재 진행률</span>
                                                    <span className="text-blue-400 font-bold">{soldCount}/100</span>
                                                </div>
                                                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                                    <div className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-500" style={{ width: `${soldCount}%` }}></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>
                </div>
            </header >
        </>
    );
}
