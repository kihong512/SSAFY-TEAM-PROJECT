import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import axios from "axios";

// Wait, Step 1073 says line 5.

import { Ticket, Plus, Minus, ChevronRight, TrendingUp, TrendingDown, Sun } from "lucide-react";
import { useUser } from "../context/UserContext";
import { useMarket } from "../context/MarketContext";
import logoImage from "../assets/images/logo.png";

export function Header() {
    const navigate = useNavigate();
    const { user, buyLottery, stompClient, refreshUser } = useUser();
    const { gameDate } = useMarket();
    const [showTooltip, setShowTooltip] = useState(false);
    const [ticketQuantity, setTicketQuantity] = useState(1);

    // Calculate Day Count (Mock Start: 2023-01-01)



    // Lottery State
    const [currentRound, setCurrentRound] = useState<number>(1);
    const [ticketPrice, setTicketPrice] = useState<number>(1000); // Default 1,000원
    const [soldCount, setSoldCount] = useState<number>(0);


    // Safety check for user
    const roi = user?.roi || 0;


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
                setSoldCount(data.soldTickets || 0);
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
                else if (data.roundNumber) {
                    setCurrentRound(data.roundNumber);
                    // Update Price if changed
                    if (data.ticketPrice) {
                        setTicketPrice(data.ticketPrice);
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
                {/* Responsive Flex Container */}
                <div className="flex flex-nowrap gap-1 md:gap-4 px-1 md:px-4 pt-1 md:pt-1.5 pb-3 items-center justify-between w-full">

                    {/* Left: Logo */}
                    <div className="flex items-center shrink-0 pr-4">
                        <div className="cursor-pointer hover:scale-105 transition-transform origin-left" onClick={() => navigate("/")}>
                            <img
                                src={logoImage}
                                alt="Trade Quest Logo"
                                className="h-6 md:h-12 xl:h-20 w-auto object-contain drop-shadow-lg"
                            />
                        </div>
                    </div>

                    {/* Center: User Info (Fluid Width) */}
                    <div className="flex-1 flex justify-center items-center px-2 md:px-8 min-w-0">

                        {/* User Info Capsule - Reduced size */}
                        {/* User Info Capsule - IMPROVED */}
                        <div
                            onClick={() => navigate("/mypage")}
                            className="
                                w-full max-w-[320px] md:max-w-[700px] lg:max-w-[900px] shrink-1
                                h-12 md:h-20 flex items-center px-4 md:px-6 gap-4 md:gap-6
                                bg-white/90 backdrop-blur-xl border border-gray-200
                                shadow-[0_4px_12px_rgba(0,0,0,0.05)]
                                hover:border-[var(--color-primary)]/50 hover:bg-white
                                hover:shadow-[0_8px_30px_var(--shadow-primary)] hover:-translate-y-0.5
                                active:scale-[0.98]
                                rounded-2xl cursor-pointer transition-all duration-300
                                group relative overflow-hidden
                            "
                        >
                            {/* Subtle Gradient Background */}
                            <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200 opacity-0 group-hover:opacity-50 transition-opacity duration-300"></div>

                            {/* Sun Clock (Integrated) */}
                            <div className="relative shrink-0 w-10 h-10 md:w-14 md:h-14 group-hover:scale-110 transition-transform duration-300">
                                <div className="absolute inset-0 bg-[#FFD700] rounded-full blur-md opacity-40 animate-pulse"></div>
                                <div className="w-full h-full rounded-full border-2 border-[#fff1ba]
                                        bg-gradient-to-br from-[#FFD700] via-[#FFC800] to-[#FFA500]
                                        shadow-[0_0_10px_rgba(255,215,0,0.5)]
                                        flex flex-col items-center justify-center
                                        relative overflow-hidden z-10">

                                    {/* Shine Effect */}
                                    <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-bl from-white/40 to-transparent pointer-events-none"></div>

                                    <div className="text-center z-10 flex flex-col items-center leading-none mt-0.5">
                                        <Sun size={10} className="text-[#995500] mb-0.5 animate-spin-slow" />
                                        <span className="font-pixel text-[10px] md:text-sm font-black text-white drop-shadow-sm leading-none">
                                            {gameDate.getDate()}
                                        </span>
                                        <span className="font-pixel text-[6px] md:text-[8px] text-[#995500]/80 font-bold uppercase mt-0.5 tracking-wide">
                                            {gameDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* 2. Info Grid (Unified) */}
                            <div className="flex-1 flex items-center justify-between gap-4 md:gap-8 min-w-0 relative z-10">

                                {/* Nickname (Expanded) */}
                                <div className="flex flex-col items-start justify-center min-w-0 flex-[1.2]">
                                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-0.5 group-hover:!text-[#3B82F6] transition-colors">Trader</span>
                                    <span className="text-base md:text-xl font-bold text-gray-900 truncate w-full leading-tight group-hover:!text-[#1E40AF] transition-colors">
                                        {user.nickname}
                                    </span>
                                </div>

                                {/* Vertical Divider (Very Subtle) */}
                                <div className="w-[1px] h-8 bg-gradient-to-b from-transparent via-gray-200 to-transparent hidden md:block group-hover:via-blue-400 transition-colors"></div>

                                {/* Balance */}
                                <div className="flex flex-col items-end md:items-start justify-center min-w-0 flex-[1.5]">
                                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-0.5 group-hover:!text-[#3B82F6] transition-colors">Total Assets</span>
                                    <span className="font-mono text-base md:text-xl font-bold text-gray-900 tracking-tight group-hover:!text-[#1E40AF] transition-colors">
                                        ₩{user.balance.toLocaleString()}
                                    </span>
                                </div>

                                {/* ROI Badge (Desktop) */}
                                <div className="hidden md:flex items-center shrink-0">
                                    <div className={`
                                    flex items-center gap-1.5 px-3 py-1.5 rounded-xl border
                                    ${isPositiveRoi
                                            ? "bg-red-50 text-red-600 border-red-100"
                                            : "bg-blue-50 text-blue-600 border-blue-100"
                                        }
                                `}>
                                        {isPositiveRoi ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                                        <span className="font-mono font-bold text-sm">{isPositiveRoi ? "+" : ""}{user.roi}%</span>
                                    </div>
                                </div>
                            </div>

                            {/* 3. Chevron (Action Cue) */}
                            <div className="shrink-0 text-gray-300 group-hover:text-[var(--color-primary)] group-hover:translate-x-1 transition-all duration-300 pl-2">
                                <ChevronRight size={24} strokeWidth={2.5} />
                            </div>
                        </div> {/* End User Info Center Wrapper */}
                    </div>

                    {/* Right: Lottery Banner - Fixed Right */}
                    <div className="flex items-center justify-end shrink-0 pl-2 md:pl-4">
                        <div
                            className="w-[160px] md:w-[280px] shrink-0 h-14 md:h-20 relative group/lottery"
                            onMouseEnter={() => setShowTooltip(true)}
                            onMouseLeave={() => setShowTooltip(false)}
                        >
                            {/* 메인 티켓 본체 */}
                            <div
                                className="w-full h-full flex relative overflow-hidden transition-all duration-300 transform group-hover/lottery:-translate-y-1 group-hover/lottery:rotate-1
                                /* 티켓 형태 구현: 양 옆 반원 컷아웃 */
                                bg-gradient-to-br from-[#FFD700] via-[#FFB800] to-[#FF8A00]
                                shadow-[0_8px_25px_rgba(255,184,0,0.3)]
                                before:content-[''] before:absolute before:-left-3 before:top-1/2 before:-translate-y-1/2 before:w-6 before:h-6 before:bg-[var(--color-bg-primary)] before:rounded-full
                                after:content-[''] after:absolute after:-right-3 after:top-1/2 after:-translate-y-1/2 after:w-6 after:h-6 after:bg-[var(--color-bg-primary)] after:rounded-full
                                rounded-xl cursor-default border-y-2 border-[#FFE866]/50"
                            >
                                {/* Shimmer 효과: 빛이 지나가는 애니메이션 */}
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover/lottery:animate-[shimmer_1.5s_infinite] pointer-events-none"></div>

                                {/* 내부 그리드 레이아웃 */}
                                <div className="flex w-full items-center z-10">

                                    {/* 좌측: 라운드 정보 (메인 각인) */}
                                    <div className="flex-[1.2] flex flex-col items-center justify-center border-r-2 border-dashed border-black/10 px-2">
                                        <span className="text-[8px] md:text-[10px] font-bold text-black/60 tracking-tighter uppercase">Lottery</span>
                                        <span className="font-pixel text-base md:text-xl text-black font-black leading-none drop-shadow-sm">
                                            RD.{currentRound}
                                        </span>
                                    </div>

                                    {/* 우측: 액션 및 가격 영역 */}
                                    <div className="flex-[1.5] flex flex-col items-center justify-center gap-1 px-1">
                                        {/* 수량 조절기: 아케이드 스타일 */}
                                        <div className="flex items-center gap-1 bg-black/10 rounded-full px-1.5 py-0.5 backdrop-blur-sm">
                                            <button onClick={(e) => { e.stopPropagation(); handleQuantityChange(-1); }} className="hover:scale-125 text-black/70 hover:text-black transition-transform cursor-pointer">
                                                <Minus size={8} strokeWidth={4} />
                                            </button>
                                            <span className="font-pixel text-xs md:text-sm text-black font-bold min-w-[12px] text-center">{ticketQuantity}</span>
                                            <button onClick={(e) => { e.stopPropagation(); handleQuantityChange(1); }} className="hover:scale-125 text-black/70 hover:text-black transition-transform cursor-pointer">
                                                <Plus size={8} strokeWidth={4} />
                                            </button>
                                        </div>

                                        {/* 구매 버튼 */}
                                        <button
                                            onClick={handleBuyTicket}
                                            className="w-full bg-black text-[#FFD700] font-pixel text-[8px] md:text-[10px] py-0.5 rounded-md
                                            shadow-[0_2px_0_rgba(0,0,0,0.3)] hover:shadow-[0_1px_0_rgba(0,0,0,0.3)]
                                            hover:translate-y-[1px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
                                        >
                                            BUY
                                        </button>
                                    </div>


                                </div>
                            </div>

                            {/* 툴팁: 디자인 일관성 유지 */}
                            {showTooltip && (
                                <div className="absolute top-[110%] right-0 w-[260px] bg-black/90 backdrop-blur-xl border-2 border-[#FFD700] rounded-2xl shadow-2xl p-4 z-[100] animate-in fade-in zoom-in-95 duration-200">
                                    <div className="flex items-center gap-2 mb-3 border-b border-[#FFD700]/30 pb-2">
                                        <Ticket className="text-[#FFD700]" size={16} fill="#FFD700" />
                                        <h3 className="font-pixel text-[12px] text-[#FFD700] tracking-wider">복권 규칙</h3>
                                    </div>
                                    <div className="font-pixel text-[10px] text-gray-300 space-y-2">
                                        <p className="flex justify-between"><span>완판 조건:</span> <span className="text-white">100장</span></p>
                                        <p className="flex justify-between"><span>당첨 상금:</span> <span className="text-[#FFD700]">판매금 50%</span></p>
                                        <p className="flex justify-between"><span>소각 비율:</span> <span className="text-red-400">50% 소각</span></p>
                                        <p className="flex justify-between border-t border-white/10 pt-2"><span>현재 판매량:</span> <span className="text-blue-400">{soldCount}/100장</span></p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div> {/* End Right Wrapper */}

                    {/* Sun Clock - Game Date Display */}
                </div>
            </header >
        </>
    );
}
