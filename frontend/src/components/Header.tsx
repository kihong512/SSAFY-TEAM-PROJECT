import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Minus, ChevronRight, TrendingUp, TrendingDown, Clock, Dices, Sparkles } from "lucide-react";
import { useUser } from "../context/UserContext";
import { useMarket } from "../context/MarketContext";
import { Tooltip, TooltipTrigger, TooltipContent } from "./ui/tooltip";
import logoImage from "../assets/images/logo.png";
import { SlotReel } from './ui/SlotReel';
import { lotteryApi } from "../api/lotteryApi";
import { useClicker } from "../hooks/useClicker";
import { AnimatePresence, motion } from "framer-motion";

interface ReelData {
    prev: number;
    current: number;
    next: number;
}

export function Header() {
    const navigate = useNavigate();
    const { user, buyLottery, refreshUser } = useUser();
    const { stocks, initialCapital } = useMarket();
    const { handleClick, moneyPerClick, sessionMoney, progress, level, clicksRemaining } = useClicker();
    const [clickEffects, setClickEffects] = useState<{ id: number; x: number; y: number; val: number }[]>([]);

    const handleTrackerClick = (e: React.MouseEvent) => {
        handleClick();

        // Add visual effect
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const newEffect = {
            id: Date.now(),
            x,
            y,
            val: moneyPerClick
        };

        setClickEffects(prev => [...prev, newEffect]);

        // Cleanup after animation
        setTimeout(() => {
            setClickEffects(prev => prev.filter(item => item.id !== newEffect.id));
        }, 1000);
    };

    // Helper for responsive icon sizing
    const clampSize = (min: number, max: number) => {
        if (typeof window === 'undefined') return min;
        const width = window.innerWidth;
        if (width < 375) return min;
        if (width > 1024) return max;
        return min + (max - min) * ((width - 375) / (1024 - 375));
    };



    // Lottery State

    const [reels, setReels] = useState<ReelData[]>([
        { prev: 28, current: 5, next: 12 },
        { prev: 2, current: 18, next: 29 },
        { prev: 15, current: 30, next: 1 },
        { prev: 9, current: 7, next: 22 },
        { prev: 21, current: 11, next: 6 },
    ]);
    const [isSpinning, setIsSpinning] = useState(false);
    const [ticketPrice, setTicketPrice] = useState(1000); // Default

    useEffect(() => {
        lotteryApi.getTicketPrice().then(setTicketPrice).catch(console.error);
    }, []);

    // Calculate Financials for ROI Display
    const userInitialBalance = user.initialBalance ?? initialCapital;

    // Calculate stock portfolio value
    const stockPortfolioValue = user.portfolio.reduce((sum, item) => {
        const stock = stocks.find(s => s.id === item.stockId);
        return sum + (stock ? stock.price * item.quantity : 0);
    }, 0);

    const totalAssets = user.balance + stockPortfolioValue;
    const totalProfit = totalAssets - userInitialBalance;
    const profitRate = userInitialBalance > 0 ? (totalProfit / userInitialBalance) * 100 : 0;

    useEffect(() => {
        refreshUser();
    }, []);

    // 1~30 사이의 중복되지 않는 랜덤 숫자 5개 생성
    const generateUniqueRandomNumbers = (): number[] => {
        const numbers: number[] = [];
        while (numbers.length < 5) {
            const randomNum = Math.floor(Math.random() * 30) + 1;
            if (!numbers.includes(randomNum)) {
                numbers.push(randomNum);
            }
        }
        return numbers;
    };

    // 뽑기 버튼 클릭 핸들러 (Backend Integration)
    const handleSpin = async () => {
        if (isSpinning) return;

        setIsSpinning(true);

        try {
            // 1. Generate Numbers First (Client Side Quick Pick)
            const luckyNumbers = generateUniqueRandomNumbers();

            // 2. API Request & Min Animation Time (Parallel)
            // 최소 2초의 애니메이션을 보장하면서 백엔드 요청 진행
            const [success] = await Promise.all([
                buyLottery(luckyNumbers),
                new Promise(resolve => setTimeout(resolve, 2000))
            ]);

            if (success) {
                // 성공 시: 백엔드로 보냈던 그 번호로 멈추게 함
                const finalReels = luckyNumbers.map((num) => {
                    let prev = Math.floor(Math.random() * 30) + 1;
                    let next = Math.floor(Math.random() * 30) + 1;

                    while (prev === num) prev = Math.floor(Math.random() * 30) + 1;
                    while (next === num || next === prev) next = Math.floor(Math.random() * 30) + 1;

                    return { prev, current: num, next };
                });

                setReels(finalReels);
                toast.success(`🎰 Jackpot! 복권 1장 구매 완료!`);
                refreshUser();
            }
        } catch (error) {
            console.error("Spin transaction failed", error);
        } finally {
            setIsSpinning(false);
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

            <header className="w-full z-50 flex justify-center sticky top-0 bg-white/50 backdrop-blur-md border-b border-gray-100">
                <div className="flex flex-wrap lg:flex-nowrap items-center w-full max-w-[1440px] px-[clamp(8px,2vw,32px)] lg:px-8 justify-between transition-all duration-500 ease-in-out py-1.5 lg:py-0">
                    {/* Logo */}
                    <div className="order-1 lg:order-1 shrink-0 flex items-center justify-start h-14 lg:h-20 w-1/3 lg:w-auto transition-all duration-500 ease-in-out">
                        <div className="cursor-pointer hover:scale-105 transition-transform origin-left h-full flex items-center" onClick={() => navigate("/")}>
                            <img src={logoImage} alt="Trade Quest Logo" className="h-[90%] lg:h-[80%] w-auto object-contain drop-shadow-lg" />
                        </div>
                    </div>

                    <div className="order-3 lg:order-2 flex w-full lg:flex-1 min-w-0 justify-center items-center h-12 lg:h-20 px-0 lg:px-4 transition-all duration-500 ease-in-out mt-1 lg:mt-0">
                        <div onClick={() => navigate("/mypage")} className="w-full max-w-[800px] h-full lg:h-[90%] flex items-center px-2 lg:px-6 gap-[clamp(4px,1.5vw,16px)] bg-white/95 backdrop-blur-xl border border-gray-200 shadow-[0_4px_12px_rgba(0,0,0,0.05)] hover:border-[var(--color-primary)]/50 hover:bg-white hover:shadow-[0_8px_30px_var(--shadow-primary)] hover:-translate-y-0.5 active:scale-[0.98] rounded-2xl cursor-pointer transition-all duration-300 group relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200 opacity-0 group-hover:opacity-50 transition-opacity duration-300"></div>

                            {/* Day Tracker */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div
                                        onClick={handleTrackerClick}
                                        className="relative shrink-0 w-8 h-8 lg:w-14 lg:h-14 group/timer cursor-pointer select-none active:scale-95 hover:scale-105 transition-transform duration-100" // Added smoother generic hover/active
                                        style={{
                                            transformOrigin: 'center center'
                                        }}
                                    >
                                        {/* Button Pop Animation Wrapper */}
                                        <motion.div
                                            whileTap={{ scale: 0.85 }}
                                            transition={{ type: "spring", stiffness: 400, damping: 10 }}
                                            className="w-full h-full relative"
                                        >
                                            <div className="absolute inset-0 bg-gray-100 rounded-full shadow-inner"></div>

                                            {/* Level Progress Circle */}
                                            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                                                {/* Background Circle */}
                                                <circle cx="50" cy="50" r="45" fill="none" stroke="#E5E7EB" strokeWidth="8" />

                                                {/* Progress Circle */}
                                                <circle
                                                    cx="50"
                                                    cy="50"
                                                    r="45"
                                                    fill="none"
                                                    stroke="url(#levelGradient)"
                                                    strokeWidth="8"
                                                    strokeLinecap="round"
                                                    strokeDasharray={`${progress * 283} 283`} // 2 * PI * 45 ≈ 283
                                                    className="transition-[stroke-dasharray] duration-100 ease-linear" // Faster update for clicker
                                                />

                                                <defs>
                                                    <linearGradient id="levelGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                                        <stop offset="0%" stopColor="#3B82F6" />
                                                        <stop offset="100%" stopColor="#8B5CF6" />
                                                    </linearGradient>
                                                </defs>
                                            </svg>

                                            {/* Level Text */}
                                            <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
                                                <span className="text-[8px] lg:text-[10px] font-bold text-gray-500 uppercase leading-none">LV.</span>
                                                <span className="text-xs lg:text-xl font-black text-[#1E40AF] leading-none">{level}</span>
                                            </div>
                                        </motion.div>

                                        {/* Click Effects - Enhanced Impact */}
                                        <AnimatePresence>
                                            {clickEffects.map(effect => {
                                                // Dynamic Scale based on Level: Starts at 1.5, +0.05 per level, cap at 4.0
                                                const levelScaleBoost = Math.min(2.5, level * 0.05);
                                                const finalScale = 1.5 + levelScaleBoost;

                                                return (
                                                    <motion.div
                                                        key={effect.id}
                                                        initial={{ opacity: 1, y: 0, scale: 0.5, rotate: Math.random() * 40 - 20 }}
                                                        animate={{
                                                            opacity: 0,
                                                            y: -60, // Fly higher
                                                            scale: finalScale,
                                                            rotate: Math.random() * 20 - 10
                                                        }}
                                                        exit={{ opacity: 0 }}
                                                        transition={{ duration: 0.5, ease: "easeOut" }} // Snappier
                                                        className="absolute z-50 font-black pointer-events-none whitespace-nowrap drop-shadow-md"
                                                        style={{
                                                            left: effect.x,
                                                            top: effect.y,
                                                            color: level >= 10 ? '#FFD700' : '#F59E0B', // Gold for higher levels
                                                            textShadow: '0 2px 0px rgba(255,255,255,1), 0 0 10px rgba(245, 158, 11, 0.5)'
                                                        }}
                                                    >
                                                        +{effect.val}
                                                    </motion.div>
                                                )
                                            })}
                                        </AnimatePresence>
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent side="bottom" className="bg-slate-900 border border-blue-500/30 rounded-2xl p-4 z-50 shadow-2xl">
                                    <div className="flex items-center gap-2 mb-2 border-b border-white/10 pb-2">
                                        <TrendingUp className="text-amber-400" size={16} />
                                        <h3 className="font-bold text-xs text-amber-200 tracking-wider">LEVEL INFO</h3>
                                    </div>
                                    <div className="flex flex-col gap-1.5 text-xs font-medium mb-3">
                                        <div className="flex justify-between items-center text-slate-300">
                                            <span>다음 레벨까지</span>
                                            <span className="text-white font-bold">{clicksRemaining?.toLocaleString()}회</span>
                                        </div>
                                        <div className="w-full bg-slate-800 rounded-full h-1.5 mt-1 overflow-hidden">
                                            <div
                                                className="bg-gradient-to-r from-blue-500 to-amber-500 h-full transition-all duration-300 ease-out"
                                                style={{ width: `${progress * 100}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 mb-2 border-b border-white/10 pb-2 pt-1">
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
                            <div className="flex-1 flex items-center justify-between gap-2 lg:gap-6 min-w-0 relative z-10">
                                <div className="flex flex-col items-start justify-center min-w-0 flex-[1] lg:flex-[1.2]">
                                    <span className="text-[clamp(7px,0.8vw,10px)] text-gray-400 font-bold uppercase tracking-wider group-hover:!text-[#3B82F6] transition-colors whitespace-nowrap hidden sm:block">닉네임</span>
                                    <span className="text-[clamp(10px,1vw,18px)] font-bold text-gray-900 max-w-[clamp(60px,15vw,200px)] truncate group-hover:!text-[#1E40AF] transition-colors">{user.nickname}</span>
                                </div>

                                <div className="w-[1px] lg:w-[1.5px] h-6 lg:h-8 bg-gradient-to-b from-transparent via-gray-300 to-transparent group-hover:via-blue-300 shrink-0 hidden md:block mx-2 lg:mx-4"></div>

                                <div className="flex flex-row items-center justify-between gap-2 lg:gap-4 flex-[4] lg:flex-[8] min-w-0 pl-4">
                                    <div className="flex flex-col items-start justify-center min-w-0 whitespace-nowrap">
                                        <span className="text-[clamp(7px,1.1vw,10px)] text-gray-400 font-bold uppercase tracking-wider group-hover:!text-[#3B82F6] transition-colors whitespace-nowrap">총 자산</span>
                                        <span className="text-[clamp(12px,1.1vw,18px)] font-bold text-gray-900 group-hover:!text-[#1E40AF] transition-colors truncate lg:w-full">
                                            ₩{Math.floor(user.balance + stockPortfolioValue + sessionMoney).toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="w-[1px] h-4 bg-gray-200 mx-2"></div>
                                    <div className="flex flex-col items-start justify-center min-w-0 whitespace-nowrap">
                                        <span className="text-[clamp(7px,1.1vw,10px)] text-gray-400 font-bold uppercase tracking-wider group-hover:!text-[#3B82F6] transition-colors whitespace-nowrap">예수금</span>
                                        <span className="text-[clamp(12px,1.1vw,18px)] font-bold text-gray-900 group-hover:!text-[#1E40AF] transition-colors truncate lg:w-full">₩{Math.floor(user.balance + sessionMoney).toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>


                            {/* Blue My Page Button Group */}
                            <div className="shrink-0 pl-2 lg:pl-3 flex items-center gap-2 lg:gap-3">
                                <div className="w-[2px] lg:w-[4px] h-6 lg:h-16 bg-gray-200 hidden md:block"></div>

                                <div className="flex items-center shrink-0 relative group/roi">
                                    <div className={`flex items-center gap-1 lg:gap-1.5 px-1.5 lg:px-3 py-1 lg:py-1.5 rounded-lg lg:rounded-xl border ${profitRate > 0 ? "bg-red-50 text-red-600 border-red-100" :
                                        profitRate < 0 ? "bg-blue-50 text-blue-600 border-blue-100" :
                                            "bg-slate-50 text-slate-600 border-slate-200"
                                        }`}>
                                        {profitRate >= 0 ? <TrendingUp size={clampSize(12, 14)} /> :
                                            profitRate < 0 ? <TrendingDown size={clampSize(12, 14)} /> :
                                                <Minus size={clampSize(12, 14)} />}
                                        <span className="font-mono font-bold text-[clamp(8px,1vw,13px)]">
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
                    <div className="order-2 lg:order-3 shrink-0 flex items-center justify-end w-1/3 lg:w-auto p-0.5 lg:p-2">
                        {/* Overall Scale Control - Flexible scaling */}
                        <div className="relative flex flex-col items-center justify-center transform transition-transform duration-300 scale-[0.7] xs:scale-[0.8] sm:scale-80 lg:scale-90 origin-right">
                            <div className="relative group">
                                {/* 배경 글로우 - Blue Glow */}
                                <div className="absolute inset-0 bg-amber-500/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                                {/* 슬롯머신 본체 컨테이너 - Light Gold Theme */}
                                <div className="relative flex flex-col items-center p-2 rounded-lg bg-gradient-to-br from-amber-50 to-orange-50 border-1 border-amber-500 shadow-[4px_4px_0px_0px_rgba(217,119,6,0.3)] group-hover:shadow-[6px_6px_0px_0px_rgba(245,158,11,0.4)] group-hover:border-amber-400 transition-all duration-300">
                                    {/* 상단 타이틀 */}
                                    <div className="flex items-center gap-0.5 sm:gap-1 mb-0.5 sm:mb-1 w-full px-0.5 sm:px-1">
                                        <span className="text-[7px] sm:text-base font-bold text-amber-600 uppercase tracking-wider drop-shadow-sm flex-1 text-center">
                                            Jackpot <span className="text-[7px] sm:text-base text-amber-700/80">(₩{ticketPrice.toLocaleString()})</span>
                                        </span>
                                        <Sparkles className="w-1.5 h-1.5 sm:w-2 sm:h-2 text-amber-500 animate-pulse" />
                                        <span className="text-[7px] sm:text-base font-bold text-amber-800 uppercase tracking-wider drop-shadow-sm flex-1 text-center">
                                            로또 5/30
                                        </span>
                                        <span className={`flex h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-lg ${isSpinning ? 'bg-orange-500 animate-ping' : 'bg-amber-400'}`}></span>
                                    </div>

                                    {/* 메인 컨텐츠 영역 (릴 + 버튼 가로 배치) */}
                                    <div className="flex items-center gap-1">
                                        {/* 슬롯 화면 (릴 5개) */}
                                        <div className="flex gap-1 p-1.5 rounded-lg border border-amber-500 shadow-inner relative overflow-hidden">
                                            {reels.map((data, index) => (
                                                <SlotReel
                                                    key={index}
                                                    prev={data.prev}
                                                    current={data.current}
                                                    next={data.next}
                                                    isSpinning={isSpinning}
                                                />
                                            ))}
                                        </div>

                                        {/* 뽑기 버튼 (우측 배치) */}
                                        {/* 뽑기 버튼 (우측 배치) */}
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <button
                                                    onClick={handleSpin}
                                                    disabled={isSpinning}
                                                    className={`
                                                        flex flex-col items-center justify-center
                                                        bg-amber-500
                                                        hover:bg-amber-400
                                                        text-white font-black text-base
                                                        w-12 h-12 rounded-full
                                                        border-2 border-amber-400/50
                                                        shadow-[0_4px_0_rgba(30,58,138,1)]
                                                        active:shadow-none active:translate-y-[4px]
                                                        transition-all duration-150
                                                        group-hover:scale-105
                                                        ${isSpinning ? 'opacity-50 cursor-not-allowed grayscale' : ''}
                                                    `}
                                                >
                                                    <Dices className={`w-5 h-5 mb-0.5 ${isSpinning ? 'animate-spin' : ''}`} />
                                                    <span className="text-[9px] leading-none">{isSpinning ? '...' : 'GO'}</span>
                                                </button>
                                            </TooltipTrigger>
                                            <TooltipContent side="bottom" className="bg-slate-900 border border-blue-500/30 text-white rounded-xl shadow-2xl p-4 max-w-[240px]">
                                                <div className="flex flex-col gap-2">
                                                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                                                        <span className="font-bold text-amber-400 text-xs">로또 5/30</span>
                                                        <span className="font-mono text-xs text-white/70">1,000원</span>
                                                    </div>
                                                    <div className="space-y-1 text-[10px] text-slate-300">
                                                        <p>🎰 화면의 숫자는 <span className="text-white font-bold">추첨된 번호</span>입니다.</p>
                                                        <p>🎫 복권 결과는 <span className="text-blue-400 font-bold">마이 페이지</span>에서 확인하세요!</p>
                                                    </div>
                                                </div>
                                            </TooltipContent>
                                        </Tooltip>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div >
            </header >
        </>
    );
}
