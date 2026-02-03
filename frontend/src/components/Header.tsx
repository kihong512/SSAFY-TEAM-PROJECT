import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Zap, Plus, Minus, ChevronRight, TrendingUp, TrendingDown, Clock } from "lucide-react";
import { useUser } from "../context/UserContext";
import { useMarket } from "../context/MarketContext";
import { lotteryApi } from "../api/lotteryApi";

import { Tooltip, TooltipTrigger, TooltipContent } from "./ui/tooltip";
import logoImage from "../assets/images/logo.png";

export function Header() {
    const navigate = useNavigate();
    const { user, buyLottery, stompClient, refreshUser } = useUser();
    const { stocks, initialCapital } = useMarket();

    // Helper for responsive icon sizing
    const clampSize = (min: number, max: number) => {
        if (typeof window === 'undefined') return min;
        const width = window.innerWidth;
        if (width < 375) return min;
        if (width > 1024) return max;
        return min + (max - min) * ((width - 375) / (1024 - 375));
    };

    const [showTooltip, setShowTooltip] = useState(false);
    const [ticketQuantity, setTicketQuantity] = useState(1);
    const [isBuying, setIsBuying] = useState(false);

    // Constants - Converted to Dynamic
    // const INITIAL_CAPITAL = 10000000;


    // Lottery State
    const [currentRound, setCurrentRound] = useState<number>(0);
    const [ticketPrice, setTicketPrice] = useState<number>(0);
    const [soldCount, setSoldCount] = useState<number>(0);
    const [totalTickets, setTotalTickets] = useState<number>(100);

    // Real-time calculation
    const stockPortfolioValue = user.portfolio.reduce((sum, item) => {
        const stock = stocks.find(s => s.id === item.stockId);
        return sum + (stock ? stock.price * item.quantity : 0);
    }, 0);

    const totalAssets = user.balance + stockPortfolioValue;
    // Use user's individual initialBalance (fallback to initialCapital if not set)
    const userInitialBalance = user.initialBalance ?? initialCapital;
    const totalProfit = totalAssets - userInitialBalance;
    const profitRate = userInitialBalance > 0 ? (totalProfit / userInitialBalance) * 100 : 0;

    const fetchLotteryInfo = async () => {
        try {
            const data = await lotteryApi.getCurrentRound();
            if (data) {
                setCurrentRound(data.roundNumber);
                setTicketPrice(data.ticketPrice);
                setSoldCount(data.soldTickets || 0);
                setTotalTickets(data.totalTickets || 100);
            }
        } catch (error) {
            console.error("Lottery API load failed", error);
        }
    };

    useEffect(() => {
        fetchLotteryInfo();
        refreshUser();
    }, []);

    useEffect(() => {
        if (!stompClient || !stompClient.connected) return;
        fetchLotteryInfo();
        const subscription = stompClient.subscribe('/topic/lottery/updates', (message) => {
            try {
                const data = JSON.parse(message.body);
                if (data.type === 'DRAWING_COMPLETED') {
                    toast.success(`🎉 ${data.roundNumber}회차 추첨 완료! 당첨자: ${data.winnerNickname} `);
                    setTimeout(() => {
                        fetchLotteryInfo();
                        refreshUser();
                    }, 2000);
                } else if (data.type === 'TICKET_PURCHASED' || data.soldTickets !== undefined) {
                    setSoldCount(data.soldTickets);
                    if (data.roundNumber) {
                        setCurrentRound(data.roundNumber);
                    }
                    if (data.ticketPrice) setTicketPrice(data.ticketPrice);
                    if (data.totalTickets) setTotalTickets(data.totalTickets);
                }
            } catch (e) {
                console.error("Lottery update parse error:", e);
            }
        });
        return () => subscription.unsubscribe();
    }, [stompClient]);

    const handleQuantityChange = (delta: number) => {
        setTicketQuantity(prev => Math.max(1, Math.min(100, prev + delta)));
    };

    const handleBuyTicket = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isBuying) return;

        setIsBuying(true);

        // Minimum 2 second cooldown to prevent rapid clicking
        const cooldown = new Promise(resolve => setTimeout(resolve, 2000));

        try {
            const success = await buyLottery(ticketQuantity, ticketPrice);
            if (success) {
                toast.success(`${ticketQuantity}장의 티켓 구매 완료! 🎟️`);
                setTicketQuantity(1);
                fetchLotteryInfo();
                refreshUser();
            }
        } catch (error) {
            console.error("Purchase failed", error);
        } finally {
            await cooldown;
            setIsBuying(false);
        }
    };

    return (
        <>
            <style>{`
                .ticket-shape {
                    --ticket-radius: clamp(8px, 1.25vw, 12px);
                    mask: radial-gradient(circle at 0 50%, transparent var(--ticket-radius), black calc(var(--ticket-radius) + 1px)) 0 0 / 50% 100% no-repeat,
                        radial-gradient(circle at 100% 50%, transparent var(--ticket-radius), black calc(var(--ticket-radius) + 1px)) 100% 0 / 50% 100% no-repeat;
                    mask-composite: add;
                }
                @keyframes shine {
                    0% { transform: skewX(-35deg) translateX(-150%); }
                    100% { transform: skewX(-35deg) translateX(250%); }
                }
                .animate-shine {
                    animation: shine 4s cubic-bezier(0.4, 0, 0.2, 1) infinite;
                }
                @keyframes shimmer {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                }
                @keyframes intense-glow {
                    0%, 100% { 
                        filter: drop-shadow(0 0 25px rgba(245, 158, 11, 0.5)) drop-shadow(0 0 50px rgba(251, 191, 36, 0.3));
                        transform: scale(1);
                    }
                    50% { 
                        filter: drop-shadow(0 0 60px rgba(245, 158, 11, 0.9)) drop-shadow(0 0 100px rgba(251, 191, 36, 0.7));
                        transform: scale(1.04);
                    }
                }
                .animate-intense-glow {
                    animation: intense-glow 1.2s ease-in-out infinite;
                }
                @keyframes flame {
                    0%, 100% { 
                        transform: translateY(0) scale(1) rotate(-5deg); 
                        opacity: 0.3; 
                        filter: blur(3px) brightness(1);
                    }
                    25% { 
                        transform: translateY(-5px) scale(1.1) rotate(5deg); 
                        opacity: 0.4;
                        filter: blur(2px) brightness(1.1);
                    }
                    50% { 
                        transform: translateY(-10px) scale(0.8) rotate(-10deg); 
                        opacity: 0.2;
                        filter: blur(4px) brightness(0.8);
                    }
                    75% { 
                        transform: translateY(-5px) scale(1.05) rotate(10deg); 
                        opacity: 0.3;
                        filter: blur(2px) brightness(1);
                    }
                }
                .flame-particle {
                    position: absolute;
                    bottom: -8px;
                    border-radius: 50% 50% 20% 20%;
                    pointer-events: none;
                }
            `}</style>

            <header className="w-full mb-1 z-50">
                <div className="flex flex-wrap lg:flex-nowrap gap-2 lg:gap-4 px-2 lg:px-4 pt-2 pb-3 items-center w-full justify-between lg:justify-start transition-all duration-700 ease-in-out">

                    {/* Logo */}
                    <div className="shrink-0 flex items-center justify-center h-14 lg:h-24 w-auto lg:w-[200px] transition-all duration-500 ease-in-out">
                        <div className="cursor-pointer hover:scale-105 transition-transform origin-center h-full flex items-center" onClick={() => navigate("/")}>
                            <img src={logoImage} alt="Trade Quest Logo" className="h-full w-auto object-contain drop-shadow-lg" />
                        </div>
                    </div>

                    {/* User Info Capsule */}
                    <div className="order-3 lg:order-2 flex-grow lg:flex-1 min-w-0 flex justify-center items-center h-12 lg:h-20 w-full lg:w-auto mt-2 lg:mt-0 transition-all duration-500 ease-in-out">
                        <div onClick={() => navigate("/mypage")} className="w-full max-w-[800px] h-full flex items-center px-3 lg:px-6 gap-2 lg:gap-6 bg-white/90 backdrop-blur-xl border border-gray-200 shadow-[0_4px_12px_rgba(0,0,0,0.05)] hover:border-[var(--color-primary)]/50 hover:bg-white hover:shadow-[0_8px_30px_var(--shadow-primary)] hover:-translate-y-0.5 active:scale-[0.98] rounded-2xl cursor-pointer transition-all duration-300 group relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200 opacity-0 group-hover:opacity-50 transition-opacity duration-300"></div>

                            {/* Day Tracker */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="relative shrink-0 w-8 h-8 lg:w-14 lg:h-14 group-hover:scale-105 transition-transform duration-300 group/timer cursor-help ">
                                        <div className="absolute inset-0 bg-gray-100 rounded-full shadow-inner"></div>
                                        <svg viewBox="0 0 100 100" className="w-full h-full rotate-[-90deg]">
                                            <defs><linearGradient id="activeGradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#3B82F6" /><stop offset="100%" stopColor="#1E40AF" /></linearGradient></defs>
                                            {[1, 2, 3, 4, 5].map((day, index) => {
                                                const segmentAngle = (360 - (5 * 8)) / 5;
                                                const startAngle = index * (segmentAngle + 8);
                                                const endAngle = startAngle + segmentAngle;
                                                const polarToCartesian = (cx: number, cy: number, r: number, a: number) => {
                                                    const rad = (a - 90) * Math.PI / 180.0;
                                                    return { x: cx + (r * Math.cos(rad)), y: cy + (r * Math.sin(rad)) };
                                                };
                                                const start = polarToCartesian(50, 50, 45, endAngle);
                                                const end = polarToCartesian(50, 50, 45, startAngle);
                                                const d = ["M", start.x, start.y, "A", 45, 45, 0, 0, 0, end.x, end.y].join(" ");
                                                const today = new Date().getDay();
                                                const currentDay = (today === 0 || today === 6) ? 5 : today;
                                                return <path key={day} d={d} fill="none" stroke={day <= currentDay ? "url(#activeGradient)" : "#E5E7EB"} strokeWidth="10" strokeLinecap="round" />;
                                            })}
                                        </svg>
                                        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 text-[10px] lg:text-sm font-black text-[#1E40AF]">
                                            {(() => { const d = new Date().getDay(); return d === 5 ? "D-Day" : (d === 0 || d === 6) ? "END" : `D-${5 - d}`; })()}
                                        </div>
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent side="bottom" className="bg-slate-900 border border-blue-500/30 rounded-2xl p-4 z-50 shadow-2xl">
                                    <div className="flex items-center gap-2 mb-2 border-b border-white/10 pb-2">
                                        <Clock className="text-blue-400" size={16} />
                                        <h3 className="font-bold text-xs text-blue-200 tracking-wider">GAME SCHEDULE</h3>
                                    </div>
                                    <div className="flex flex-col gap-1 text-xs text-slate-300 font-medium">
                                        {(() => {
                                            const today = new Date().getDay();
                                            const isWeekend = today === 0 || today === 6;

                                            if (isWeekend) {
                                                return (
                                                    <span className="flex items-center gap-2 text-red-400">
                                                        <span className="w-2 h-2 rounded-full bg-red-500"></span>
                                                        시즌 종료
                                                    </span>
                                                );
                                            }

                                            return (
                                                <>
                                                    <span className="flex items-center gap-2 text-blue-400">
                                                        <span className="relative flex h-2 w-2">
                                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                                        </span>
                                                        시즌 진행 중
                                                    </span>
                                                    <span className="text-slate-400 pl-4 block">
                                                        종료: 금요일 오후 10:00
                                                    </span>
                                                </>
                                            );
                                        })()}
                                    </div>
                                </TooltipContent>
                            </Tooltip>

                            {/* Info Grid */}
                            <div className="flex-1 flex items-center justify-between gap-[clamp(8px,2vw,32px)] min-w-0 relative z-10">
                                <div className="flex flex-col items-start justify-center min-w-0 flex-[1] lg:flex-[1.2]">
                                    <span className="text-[clamp(7px,1.1vw,10px)] text-gray-400 font-bold uppercase tracking-wider group-hover:!text-[#3B82F6] transition-colors whitespace-nowrap">닉네임</span>
                                    <span className="text-[clamp(12px,1.1vw,20px)] font-bold text-gray-900 w-[clamp(120px,20vw,240px)] truncate group-hover:!text-[#1E40AF] transition-colors">{user.nickname}</span>
                                </div>

                                <div className="w-[1px] lg:w-[2px] h-6 lg:h-8 bg-gradient-to-b from-transparent via-gray-600 to-transparent group-hover:via-blue-400 shrink-0 hidden xs:block mx-6 lg:mx-10"></div>

                                <div className="flex items-center gap-3 lg:gap-8 flex-[2] lg:flex-[3] min-w-0 pl-12">
                                    <div className="flex flex-col items-start justify-center min-w-0 whitespace-nowrap">
                                        <span className="text-[clamp(7px,1.1vw,10px)] text-gray-400 font-bold uppercase tracking-wider group-hover:!text-[#3B82F6] transition-colors whitespace-nowrap">예수금</span>
                                        <span className="text-[clamp(12px,1.1vw,20px)] font-bold text-gray-900 group-hover:!text-[#1E40AF] transition-colors truncate w-full">₩{Math.floor(user.balance).toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Blue My Page Button Group */}
                            <div className="shrink-0 pl-2 lg:pl-6 flex items-center gap-4 lg:gap-8">
                                <div className="w-[2px] lg:w-[4px] h-6 lg:h-16 bg-gray-200 hidden md:block"></div>

                                <div className="flex items-center shrink-0 relative group/roi">
                                    <div className={`flex items-center gap-1 lg:gap-1.5 px-1.5 lg:px-3 py-1 lg:py-1.5 rounded-lg lg:rounded-xl border ${profitRate > 0 ? "bg-red-50 text-red-600 border-red-100" :
                                        profitRate < 0 ? "bg-blue-50 text-blue-600 border-blue-100" :
                                            "bg-slate-50 text-slate-600 border-slate-200"
                                        }`}>
                                        {profitRate >= 0 ? <TrendingUp size={clampSize(12, 14)} /> :
                                            profitRate < 0 ? <TrendingDown size={clampSize(12, 14)} /> :
                                                <Minus size={clampSize(12, 14)} />}
                                        <span className="font-mono font-bold text-[clamp(9px,1.2vw,14px)]">
                                            {profitRate > 0 ? "+" : ""}{profitRate.toFixed(1)}%
                                        </span>
                                    </div>
                                    <div className="absolute top-[125%] right-0 w-[240px] lg:w-[280px] bg-gray-900/95 backdrop-blur-md text-white text-[10px] lg:text-sm rounded-xl p-3 lg:p-4 shadow-2xl opacity-0 group-hover/roi:opacity-100 transition-all pointer-events-none z-[70] border border-white/10">
                                        <p className="text-xs text-blue-200 font-bold border-b border-white/10 pb-2 mb-1">수익률 산정 방식</p>
                                        <p className="text-xs mb-2 ">초기 자산 <span className="text-white font-bold">{Math.floor(userInitialBalance / 10000)}만원</span> 대비 현재 자산의 증감률입니다.</p>
                                        <div className="bg-white/5 p-2 rounded text-[9px] space-y-1">
                                            <div className="text-xs flex justify-between"><span>초기 지급금</span><span>₩ {userInitialBalance.toLocaleString()}</span></div>
                                            <div className="text-xs flex justify-between"><span className="text-blue-400 font-bold">현재 총 자산</span><span>₩ {Math.floor(totalAssets).toLocaleString()}</span></div>
                                        </div>
                                    </div>
                                </div>

                                <div className="w-[2px] lg:w-[4px] h-6 lg:h-16 bg-gray-200 hidden md:block"></div>

                                <div className="flex items-center gap-2 bg-blue-600 px-3 py-1.5 rounded-full shadow-md group-hover:bg-blue-700 transition-all duration-300">
                                    <span className="text-[10px] lg:text-xs font-bold text-white uppercase tracking-wider hidden lg:block">My Page</span>
                                    <div className="bg-white/20 rounded-full p-0.5">
                                        <ChevronRight className="w-3 h-3 lg:w-4 lg:h-4 text-white" strokeWidth={3} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Lottery Ticket - Fully Unified Fluid Scaling */}
                    <div className="order-2 lg:order-3 shrink-0 h-[clamp(52px,6vw,84px)] w-[clamp(160px,18vw,220px)] pl-1 lg:pl-4 transition-all duration-500 ease-in-out flex items-center justify-center">
                        <div className="w-full h-full relative group/lottery" onMouseEnter={() => setShowTooltip(true)} onMouseLeave={() => setShowTooltip(false)}>
                            {/* Wrapper for Animation logic - Using percentage (80%) */}
                            <div className={`w-full h-full transition-all duration-700 rounded-2xl relative ${totalTickets > 0 && (soldCount / totalTickets) >= 0.8 ? 'animate-intense-glow' : ''}`}>

                                {/* Multi-layered Flame Particles */}
                                {totalTickets > 0 && (soldCount / totalTickets) >= 0.8 && (
                                    <div className="absolute inset-0 z-0 pointer-events-none overflow-visible">
                                        {/* Particle 1: Small Red */}
                                        <div className="flame-particle w-2 h-3 bg-red-600/60 left-[20%] animate-[flame_1.2s_infinite_ease-in-out]"></div>
                                        {/* Particle 2: Medium Orange */}
                                        <div className="flame-particle w-3 h-5 bg-orange-500/60 left-[40%] animate-[flame_1.8s_infinite_ease-in-out_0.2s]"></div>
                                        {/* Particle 3: Large Amber */}
                                        <div className="flame-particle w-4 h-6 bg-amber-400/60 left-[60%] animate-[flame_1.5s_infinite_ease-in-out_0.5s]"></div>
                                        {/* Particle 4: Small Orange */}
                                        <div className="flame-particle w-2.5 h-4 bg-orange-600/60 left-[80%] animate-[flame_2s_infinite_ease-in-out_0.1s]"></div>
                                    </div>
                                )}

                                <div className={`ticket-shape relative w-full h-full flex items-center bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#B45309] rounded-2xl overflow-hidden border border-white/40 backdrop-blur-[2px] z-10 transition-all duration-700 origin-right group-hover/lottery:rotate-[2deg] ${totalTickets > 0 && (soldCount / totalTickets) >= 0.8 ? '' : 'drop-shadow-[0_10px_30px_rgba(180,83,9,0.35)]'}`}>
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-[-35deg] -translate-x-full animate-shine pointer-events-none"></div>

                                    <div className="flex w-full h-full items-center z-10 px-[clamp(8px,1.2vw,16px)]">
                                        {/* Left: Round Info */}
                                        <div className="flex-[0.8] md:flex-[1] flex flex-col items-center justify-center pr-[clamp(4px,0.8vw,16px)] border-r border-black/10 shrink-0">
                                            <span className="text-[clamp(10px,1vw,12px)] font-bold text-black/50 uppercase">복권</span>
                                            <div className="flex items-baseline gap-[clamp(1px,0.2vw,3px)] whitespace-nowrap">
                                                <span className="text-[clamp(12px,1.2vw,16px)] font-black text-black leading-none">{currentRound || '-'}</span>
                                                <span className="text-[clamp(6px,0.7vw,8px)] font-bold text-black/40 leading-none">회차</span>
                                            </div>
                                        </div>

                                        {/* Right: Quantity & Action Area */}
                                        <div className="flex-[2.5] flex flex-col items-center justify-center pl-[clamp(4px,0.8vw,16px)] gap-[clamp(2px,0.5vw,8px)]">
                                            {/* Quantity Selector */}
                                            <div className="flex items-center gap-[clamp(4px,0.6vw,8px)] bg-black/5 rounded-full px-[clamp(6px,0.8vw,10px)] py-[clamp(1px,0.24vw,4px)] border border-white/20">
                                                <button onClick={(e) => { e.stopPropagation(); handleQuantityChange(-1); }} className="w-[clamp(13px,1.4vw,20px)] h-[clamp(13px,1.4vw,20px)] rounded-full bg-black/10 flex items-center justify-center hover:bg-black/20 cursor-pointer"><Minus size={10} /></button>
                                                <span className="font-bold text-[clamp(10px,1.3vw,18px)] text-black leading-none min-w-[12px] text-center">{ticketQuantity}</span>
                                                <button onClick={(e) => { e.stopPropagation(); handleQuantityChange(1); }} className="w-[clamp(13px,1.4vw,20px)] h-[clamp(13px,1.4vw,20px)] rounded-full bg-black/10 flex items-center justify-center hover:bg-black/20 cursor-pointer"><Plus size={10} /></button>
                                            </div>
                                            {/* BUY Button */}
                                            <button onClick={handleBuyTicket} disabled={isBuying} className={`w-full bg-[#1A1A1A] hover:bg-black text-[#FDE68A] font-bold text-[clamp(7.5px,0.85vw,11px)] py-[clamp(1px,0.4vw,6px)] px-[clamp(6px,1.2vw,12px)] rounded-full shadow-lg relative overflow-hidden group/btn cursor-pointer ${isBuying ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:animate-[shimmer_2s_infinite]"></div>
                                                <span className="relative z-10 flex items-center justify-center gap-0.5 whitespace-nowrap">{isBuying ? '구매중...' : '구매'}<span className="opacity-40">|</span>₩{(ticketQuantity * ticketPrice).toLocaleString()}</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Tooltip */}
                            {showTooltip && (
                                <div className="absolute top-[110%] right-0 w-[240px] bg-slate-900 border border-amber-500/30 rounded-2xl p-4 z-[100] animate-in fade-in zoom-in-95 backdrop-blur-xl shadow-2xl">
                                    <div className="flex items-center gap-2 mb-3 border-b border-white/10 pb-2"><Zap className="text-amber-400" size={16} /><h3 className="font-bold text-xs text-amber-200 tracking-wider">복권 정보</h3></div>
                                    <div className="text-[10px] text-slate-300 space-y-2">
                                        <p className="text-xs flex justify-between"><span>최대 발행:</span> <span className="text-white">{totalTickets} 티켓</span></p>
                                        <p className="text-xs flex justify-between"><span>총 상금:</span> <span className="text-amber-400">판매액의 50%</span></p>
                                        <div className="mt-3 pt-2 border-t border-white/5">
                                            <div className="flex justify-between mb-1.5 font-bold"><span>진행률</span><span>{soldCount}/{totalTickets}</span></div>
                                            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-amber-500 transition-all duration-500" style={{ width: `${(soldCount / totalTickets) * 100}%` }}></div></div>
                                        </div>
                                    </div>
                                    <div className="absolute -top-1.5 right-6 w-3 h-3 bg-slate-900 rotate-45 border-t border-l border-amber-500/30"></div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </header>
        </>
    );
}
