import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import axios from "axios";

// Wait, Step 1073 says line 5.

import { Heart, Battery, Ticket, Info as InfoIcon, Plus, Minus } from "lucide-react";
import { useUser } from "../context/UserContext";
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
    const [showTooltip, setShowTooltip] = useState(false);
    const [ticketQuantity, setTicketQuantity] = useState(1);

    // Calculate Day Count (Mock Start: 2023-01-01)



    // Lottery State
    const [currentRound, setCurrentRound] = useState<number>(1);
    const [ticketPrice, setTicketPrice] = useState<number>(1000); // Default 1,000원


    // Safety check for user
    const rank = user?.rank || 0;
    const roi = user?.roi || 0;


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
                    <div className="flex items-center justify-evenly gap-2 md:gap-3 flex-1 min-w-0">

                        {/* User Info Capsule - Reduced size */}
                        <div
                            className="w-[280px] md:w-[480px] lg:w-[600px]
                                shrink-0 
                                h-12 md:h-20 flex items-center px-2 md:px-4 
                                bg-white/95 backdrop-blur-xl border-2 border-[var(--color-border)]/30 
                                shadow-[0_10px_40px_var(--shadow-light)] rounded-2xl group overflow-hidden relative">
                            {/* My Page Button (Integrated) */}
                            <div
                                onClick={(e) => {
                                    e.stopPropagation();
                                    navigate("/mypage");
                                }}
                                className="
                                        /* 레이아웃 및 크기 축소 */
                                        flex flex-col items-center justify-between shrink-0 cursor-pointer 
                                        px-1 py-1 md:px-2.5 transition-all group/mypage
                                        
                                        active:scale-95
                                    "
                            >
                                {/* 텍스트 크기 및 마진 미세 조정 */}
                                <span className="text-[9px] md:text-[10px] font-bold text-[var(--color-text-secondary)] group-hover/mypage:text-[var(--color-primary)] transition-colors mb-0.5">
                                    마이페이지
                                </span>

                                <div className="
                                        /* 내부 버튼 크기도 살짝 컴팩트하게 조정 */
                                        flex items-center justify-center 
                                        w-7 h-7 md:w-9 md:h-9 
                                        rounded-full transition-all duration-200
                                        
                                        bg-[var(--color-primary)] text-white
                                        
                                        group-hover/mypage:-translate-y-0.5
                                                                               
                                        active:translate-y-1
                                        
                                    ">
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2" /* 선 두께를 약간 조절하여 선명도 유지 */
                                        className="w-4 h-4 md:w-5 md:h-5"
                                    >
                                        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                                        <circle cx="12" cy="7" r="4" />
                                    </svg>
                                </div>
                            </div>
                            <div className="h-5 md:h-10 w-[3px] bg-gray-200 shrink-0" />

                            <div className="flex items-center w-full justify-center h-full">

                                {/* Class */}
                                <div className="flex flex-col items-center justify-center flex-[0.5]">
                                    <span className="text-[12px] font-bold text-[var(--color-text-secondary)] tracking-[0.1em] mb-0.5">등급</span>
                                    <span className={`font-mono text-[18px] font-bold ${classInfo.color} leading-tight text-nowrap`}>
                                        {classInfo.label}
                                    </span>
                                </div>
                                <div className="h-5 md:h-8 w-[3px] bg-gray-200 shrink-0" />

                                {/* Player (Expands) */}
                                <div className="flex flex-col items-center justify-center flex-1">
                                    <span className="text-[12px] font-bold text-[var(--color-text-secondary)] tracking-wider">닉네임</span>
                                    <span className="font-mono justify-center font-bold text-[var(--color-text-primary)] text-[18px] md:text-[18px] leading-tight w-full text-center">
                                        {user.nickname}
                                    </span>
                                </div>

                                <div className="h-5 md:h-10 w-[3px] bg-gray-200 shrink-0" />

                                {/* Balance (Expands) */}
                                <div className="flex flex-col items-center justify-center flex-1">
                                    <span className="text-[12px] md:text-xs font-bold text-[var(--color-text-secondary)] tracking-wider">잔액</span>
                                    <span className="font-mono text-[18px] md:text-[18px] text-[var(--color-text-primary)] font-bold whitespace-nowrap">₩{user.balance.toLocaleString()}</span>
                                </div>

                                <div className="h-5 md:h-10 w-[3px] bg-gray-200 shrink-0" />

                                {/* ROI */}
                                <div className="flex flex-col items-center justify-center flex-1">
                                    <span className="text-[10px] md:text-xs font-bold text-[var(--color-text-secondary)] tracking-wider mb-1">수익률</span>
                                    <div className={`
                                    flex items-center gap-2 px-3 py-1 md:px-4 md:py-1.5 rounded-xl border-2 transition-all transform hover: scale-105
                                    ${isPositiveRoi
                                            ? "bg-red-500 border-red-400 text-white"
                                            : "bg-[#3B82F6] border-blue-400 text-white"
                                        } `}>
                                        {isPositiveRoi ? (
                                            <Heart size={16} className="fill-white animate-pulse" />
                                        ) : (
                                            <Battery
                                                className="w-6 h-3 rotate-180 opacity-80"
                                                strokeWidth={2}
                                            />
                                        )}
                                        <span className="font-pixel text-xs md:text-lg leading-none font-bold">
                                            {isPositiveRoi ? "+" : ""}{user.roi}%
                                        </span>
                                    </div>
                                </div>

                            </div>
                        </div>

                        {/* Lottery Banner - Reduced size */}
                        <div className="w-[180px] md:w-[300px] 
                        shrink-0 
                        h-14 md:h-20 relative group/lottery">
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
                                            <button onClick={() => handleQuantityChange(-1)} className="hover:scale-125 text-black/70 hover:text-black transition-transform cursor-pointer">
                                                <Minus size={8} strokeWidth={4} />
                                            </button>
                                            <span className="font-pixel text-xs md:text-sm text-black font-bold min-w-[12px] text-center">{ticketQuantity}</span>
                                            <button onClick={() => handleQuantityChange(1)} className="hover:scale-125 text-black/70 hover:text-black transition-transform cursor-pointer">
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

                                    {/* 가장 우측: 도움말 아이콘 */}
                                    <div className="pr-1 group/info">
                                        <div
                                            onMouseEnter={() => setShowTooltip(true)}
                                            onMouseLeave={() => setShowTooltip(false)}
                                            className="p-0.5 cursor-help hover:bg-black/5 rounded-full transition-colors"
                                        >
                                            <InfoIcon className="w-3 h-3 text-black/40 group-hover/info:text-black" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 툴팁: 디자인 일관성 유지 */}
                            {showTooltip && (
                                <div className="absolute top-[110%] right-0 w-[260px] bg-black/90 backdrop-blur-xl border-2 border-[#FFD700] rounded-2xl shadow-2xl p-4 z-[100] animate-in fade-in zoom-in-95 duration-200">
                                    <div className="flex items-center gap-2 mb-3 border-b border-[#FFD700]/30 pb-2">
                                        <Ticket className="text-[#FFD700]" size={16} fill="#FFD700" />
                                        <h3 className="font-pixel text-[12px] text-[#FFD700] tracking-wider">WINNER'S RULES</h3>
                                    </div>
                                    <div className="font-pixel text-[10px] text-gray-300 space-y-2">
                                        <p className="flex justify-between"><span>SOLD OUT:</span> <span className="text-white">100 TIX</span></p>
                                        <p className="flex justify-between"><span>JACKPOT:</span> <span className="text-[#FFD700]">50% SALES</span></p>
                                        <p className="flex justify-between border-t border-white/10 pt-2"><span>BURN RATE:</span> <span className="text-red-400">50% V-BURN</span></p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Clock Placeholder - Circular Design */}
                        <div className="w-20 h-20 md:w-24 md:h-24 shrink-0 
                            rounded-full border-4 border-[#FFD700] 
                            bg-gradient-to-br from-white to-gray-100 
                            shadow-[0_8px_25px_rgba(255,215,0,0.4)]
                            flex items-center justify-center
                            relative overflow-hidden">
                            {/* Placeholder content */}
                            <div className="text-center">

                            </div>
                        </div>
                    </div>
                </div>
            </header>
        </>
    );
}
