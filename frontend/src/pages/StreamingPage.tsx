import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import AgoraRTC from "agora-rtc-sdk-ng";
import { NewsFeed } from "../components/NewsFeed";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/ui/tooltip";
import { RetroCard } from "../components/ui/RetroCard";
import { ArrowLeft, Video, Zap, Minus, Plus } from "lucide-react";
import { useMarket } from "../context/MarketContext";
import { useUser } from "../context/UserContext";
import { useBroadcast } from "../context/BroadcastContext";
import { broadcastApi } from "../api/broadcastApi";
import { toast } from "sonner";

export function StreamingPage() {
    const { userId } = useParams<{ userId: string }>();
    const navigate = useNavigate();

    const decodedUserId = userId ? decodeURIComponent(userId) : "User";
    const { stocks, isMarketOpen } = useMarket();
    const { user } = useUser();

    // Global Broadcast Context
    const {
        startBroadcast: startGlobalBroadcast,
        stopBroadcast: stopGlobalBroadcast,
        isBroadcasting: isGlobalBroadcasting,
        localVideoTrack
    } = useBroadcast();

    // Numeric ID for API calls
    const currentNumericUserId = user.id;

    // Broadcaster State (from Navigation or URL check? Safe to assume if IDs match)
    // If navigating from Dashboard "Start Broadcast", state passed.
    // Or if URL param matches logged in user.
    const isOwner = user.nickname === decodedUserId;
    // const isBroadcaster = location.state?.isBroadcaster || isOwner; 
    // Simplify: If looking at own page, you are broadcaster.
    const isBroadcaster = isOwner;

    const [showConfirm, setShowConfirm] = useState(false);
    const [isStarting, setIsStarting] = useState(false); // [Added] Loading state

    // Viewer Only State
    // const [viewerClient, setViewerClient] = useState<IAgoraRTCClient | null>(null); // Removed: Client is now managed inside useEffect
    const remoteVideoRef = useRef<HTMLDivElement>(null);

    // Local Preview Ref (for Broadcaster)
    const localVideoRef = useRef<HTMLDivElement>(null);

    // Initialize & Join Viewer Client (Only if NOT broadcaster)
    useEffect(() => {
        if (isBroadcaster || !decodedUserId) return;

        // Agora SDK 로그 레벨 설정 (ERROR만 표시)
        AgoraRTC.setLogLevel(3); // 0: DEBUG, 1: INFO, 2: WARNING, 3: ERROR, 4: NONE

        // 1. Create a fresh client instance for this session
        const client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
        let joined = false;

        const joinStream = async () => {
            try {
                // Set Role: Audience
                await client.setClientRole("audience");

                // Get Broadcast Info
                const info = await broadcastApi.getBroadcastInfo(decodedUserId, currentNumericUserId);

                if (!info.isLive || !info.token || !info.channelName) {

                    return;
                }

                // 2. Setup Event Listeners BEFORE joining (Prevents Race Condition)
                client.on("user-published", async (user, mediaType) => {
                    await client.subscribe(user, mediaType);
                    if (mediaType === "video" && remoteVideoRef.current) {
                        remoteVideoRef.current.innerHTML = "";
                        user.videoTrack?.play(remoteVideoRef.current);
                    }
                    if (mediaType === "audio") {
                        user.audioTrack?.play();
                    }
                });

                // 3. Join Agora Channel

                await client.join(info.appId!, info.channelName, info.token, info.uid);

                // 4. Register Join with Backend
                await broadcastApi.joinViewer(decodedUserId, user.nickname);
                joined = true;

            } catch (err: any) {
                console.error("Failed to join stream as viewer:", err);
            }
        };

        const handleBeforeUnload = () => {
            const url = `/api/broadcast/${encodeURIComponent(decodedUserId)}/viewer/leave?viewerNickname=${encodeURIComponent(user.nickname)}`;
            navigator.sendBeacon(url);
        };

        window.addEventListener("beforeunload", handleBeforeUnload);

        joinStream();

        // Cleanup: Leave channel and destroy client
        return () => {
            window.removeEventListener("beforeunload", handleBeforeUnload);

            if (joined && decodedUserId) {
                broadcastApi.leaveViewer(decodedUserId, user.nickname).catch(e => console.error("Leave failed", e));
            }

            // Safe cleanup
            if (client) {
                client.leave().then(() => {
                    client.removeAllListeners();
                }).catch(err => console.error("Agora leave error:", err));
            }
        };
    }, [isBroadcaster, decodedUserId, currentNumericUserId, user.nickname]);

    // BROADCASTER: Play Local Video (Context Managed)
    useEffect(() => {
        if (isGlobalBroadcasting && localVideoTrack && localVideoRef.current) {

            localVideoRef.current.innerHTML = "";
            localVideoTrack.play(localVideoRef.current);
        }
    }, [isGlobalBroadcasting, localVideoTrack]);

    const handleStartBroadcast = async () => {
        // [UI Feedback] Close modal immediately and show loading state
        setShowConfirm(false);
        setIsStarting(true);

        try {
            await startGlobalBroadcast(`${user.nickname}'s Stream`);
            // Success: isStarting remains true until isGlobalBroadcasting becomes true (handled by useEffect or context)
            setIsStarting(false);
        } catch (err: any) {
            setIsStarting(false); // Reset loading on error
            if (err.name === 'NotAllowedError' || err.message?.includes('Permission denied')) {

                return;
            }

            const status = err.response?.status;
            if (status === 403) {
                alert("🚫 방송 권한이 없습니다.\n(Ranking Top 3 유저만 방송 가능합니다!)");
            } else if (status === 409) {
                alert("⚠️ 방송 시작 실패: 이미 방송 중이거나 시스템 오류가 발생했습니다.\n잠시 후 다시 시도해주세요.");
            } else {
                alert("BROADCAST ERROR: " + (err.message || "See Console"));
            }
        }
    };

    const handleStopBroadcast = async () => {
        await stopGlobalBroadcast();
    };

    return (
        <div className="flex-1 grid grid-cols-1 md:grid-cols-[260px_1fr_320px] gap-4 min-h-0 pb-6">
            {/* Left Sidebar: News Feed (Persistent) */}
            <div className="h-full min-h-0 hidden md:block">
                <NewsFeed />
            </div>

            {/* Center: Live Stream Player */}
            <div className="h-full min-h-0 flex flex-col gap-4">

                {/* Video Player & Broadcaster Logic */}
                <RetroCard
                    variant="terminal"
                    title={
                        <div className="flex items-center gap-4">
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <button
                                        onClick={() => navigate('/')}
                                        className="w-8 h-8 flex rounded-lg items-center gap-2 bg-white px-2 py-1 border-2 border-black shadow-[2px_2px_0_#000] active:translate-y-1 active:shadow-none transition-all text-sm hover:bg-gray-50 text-black"
                                    >
                                        <ArrowLeft size={14} />
                                    </button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom" className="bg-gray-900/95 backdrop-blur-md border-white/10 font-sans">
                                    <div className="flex items-center gap-2">
                                        <span className="text-lg">🏠</span>
                                        <span className="text-white font-medium">메인 화면으로 돌아가기</span>
                                    </div>
                                </TooltipContent>
                            </Tooltip>
                            <div className="flex items-center gap-2 select-none">
                                <span className="text-base font-bold text-white tracking-wider">STREAM:</span>
                                <span className="text-lg font-bold text-white tracking-tight">{decodedUserId}</span>
                            </div>
                        </div>
                    }
                    className="flex-1 min-h-0 border-red-500"
                >
                    <div className="h-full bg-black relative flex flex-col">
                        {/* Video Area */}
                        <div className="flex-1 flex items-center justify-center bg-[#1a1a1a] relative overflow-hidden group">

                            {/* BROADCASTER MODE */}
                            {isBroadcaster ? (
                                <>
                                    {!isGlobalBroadcasting ? (
                                        <div className="flex flex-col items-center gap-6 z-20">
                                            {showConfirm ? (
                                                <div className="bg-white border-[3px] border-black p-6 shadow-[8px_8px_0_rgba(0,0,0,0.5)] text-center animate-in fade-in zoom-in duration-200">
                                                    <h3 className="text-xl mb-4">START BROADCAST?</h3>
                                                    <div className="flex gap-4 justify-center">
                                                        <button
                                                            onClick={handleStartBroadcast}
                                                            className="bg-green-500 hover:bg-green-600 text-white text-lg px-6 py-2 border-b-4 border-green-700 active:border-b-0 active:translate-y-1"
                                                        >
                                                            YES
                                                        </button>
                                                        <button
                                                            onClick={() => setShowConfirm(false)}
                                                            className="bg-gray-500 hover:bg-gray-600 text-white text-lg px-6 py-2 border-b-4 border-gray-700 active:border-b-0 active:translate-y-1"
                                                        >
                                                            NO
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center gap-2">
                                                    {!user.emailVerified && (
                                                        <div className="bg-yellow-500/90 text-black px-4 py-2 rounded font-bold text-sm animate-pulse">
                                                            ⚠️ 방송을 시작하려면 이메일 인증이 필요합니다.
                                                        </div>
                                                    )}
                                                    <button
                                                        onClick={() => {
                                                            if (!user.emailVerified) {
                                                                alert("방송을 시작하려면 이메일 인증이 필요합니다.\n마이페이지 또는 로그인 화면에서 인증을 완료해주세요.");
                                                                return;
                                                            }
                                                            setShowConfirm(true);
                                                        }}
                                                        disabled={!user.emailVerified || isStarting}
                                                        className={`group relative ${(!user.emailVerified || isStarting) ? 'opacity-50 cursor-not-allowed grayscale' : ''}`}
                                                    >
                                                        <div className={`absolute inset-0 bg-red-600 blur-xl opacity-50 group-hover:opacity-100 transition-opacity animate-pulse ${!user.emailVerified ? 'hidden' : ''}`}></div>
                                                        <div className="relative bg-red-500 hover:bg-red-600 text-white text-3xl px-8 py-4 border-[4px] border-white shadow-[0_0_20px_rgba(239,68,68,0.6)] active:scale-95 transition-all flex items-center gap-3">
                                                            {isStarting ? (
                                                                <>
                                                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                                    STARTING...
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <div className="w-4 h-4 bg-white rounded-lg animate-bounce"></div>
                                                                    START BROADCAST
                                                                </>
                                                            )}
                                                        </div>
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <>
                                            {/* Local Preview Container (Changed to DIV for Agora) */}
                                            <div ref={localVideoRef} className="absolute inset-0 w-full h-full bg-black" />

                                            <div className="absolute top-4 left-4 bg-red-600 text-white px-2 py-1 text-sm rounded animate-pulse z-20 shadow-lg font-bold flex items-center gap-2">
                                                <span>● ON AIR</span>
                                            </div>

                                            {/* [Warning Banner] Persistent refresh warning for broadcasters */}
                                            <div className="absolute top-14 left-4 right-4 bg-yellow-400/90 text-black px-3 py-2 text-sm rounded-lg z-20 shadow-[0_4px_0_rgba(0,0,0,0.2)] font-bold text-center animate-pulse border-2 border-black">
                                                🚨 주의: 새로고침(F5) 시 방송이 즉시 종료됩니다! 절대 새로고침 금지! 🚨
                                            </div>
                                            {/* Stop Button */}
                                            <button
                                                onClick={handleStopBroadcast}
                                                className="absolute bottom-6 right-6 bg-gray-900/80 hover:bg-red-600 text-white text-sm px-4 py-2 border-2 border-white/20 hover:border-white transition-all z-20 backdrop-blur-sm"
                                            >
                                                STOP BROADCAST
                                            </button>
                                        </>
                                    )}
                                </>
                            ) : (
                                /* VIEWER MODE */
                                <>
                                    {/* Remote Video Container */}
                                    <div ref={remoteVideoRef} className="absolute inset-0 w-full h-full bg-black z-0">
                                        {/* Fallback waiting UI */}
                                    </div>

                                    {/* Overlay UI */}
                                    <div className="absolute top-4 left-4 bg-black/50 text-white px-2 py-1 text-sm rounded-lg border border-white/20 z-10 pointer-events-none">
                                        🔴 REC
                                    </div>
                                    <div className="absolute top-4 right-4 bg-red-600 text-white px-2 py-1 text-sm rounded-lg animate-pulse z-10 pointer-events-none">
                                        LIVE
                                    </div>

                                    {/* Controls */}
                                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300 z-20">
                                        <div className="flex items-center gap-4">
                                            <div className="flex items-center gap-2">
                                                <Video size={24} className="text-white" />
                                            </div>
                                            <div className="flex-1 h-1 bg-gray-700 rounded-full overflow-hidden">
                                                <div className="w-full h-full bg-red-500"></div>
                                            </div>
                                            <span className="text-white text-sm">LIVE</span>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </RetroCard>
            </div>

            {/* Right Sidebar: Dual Section */}
            <div className="h-full min-h-0 flex flex-col gap-4">

                {/* Top: Global Stock List (Scrollable) */}
                <div className="flex-1 min-h-0 bg-white border-2 border-[#818CF8] p-3 shadow-lg flex flex-col gap-3 rounded-t-xl rounded-b-none">

                    {/* Header */}
                    <div className="bg-[#E0E7FF] border-2 border-[#818CF8] px-2 py-1 rounded-t-lg font-bold text-[#3730A3] flex items-center gap-2 -mt-3 -mx-3 mb-0 border-b-2 border-x-0 border-t-0 rounded-none shrink-0">
                        <Zap size={16} className="text-[#f59e0d]" /> MARKET WATCH
                    </div>
                    {/* List */}
                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar -mr-1 pr-1">
                        {stocks.map(stock => (
                            <div key={stock.id} className="flex items-center justify-between p-2 border-b border-dashed border-gray-200 last:border-0 hover:bg-gray-50 transition-colors">
                                <div className="flex items-center gap-2">
                                    <span className="text-xl">{stock.logo}</span>
                                    <div className="flex flex-col">
                                        <span className="text-sm font-bold whitespace-nowrap">{stock.name}</span>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end">
                                    <span className="text-sm font-bold">{stock.price.toLocaleString()}</span>
                                    {isMarketOpen ? (
                                        <span className={`text-sm font-bold ${stock.change > 0 ? "text-red-500" : stock.change < 0 ? "text-blue-500" : "text-gray-500"}`}>
                                            {stock.change}%
                                        </span>
                                    ) : (
                                        <span className="text-xs font-bold bg-gray-200 text-gray-500 px-1 rounded border border-gray-200 whitespace-nowrap">
                                            휴장
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Bottom: Mini Trading Console */}
                <div className="min-h-0 shrink-0 flex flex-col">
                    <MiniTradingConsole />
                </div>

            </div>
        </div>
    );
}

// Mini Trading Console Component
function MiniTradingConsole() {
    const { stocks } = useMarket();
    const { user, trade } = useUser();

    // Default quantity check, using empty string for convenient typing
    const [selectedStockId, setSelectedStockId] = useState<string>(stocks[0]?.id || "s1");
    const [quantity, setQuantity] = useState<number | ''>('');
    const [mode, setMode] = useState<'BUY' | 'SELL'>('BUY');
    const [isMaxSelected, setIsMaxSelected] = useState(false);

    const selectedStock = stocks.find(s => s.id === selectedStockId) || stocks[0];
    const portfolioItem = user.portfolio?.find(p => p.stockId === selectedStockId);
    const currentHolding = portfolioItem?.quantity || 0;

    const numericQty = quantity === '' ? 0 : quantity;
    const totalCost = selectedStock ? selectedStock.price * numericQty : 0;

    // Helper: Format KRW with "만" unit rule
    const formatKRW = (amount: number) => {
        if (amount >= 10_000) {
            const man = Math.floor(amount / 10_000);
            return `${man.toLocaleString()}만`;
        }
        return `₩${amount.toLocaleString()}`;
    };

    // Helper: Get max purchasable quantity
    const maxBuy = selectedStock ? Math.floor(user.balance / selectedStock.price) : 0;

    // Real-time update for MAX button
    useEffect(() => {
        if (!isMaxSelected || !selectedStock) return;

        if (mode === 'BUY') {
            const max = Math.floor(user.balance / selectedStock.price);
            setQuantity(max > 0 ? max : 1);
        } else {
            setQuantity(currentHolding);
        }
    }, [isMaxSelected, selectedStock?.price, user.balance, currentHolding, mode]);

    // Auto-clamp input based on mode
    const handleQuantityChange = (val: string) => {
        setIsMaxSelected(false);
        if (val === '') {
            setQuantity('');
            return;
        }
        const parsed = parseInt(val);
        if (isNaN(parsed) || parsed < 0) return;

        let clamped = parsed;
        if (mode === 'BUY') {
            if (clamped > maxBuy) clamped = maxBuy;
        } else {
            if (clamped > currentHolding) clamped = currentHolding;
        }
        setQuantity(clamped);
    };

    // Mode Toggle Logic
    const handleModeClick = (targetMode: 'BUY' | 'SELL') => {
        if (mode !== targetMode) {
            setMode(targetMode);
            setQuantity('');
            setIsMaxSelected(false);
        }
    };

    // Execute Trade Logic
    const handleExecute = () => {
        if (!numericQty || numericQty <= 0) return;

        if (mode === 'BUY') {
            if (user.balance < totalCost) {
                toast.error('매수 실패', {
                    description: '예수금이 부족합니다.',
                });
                return;
            }
            trade(selectedStockId, selectedStock.name, numericQty, true, selectedStock.price);
        } else {
            if (currentHolding < numericQty) {
                toast.error('매도 실패', {
                    description: '보유 주식이 부족합니다.',
                });
                return;
            }
            trade(selectedStockId, selectedStock.name, numericQty, false, selectedStock.price);
        }
        setQuantity('');
    };

    if (!selectedStock) return null;

    // dynamic styles based on mode
    const borderColor = mode === 'BUY' ? 'border-red-500' : 'border-blue-500';
    const bgColor = mode === 'BUY' ? 'bg-red-50' : 'bg-blue-50';
    const textColor = mode === 'BUY' ? 'text-red-600' : 'text-blue-600';

    return (
        <div className={`flex-1 bg-white ${borderColor} border-2 p-1 shadow-lg flex flex-col gap-1.5 rounded-t-lg rounded-b-none overflow-hidden transition-colors duration-300 relative`}>
            {/* Terminal Inset Frame */}
            <div className="absolute inset-0.5 border border-black/5 pointer-events-none rounded z-0"></div>

            {/* Header */}
            <div className={`relative z-10 ${bgColor} ${borderColor} border-b px-2 py-0.5 flex items-center gap-2 font-bold ${textColor} text-xs`}>
                <Zap size={16} className="text-[#f59e0d]" />
                <span className="text-sm tracking-wider">미니 거래소</span>
                <div className="flex-1"></div>
                <div className={`w-2 h-2 rounded-lg ${mode === 'BUY' ? 'bg-red-500 animate-pulse' : 'bg-blue-500 animate-pulse'}`}></div>
            </div>

            {/* Stock Selector */}
            <div className="relative z-10 px-1 pt-0.5 group">
                <select
                    value={selectedStockId}
                    onChange={(e) => {
                        setSelectedStockId(e.target.value);
                        setQuantity('');
                        setIsMaxSelected(false);
                    }}
                    className={`w-full h-9 text-sm pl-3 pr-8 border border-gray-200 rounded-lg 
               bg-gray-50 hover:bg-white ${mode === 'BUY' ? 'hover:border-blue-500' : 'hover:border-red-500'} 
               focus:ring-2 ${mode === 'BUY' ? 'focus:ring-red-100' : 'focus:ring-blue-100'} ${mode === 'BUY' ? 'focus:border-red-500' : 'focus:border-blue-500'} 
               transition-all duration-200 outline-none appearance-none cursor-pointer`}
                >
                    {stocks.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                </select>
                {/* 커스텀 화살표 아이콘 (오른쪽 배치) */}
                <div className={`absolute inset-y-0 right-3 flex items-center pointer-events-none text-gray-400 ${mode === 'BUY' ? 'group-hover:text-red-500' : 'group-hover:text-blue-500'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </div>

            {/* Buttons (Mode Toggles Only) */}
            <div className="relative z-10 grid grid-cols-2 gap-2 px-1">
                {/* BUY BUTTON */}
                <button
                    onClick={() => handleModeClick('BUY')}
                    className={`
                        py-1 text-base font-bold flex items-center justify-center transition-all relative group rounded-lg
                        ${mode === 'BUY'
                            ? 'bg-gradient-to-r from-red-400 to-red-600 text-white border-b-2 border-red-700 active:border-b-0 active:translate-y-[2px] shadow-[0_0_15px_var(--shadow-strong)] scale-105'
                            : 'bg-gray-100 text-gray-400 border-b-2 border-gray-200 hover:bg-gray-200'
                        }
                    `}
                >
                    {mode === 'BUY' && <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1 h-1 bg-white rounded-lg"></span>}
                    매수
                </button>

                {/* SELL BUTTON */}
                <button
                    onClick={() => handleModeClick('SELL')}
                    className={`
                        py-1 text-base font-bold flex items-center justify-center transition-all relative group rounded-lg
                        ${mode === 'SELL'
                            ? 'bg-gradient-to-r from-blue-400 to-blue-600 text-white border-b-2 border-blue-700 active:border-b-0 active:translate-y-[2px] shadow-[0_0_15px_var(--shadow-strong)] scale-105'
                            : 'bg-gray-100 text-gray-400 border-b-2 border-gray-200 hover:bg-gray-200'
                        }
                    `}
                >
                    {mode === 'SELL' && <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1 h-1 bg-white rounded-lg"></span>}
                    매도
                </button>
            </div>

            {/* Info Display (Holding / Balance) */}
            <div className="relative z-10 grid grid-cols-2 gap-2 px-1">

                {/* BALANCE */}
                <div className={`flex flex-col items-end p-1 rounded-sm border ${mode === 'BUY' ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-100'} transition-colors`}>
                    <span className="text-[9px] text-gray-500 uppercase leading-none mb-0.5">잔액</span>
                    <span className={`font-bold leading-none ${mode === 'BUY' ? 'text-lg text-red-600' : 'text-sm text-gray-800'}`}>
                        {formatKRW(user.balance)}
                    </span>
                </div>
                {/* HOLDING */}
                <div className={`flex flex-col items-end p-1 rounded-sm border ${mode === 'SELL' ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-100'} transition-colors`}>
                    <span className="text-[9px] text-gray-500 uppercase leading-none mb-0.5">보유 잔고</span>
                    <span className={`font-bold leading-none ${mode === 'SELL' ? 'text-lg text-blue-600' : 'text-sm text-gray-800'}`}>
                        {currentHolding.toLocaleString()}
                    </span>
                </div>
            </div>

            {/* Action Zone: QTY & TOTAL & EXECUTE */}
            <div className="relative z-10 px-1 flex flex-col gap-1 mt-auto mb-0">

                {/* Combined Row: QTY & TOT */}
                <div className="grid grid-cols-2 gap-1 h-8">
                    {/* QTY Input */}
                    <div className={`flex items-center gap-1 border ${mode === 'BUY' ? 'border-red-300' : 'border-blue-300'} bg-white p-0.5 rounded-sm h-full`}>
                        <div className="px-1 text-[12px] font-bold text-gray-500 shrink-0">수량</div>
                        <div className="w-px h-3 bg-gray-200 shrink-0"></div>

                        {/* Minus Button */}
                        <button
                            onClick={() => {
                                const current = quantity === '' ? 0 : quantity;
                                if (current > 0) {
                                    handleQuantityChange(String(current - 1));
                                }
                            }}
                            className="w-4 h-4 flex items-center justify-center bg-gray-100 hover:bg-gray-200 active:scale-90 transition-all rounded-full"
                        >
                            <Minus size={10} className="text-gray-600" />
                        </button>

                        <input
                            type="number"
                            placeholder="0"
                            value={quantity}
                            onChange={(e) => handleQuantityChange(e.target.value)}
                            className="flex-1 text-sm font-bold p-0 text-center focus:outline-none min-w-0 no-spinner"
                        />

                        {/* Plus Button */}
                        <button
                            onClick={() => {
                                const current = quantity === '' ? 0 : quantity;
                                handleQuantityChange(String(current + 1));
                            }}
                            className="w-4 h-4 flex items-center justify-center bg-gray-100 hover:bg-gray-200 active:scale-90 transition-all rounded-full"
                        >
                            <Plus size={10} className="text-gray-600" />
                        </button>

                        <button
                            onClick={() => {
                                setIsMaxSelected(true);
                                if (mode === 'BUY') {
                                    const max = Math.floor(user.balance / (selectedStock?.price || 1));
                                    setQuantity(max > 0 ? max : 1);
                                } else {
                                    setQuantity(currentHolding);
                                }
                            }}
                            className={`
                                ml-1 px-1 py-1 text-[9px] font-bold hover:opacity-80 transition-opacity rounded-lg bg-gray-100 shrink-0 h-full flex items-center
                                ${mode === 'BUY' ? 'text-red-500' : 'text-blue-500'}
                                ${isMaxSelected ? (mode === 'BUY' ? 'bg-red-100 ring-1 ring-red-400' : 'bg-blue-100 ring-1 ring-blue-400') : ''}
                            `}
                        >
                            MAX
                        </button>
                    </div>

                    {/* TOT Display */}
                    <div className={`flex items-center gap-0 border ${mode === 'BUY' ? 'border-red-300' : 'border-blue-300'} bg-gray-50 p-0.5 rounded-sm h-full`}>
                        <div className="px-1 text-[12px] font-bold text-gray-500 shrink-0">총액</div>
                        <div className={`flex-1 text-base font-bold text-right p-0 truncate`}>
                            {totalCost.toLocaleString()}
                        </div>
                    </div>
                </div>

                {/* Row 3: EXECUTE Button */}
                <button
                    onClick={handleExecute}
                    disabled={!numericQty || numericQty <= 0}
                    className={`
                        w-full py-1.5 text-base font-bold text-white rounded-sm shadow-sm
                        transition-all flex items-center justify-center gap-2
                        ${mode === 'BUY'
                            ? 'bg-red-600 hover:bg-red-500 active:bg-red-700 disabled:bg-red-300'
                            : 'bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:bg-blue-300'
                        }
                        disabled:cursor-not-allowed disabled:shadow-none
                    `}
                >
                    주문
                </button>
            </div>

            <style>{`
                .no-spinner::-webkit-inner-spin-button, 
                .no-spinner::-webkit-outer-spin-button { 
                    -webkit-appearance: none; 
                    margin: 0; 
                }
                .agora-video-player {
                    object-fit: contain !important;
                }
            `}</style>
        </div >
    );
}
