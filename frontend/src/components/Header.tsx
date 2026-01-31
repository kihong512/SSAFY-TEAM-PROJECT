import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import axios from "axios";

// Wait, Step 1073 says line 5.

import { Ticket, Plus, Minus, ChevronRight, TrendingUp, TrendingDown } from "lucide-react";
import { useUser } from "../context/UserContext";

import logoImage from "../assets/images/logo.png";

export function Header() {
    const navigate = useNavigate();
    const { user, buyLottery, stompClient, refreshUser } = useUser();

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
                {/* Responsive Flex Container - Matches Body Layout Logic */}
                <div className="flex flex-nowrap gap-4 px-4 pt-2 pb-3 items-center w-full">

                    {/* Left: Logo (Matches Left Sidebar approx width or shrink-0) - CENTERED */}
                    <div className="shrink-0 flex items-center justify-center h-14 md:h-20 w-auto md:w-[200px]">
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
                                <div className="absolute top-[120%] left-1/2 -translate-x-1/2 w-max bg-gray-900/90 backdrop-blur-md text-white text-[10px] md:text-xs rounded-lg px-3 py-2 shadow-xl opacity-0 group-hover/timer:opacity-100 transition-opacity duration-200 pointer-events-none z-[60] border border-white/10">
                                    <div className="flex flex-col items-center gap-1">
                                        <span className="text-[#FFD700] font-bold">📢 이번 시즌 종료</span>
                                        <span className="text-gray-300">금요일 저녁 6시</span>
                                    </div>
                                    {/* Arrow */}
                                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900/90 rotate-45 border-t border-l border-white/10"></div>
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
                                <div className="w-[2px] h-8 bg-gradient-to-b from-transparent via-gray-200 to-transparent hidden md:block group-hover:via-blue-400 transition-colors"></div>

                                {/* Balance */}
                                <div className="flex flex-col items-end md:items-start justify-center min-w-0 flex-[1.5]">
                                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-0.5 group-hover:!text-[#3B82F6] transition-colors">Total Assets</span>
                                    <span className="font-mono text-base md:text-xl font-bold text-gray-900 tracking-tight group-hover:!text-[#1E40AF] transition-colors">
                                        ₩{user.balance.toLocaleString()}
                                    </span>
                                </div>

                                {/* Vertical Divider (Very Subtle) */}
                                <div className="w-[2px] h-8 bg-gradient-to-b from-transparent via-gray-200 to-transparent hidden md:block group-hover:via-blue-400 transition-colors"></div>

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

                    {/* Right: Lottery Banner - Reduced & Fixed */}
                    <div className="shrink-0 h-14 md:h-24 w-[180px] md:w-[240px] pl-2 md:pl-4">
                        <div
                            className="w-full h-full relative group/lottery"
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
                                <div className="flex w-full items-center z-10 gap-2 md:gap-4 px-2 md:px-4">

                                    {/* 좌측: 라운드 정보 (메인 각인) */}
                                    <div className="flex-[1.2] flex flex-col items-center justify-center border-r-2 border-dashed border-black/10">
                                        <span className="text-[8px] md:text-[10px] font-bold text-black/60 tracking-tighter uppercase">Lottery</span>
                                        <span className="font-pixel text-base md:text-xl text-black font-black leading-none drop-shadow-sm">
                                            RD.{currentRound}
                                        </span>
                                    </div>

                                    {/* 우측: 액션 및 가격 영역 */}
                                    <div className="flex-[1.5] flex flex-col items-center justify-center gap-1">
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
