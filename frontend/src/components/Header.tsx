import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Heart, Battery, Ticket, Trophy, Info as InfoIcon, Plus, Minus } from "lucide-react";
import { Footer } from "./Footer";
import { GameClock } from "./GameClock";
import { useUser } from "../context/UserContext";
import { useMarket } from "../context/MarketContext";
import logoImage from "../assets/images/logo.png";

const getClassInfo = (rank: number) => {
    if (rank <= 10) return { label: "WHALE", color: "text-[#FFD700] drop-shadow-[0_0_8px_rgba(255,215,0,0.6)]" };
    if (rank <= 20) return { label: "MASTER", color: "text-[#E0FFFF] drop-shadow-[0_0_8px_rgba(224,255,255,0.6)]" };
    if (rank <= 50) return { label: "DIAMOND", color: "text-[#7FFFD4] drop-shadow-[0_0_5px_rgba(127,255,212,0.5)]" };
    return { label: "CHALLENGER", color: "text-[#FF69B4] drop-shadow-[0_0_5px_rgba(255,105,180,0.5)]" };
};

export function Header() {
    const navigate = useNavigate();
    const { user, buyLottery, stompClient, refreshUser } = useUser();
    const { gameDate } = useMarket();
    const [showTooltip, setShowTooltip] = useState(false);
    const [ticketQuantity, setTicketQuantity] = useState(1);

    // Calculate Day Count (Mock Start: 2023-01-01)
    const startDate = new Date('2023-01-01');
    const dayCount = gameDate ? Math.floor((gameDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1 : 1;

    // Lottery State
    const [currentRound, setCurrentRound] = useState<number>(1);
    const [ticketPrice, setTicketPrice] = useState<number>(1000); // Default 1,000원
    const [ticketPriceDisplay, setTicketPriceDisplay] = useState<string>("1,000₩");

    // Safety check for user
    const rank = user?.rank || 0;
    const roi = user?.roi || 0;
    const balance = user?.balance || 0;
    const nickname = user?.nickname || "Guest";

    const classInfo = getClassInfo(rank);
    const isPositiveRoi = roi >= 0;

    // Fetch Lottery Info Function (Reusable)
    const fetchLotteryInfo = async () => {
        try {
            // Use relative path '/api' which is proxies to backend
            const response = await axios.get('/api/lottery/current');
            const data = response.data;
            console.log("🎯 Lottery Info Fetched:", data);
            if (data) {
                setCurrentRound(data.roundNumber);
                setTicketPrice(data.ticketPrice);
                setTicketPriceDisplay(`${data.ticketPrice.toLocaleString()}₩`);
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
                    toast.success(`🎉 ${data.roundNumber}회차 추첨 완료! 당첨자: ${data.winnerNickname}`);

                    // 약간의 딜레이 후 다음 라운드 정보 로딩
                    setTimeout(() => {
                        fetchLotteryInfo(); // 다음 라운드 정보 가져오기 (Backend에서 자동생성)
                        refreshUser();      // 내 당첨금/잔액 갱신
                    }, 2000);
                }

                // Case 2: Ticket Purchased (Update Progress)
                else if (data.roundNumber) {
                    setCurrentRound(data.roundNumber);
                    // Update Price if changed
                    if (data.ticketPrice) {
                        setTicketPrice(data.ticketPrice);
                        setTicketPriceDisplay(`${data.ticketPrice.toLocaleString()}₩`);
                    }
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
                {/* Responsive Flex Container - Now attempts to stay in one line as much as possible */}
                <div className="flex flex-nowrap gap-1 md:gap-4 px-1 md:px-4 pt-1 md:pt-1.5 pb-3 items-center justify-between w-full">

                    {/* Left: Logo - Fixed scale logic, shrinks slightly on small screens */}
                    <div className="flex items-center shrink-0">
                        <div className="cursor-pointer hover:scale-105 transition-transform origin-left" onClick={() => navigate("/")}>
                            <img
                                src={logoImage}
                                alt="Trade Quest Logo"
                                className="h-6 md:h-12 xl:h-20 w-auto object-contain drop-shadow-lg"
                            />
                        </div>
                    </div>

                    {/* Center & Right: Fluid Container for UserInfo + Lottery + Clock */}
                    <div className="flex items-center justify-center gap-2 md:gap-6 flex-1 min-w-0">

                        {/* User Info Capsule - Flexible, shrinks first */}
                        <div
                            className="flex-[2.5] min-w-0 basis-0 py-1 bg-white/90 backdrop-blur-xl border border-white/50 h-12 md:h-16 flex items-center px-1.5 md:px-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)] rounded-2xl group shrink-1 overflow-hidden relative"
                        >
                            {/* Inner Content - Pushed up with pb-5 to leave room for button */}
                            <div className="flex items-center gap-1 md:gap-2 w-full min-w-0 justify-between h-full pb-3 md:pb-0">
                                {/* Rank */}
                                <div className="flex flex-col items-center shrink-0 w-[10%] md:w-auto">
                                    <span className="text-[7px] md:text-[10px] font-bold text-gray-400 tracking-wider">RANK</span>
                                    <div className="flex items-center gap-0.5 md:gap-1">
                                        <Trophy className="w-2.5 h-2.5 md:w-4 md:h-4 text-[#FFD700] fill-[#FFD700] drop-shadow-[0_2px_2px_rgba(0,0,0,0.2)]" />
                                        <span className="font-pixel text-xs md:text-2xl text-[#333]">#{rank}</span>
                                    </div>
                                </div>

                                <div className="h-3 md:h-8 w-[1px] bg-gray-200 shrink-0" />

                                {/* Class */}
                                <div className="flex flex-col items-center shrink-0 w-[15%] md:w-auto">
                                    <span className="text-[7px] md:text-[10px] font-bold text-gray-400 tracking-wider">CLASS</span>
                                    <span className={`font-pixel text-[9px] md:text-sm font-bold ${classInfo.color} leading-tight text-nowrap`}>
                                        {classInfo.label}
                                    </span>
                                </div>

                                <div className="h-3 md:h-8 w-[1px] bg-gray-200 shrink-0" />

                                {/* Player (Expands) */}
                                <div className="flex flex-col items-center justify-center min-w-0 flex-1 px-1">
                                    <span className="text-[7px] md:text-[10px] font-bold text-gray-400 tracking-wider">PLAYER</span>
                                    <span className="font-rounded font-bold text-gray-800 text-xs md:text-lg truncate leading-tight w-full text-center">
                                        {nickname}
                                    </span>
                                </div>

                                <div className="h-3 md:h-8 w-[1px] bg-gray-200 shrink-0" />

                                {/* Balance (Expands) */}
                                <div className="flex flex-col items-center justify-center shrink-0 flex-1 px-1">
                                    <span className="text-[7px] md:text-[10px] font-bold text-gray-400 tracking-wider">BALANCE</span>
                                    <span className="font-pixel text-xs md:text-xl text-[#333] whitespace-nowrap">₩{balance.toLocaleString()}</span>
                                </div>

                                <div className="h-3 md:h-8 w-[1px] bg-gray-200 shrink-0" />

                                {/* ROI */}
                                <div className="flex flex-col items-center shrink-0 w-[15%] md:w-auto">
                                    <span className="text-[7px] md:text-[10px] font-bold text-gray-400 tracking-wider">ROI</span>
                                    <div className={`flex px-1.5 md:px-2 py-0.5 md:py-1 rounded-lg items-center gap-1 border shadow-sm ${isPositiveRoi ? "bg-red-500 border-red-400" : "bg-blue-500 border-blue-400"} text-white transition-colors`}>
                                        {isPositiveRoi ? <Heart size={10} className="fill-white animate-pulse md:w-3 md:h-3" /> : <Battery size={10} className="md:w-3 md:h-3" />}
                                        <span className="font-pixel text-xs md:text-base leading-none">{roi}%</span>
                                    </div>
                                </div>

                                <div className="h-3 md:h-8 w-[1px] bg-gray-200 shrink-0" />

                                {/* My Page Button (Integrated) */}
                                <div
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        navigate("/mypage");
                                    }}
                                    className="flex flex-col items-center justify-center shrink-0 cursor-pointer hover:bg-gray-100/50 rounded-lg px-2 transition-colors group/mypage"
                                >
                                    <span className="text-[7px] md:text-[10px] font-bold text-gray-400 tracking-wider group-hover/mypage:text-gray-600 transition-colors">MY PAGE</span>
                                    <div className="flex items-center justify-center bg-gray-100 group-hover/mypage:bg-gray-200 text-gray-400 group-hover/mypage:text-gray-700 rounded-full w-4 h-4 md:w-6 md:h-6 transition-all mt-0.5">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-2.5 h-2.5 md:w-3.5 md:h-3.5"><path d="m9 18 6-6-6-6" /></svg>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Lottery Section - Flexible, shrinks second */}
                        <div className="flex-[1.1] relative shrink-1 min-w-0 md:min-w-[100px] h-12 md:h-16 group/lottery">
                            <div
                                className="ticket-shape w-full h-full flex relative overflow-hidden bg-[#FFD60A] shadow-[0_5px_15px_rgba(255,214,10,0.3)] items-center cursor-default"
                            >
                                {/* Ticket Design Background Elements */}
                                <div className="absolute inset-0 border-y-2 border-dashed border-[#B49500]/30 pointer-events-none"></div>
                                <div className="absolute left-[8px] md:left-[12px] top-0 bottom-0 w-[2px] border-r-2 border-dashed border-[#B49500]/30"></div>
                                <div className="absolute right-[30px] md:right-[50px] top-0 bottom-0 w-[2px] border-l-2 border-dashed border-[#B49500]/30 hidden sm:block z-0"></div>

                                {/* Content Grid */}
                                <div className="grid grid-cols-[1fr_auto_auto] gap-0.5 md:gap-2 w-full pl-3 md:pl-6 pr-1 md:pr-2 z-10 h-full items-center">

                                    {/* Left: Info */}
                                    <div className="flex flex-col items-start gap-0.5 overflow-hidden">
                                        <span className="font-pixel text-sm md:text-3xl text-[#7A4F01] font-bold leading-none mt-1 whitespace-nowrap">ROUND {currentRound}</span>
                                        <span className="font-pixel text-[9px] md:text-base text-[#7A4F01]/80 leading-none whitespace-nowrap">{ticketPriceDisplay}</span>
                                    </div>

                                    {/* Middle: Controls */}
                                    <div className="flex flex-col items-end justify-center gap-0.5 md:gap-1 mr-0.5 md:mr-2">
                                        <div className="flex items-center gap-0.5 md:gap-2 bg-[#F1C40F] rounded px-1 py-0.5 shadow-inner">
                                            <button onClick={() => handleQuantityChange(-1)} className="p-0 md:p-0.5 hover:bg-[#E67E22] rounded text-[#7A4F01] hover:text-white transition-colors cursor-pointer">
                                                <Minus size={8} className="md:w-3 md:h-3" />
                                            </button>
                                            <span className="font-pixel text-xs md:text-lg text-[#7A4F01] min-w-[10px] md:min-w-[20px] text-center leading-none">{ticketQuantity}</span>
                                            <button onClick={() => handleQuantityChange(1)} className="p-0 md:p-0.5 hover:bg-[#E67E22] rounded text-[#7A4F01] hover:text-white transition-colors cursor-pointer">
                                                <Plus size={8} className="md:w-3 md:h-3" />
                                            </button>
                                        </div>
                                        <button onClick={handleBuyTicket} className="bg-[#FF4D4D] hover:bg-[#FF3333] hover:scale-105 active:scale-95 text-white font-bold text-[9px] md:text-xs px-2 md:px-3 py-0.5 md:py-1 rounded shadow-md transition-all font-pixel whitespace-nowrap leading-none cursor-pointer">
                                            BUY TICKET
                                        </button>
                                    </div>

                                    {/* Right: Tooltip Trigger */}
                                    <div className="flex items-center justify-center h-full relative">
                                        <div onMouseEnter={() => setShowTooltip(true)} onMouseLeave={() => setShowTooltip(false)}>
                                            <div className="p-1 md:p-2 cursor-help hover:scale-110 transition-transform">
                                                <InfoIcon className="w-3.5 h-3.5 md:w-[18px] md:h-[18px] text-[#7A4F01]" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Tooltip - Rendered outside overflow-hidden container */}
                            {showTooltip && (
                                <div className="absolute top-full right-0 mt-2 w-[280px] bg-[#1a1a2e]/95 backdrop-blur-md border border-[#FFD60A] rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] p-4 z-[100] text-left pointer-events-none origin-top-right animate-in fade-in slide-in-from-top-2 duration-200">
                                    <div className="flex items-center gap-2 mb-2 pb-2 border-b border-white/10">
                                        <Ticket className="text-[#FFD60A]" size={14} />
                                        <h3 className="font-bold text-[#FFD60A] text-xs tracking-wide">복권 규칙 (LOTTERY RULES)</h3>
                                    </div>
                                    <div className="text-[11px] text-slate-300 leading-relaxed font-sans space-y-1">
                                        <p>✅ <span className="text-white font-bold">100장 완판 시</span> 즉시 자동 추첨됩니다.</p>
                                        <p>💰 당첨금은 <span className="text-[#FFD700]">총 판매액의 50%</span>입니다.</p>
                                        <p>🔥 나머지 50%는 가치 상승을 위해 <span className="text-[#FF4D4D] font-bold">전액 소각</span>됩니다.</p>
                                    </div>
                                </div>
                            )}
                        </div>


                        {/* Compact Clock for smaller screens? or just hide. User's 'Proportional' request suggests keeping it if possible */}
                        <div className="hidden md:block shrink-0 origin-right">
                            <GameClock startDate={gameDate} dayCount={dayCount} />
                        </div>
                    </div>
                </div>
            </header>
            <Footer />
        </>
    );
}
