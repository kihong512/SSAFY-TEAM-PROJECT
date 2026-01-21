import { useState, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { NEWS_FEED, STOCKS } from "../data/mockData";
import { NewsFeed } from "../components/NewsFeed";
import { RetroCard } from "../components/ui/RetroCard";
import { ArrowLeft, Video, MessageCircle, Heart, Share2, Zap } from "lucide-react";
import { useMarket } from "../context/MarketContext";
import { useUser } from "../context/UserContext";
import type { User } from "../data/mockData";

export function StreamingPage() {
    const { userId } = useParams<{ userId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const decodedUserId = userId ? decodeURIComponent(userId) : "User";
    const { stocks } = useMarket();

    // Broadcaster State
    const isBroadcaster = location.state?.isBroadcaster || false;
    const [isBroadcasting, setIsBroadcasting] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    const startBroadcast = async () => {
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: true
            });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                setIsBroadcasting(true);
                setShowConfirm(false);

                // Handle stream end via browser UI stop button
                stream.getVideoTracks()[0].onended = () => {
                    setIsBroadcasting(false);
                };
            }
        } catch (err) {
            console.error("Error starting broadcast:", err);
            alert("COULD NOT START SCREEN SHARE");
        }
    };

    return (
        <div className="flex-1 grid grid-cols-1 md:grid-cols-[260px_1fr_320px] gap-4 min-h-0 pb-2">
            {/* Left Sidebar: News Feed (Persistent) */}
            <div className="h-full min-h-0 hidden md:block">
                <NewsFeed news={NEWS_FEED} />
            </div>

            {/* Center: Live Stream Player */}
            <div className="h-full min-h-0 flex flex-col gap-4">

                {/* Video Player & Broadcaster Logic */}
                <RetroCard
                    variant="terminal"
                    title={
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => navigate('/')}
                                className="flex items-center gap-2 bg-white px-2 py-1 border-2 border-black shadow-[2px_2px_0_#000] active:translate-y-1 active:shadow-none transition-all font-pixel text-sm hover:bg-gray-50 text-black"
                            >
                                <ArrowLeft size={14} /> BACK_TO_BASE
                            </button>
                            <span>STREAM: {decodedUserId}</span>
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
                                    {!isBroadcasting ? (
                                        <div className="flex flex-col items-center gap-6 z-20">
                                            {showConfirm ? (
                                                <div className="bg-white border-[3px] border-black p-6 shadow-[8px_8px_0_rgba(0,0,0,0.5)] text-center animate-in fade-in zoom-in duration-200">
                                                    <h3 className="font-pixel text-xl mb-4">START BROADCAST?</h3>
                                                    <div className="flex gap-4 justify-center">
                                                        <button
                                                            onClick={startBroadcast}
                                                            className="bg-green-500 hover:bg-green-600 text-white font-pixel text-lg px-6 py-2 border-b-4 border-green-700 active:border-b-0 active:translate-y-1"
                                                        >
                                                            YES
                                                        </button>
                                                        <button
                                                            onClick={() => setShowConfirm(false)}
                                                            className="bg-gray-500 hover:bg-gray-600 text-white font-pixel text-lg px-6 py-2 border-b-4 border-gray-700 active:border-b-0 active:translate-y-1"
                                                        >
                                                            NO
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => setShowConfirm(true)}
                                                    className="group relative"
                                                >
                                                    <div className="absolute inset-0 bg-red-600 blur-xl opacity-50 group-hover:opacity-100 transition-opacity animate-pulse"></div>
                                                    <div className="relative bg-red-500 hover:bg-red-600 text-white font-pixel text-3xl px-8 py-4 border-[4px] border-white shadow-[0_0_20px_rgba(239,68,68,0.6)] active:scale-95 transition-all flex items-center gap-3">
                                                        <div className="w-4 h-4 bg-white rounded-full animate-bounce"></div>
                                                        START BROADCAST
                                                    </div>
                                                </button>
                                            )}
                                        </div>
                                    ) : (
                                        <>
                                            <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-contain bg-black" />
                                            <div className="absolute top-4 left-4 bg-red-600 text-white px-2 py-1 font-pixel text-sm rounded animate-pulse z-20 shadow-lg">
                                                ● ON AIR
                                            </div>
                                            {/* Stop Button */}
                                            <button
                                                onClick={() => {
                                                    if (videoRef.current && videoRef.current.srcObject) {
                                                        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
                                                        tracks.forEach(track => track.stop());
                                                        videoRef.current.srcObject = null;
                                                    }
                                                    setIsBroadcasting(false);
                                                }}
                                                className="absolute bottom-6 right-6 bg-gray-900/80 hover:bg-red-600 text-white font-pixel px-4 py-2 border-2 border-white/20 hover:border-white transition-all z-20 backdrop-blur-sm"
                                            >
                                                STOP BROADCAST
                                            </button>
                                        </>
                                    )}
                                </>
                            ) : (
                                /* VIEWER MODE */
                                <>
                                    <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1611974765270-ca1258634369?q=80&w=1000&auto=format&fit=crop')] bg-cover bg-center opacity-30"></div>
                                    <div className="relative z-10 text-center">
                                        <div className="text-6xl mb-4 animate-pulse">📡</div>
                                        <h2 className="font-pixel text-2xl text-white mb-2">ESTABLISHING UPLINK...</h2>
                                        <p className="font-mono text-green-500 text-sm">{`> CONNECTING TO ${decodedUserId.toUpperCase()}'S TERMINAL`}</p>
                                        <p className="font-mono text-green-500 text-sm mt-1">{`> SIGNAL STRENGTH: 98%`}</p>
                                    </div>

                                    {/* Overlay UI */}
                                    <div className="absolute top-4 left-4 bg-black/50 text-white px-2 py-1 font-pixel text-sm rounded border border-white/20">
                                        🔴 REC
                                    </div>
                                    <div className="absolute top-4 right-4 bg-red-600 text-white px-2 py-1 font-pixel text-sm rounded animate-pulse">
                                        LIVE
                                    </div>

                                    {/* Hover Controls */}
                                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent translate-y-full group-hover:translate-y-0 transition-transform">
                                        <div className="flex items-center gap-4">
                                            <button className="text-white hover:text-green-400"><Video size={24} /></button>
                                            <div className="flex-1 h-1 bg-gray-700 rounded-full overflow-hidden">
                                                <div className="w-full h-full bg-red-500"></div>
                                            </div>
                                            <span className="text-white font-pixel text-sm">00:00:00</span>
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
                    <div className="bg-[#E0E7FF] border-2 border-[#818CF8] px-2 py-1 rounded-t-lg font-pixel font-bold text-[#3730A3] flex items-center gap-2 -mt-3 -mx-3 mb-0 border-b-2 border-x-0 border-t-0 rounded-none shrink-0">
                        <Zap size={16} className="text-[#F59E0B]" /> MARKET_WATCH
                    </div>
                    {/* List */}
                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar -mr-1 pr-1">
                        {stocks.map(stock => (
                            <div key={stock.id} className="flex items-center justify-between p-2 border-b border-dashed border-gray-200 last:border-0 hover:bg-gray-50 transition-colors">
                                <div className="flex items-center gap-2">
                                    <span className="text-xl">{stock.logo}</span>
                                    <div className="flex flex-col">
                                        <span className="font-pixel text-sm font-bold truncate max-w-[80px]">{stock.name}</span>
                                        <span className="text-[10px] text-gray-500">{stock.id}</span>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end">
                                    <span className="font-pixel text-base">{stock.price.toLocaleString()}</span>
                                    <span className={`font-pixel text-sm ${stock.change >= 0 ? "text-red-500" : "text-blue-500"}`}>
                                        {stock.change}%
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Divider */}
                <div className="h-1 bg-gradient-to-r from-transparent via-[#F72585] to-transparent opacity-50"></div>

                {/* Bottom: Mini Trading Console */}
                <div className="flex-1 min-h-0 flex flex-col">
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

    const selectedStock = stocks.find(s => s.id === selectedStockId) || stocks[0];
    const portfolioItem = user.portfolio?.find(p => p.stockId === selectedStockId);
    const currentHolding = portfolioItem?.quantity || 0;

    const numericQty = quantity === '' ? 0 : quantity;
    const totalCost = selectedStock ? selectedStock.price * numericQty : 0;

    const handleBuy = () => {
        if (!numericQty || numericQty <= 0) return;
        if (user.balance < totalCost) {
            alert("INSUFFICIENT FUNDS");
            return;
        }
        trade(selectedStockId, numericQty, true, selectedStock.price);
        setQuantity('');
        alert(`BOUGHT ${numericQty} ${selectedStock.name}`);
    };

    const handleSell = () => {
        if (!numericQty || numericQty <= 0) return;
        if (currentHolding < numericQty) {
            alert("INSUFFICIENT SHARES");
            return;
        }
        trade(selectedStockId, numericQty, false, selectedStock.price);
        setQuantity('');
        alert(`SOLD ${numericQty} ${selectedStock.name}`);
    };

    if (!selectedStock) return null;

    return (
        <div className="flex-1 bg-white border-2 border-[#D946EF] p-2 shadow-lg flex flex-col gap-2 rounded-t-xl rounded-b-none overflow-hidden">
            {/* Header */}
            <div className="bg-[#FAE8FF] border-2 border-[#D946EF] px-2 py-0.5 rounded-t-lg font-pixel font-bold text-[#86198F] flex items-center gap-2 -mt-2 -mx-2 mb-0 border-b-2 border-x-0 border-t-0 rounded-none shrink-0 text-sm">
                <Zap size={14} className="text-[#D946EF]" /> QUICK_TRADE
            </div>

            {/* Stock Selector - ONLY Name */}
            <select
                value={selectedStockId}
                onChange={(e) => setSelectedStockId(e.target.value)}
                className="w-full font-pixel text-sm p-0.5 pl-1 border-2 border-[#F0ABFC] focus:outline-none focus:border-[#D946EF] shrink-0 h-7"
            >
                {stocks.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                ))}
            </select>

            {/* Info Display (Compact Pills) */}
            <div className="grid grid-cols-2 gap-2 text-xs font-pixel shrink-0">
                <div className="bg-gray-100 px-2 py-1 rounded flex items-center">
                    <span className="text-gray-500 text-sm">HOLDING:</span>
                    <span className="font-bold text-[#D946EF] ml-1 text-base">{currentHolding}</span>
                </div>
                <div className="bg-gray-100 px-2 py-1 rounded flex items-center">
                    <span className="text-gray-500 text-sm">BALANCE:</span>
                    <span className="font-bold text-[#D946EF] ml-1 text-base">
                        {(() => {
                            const bal = user.balance;

                            // 1) 1,000만원 이상 → "만 단위"로 표시 (반올림 ❌, 무조건 버림)
                            if (bal >= 10_000_000) {
                                const man = Math.floor(bal / 10_000); // ← 절사(내림)
                                return `${man.toLocaleString()}만`;
                            }

                            // 2) 1,000만원 미만 → 원 단위 그대로 표시
                            return `${bal.toLocaleString()}`;
                        })()}
                    </span>
                </div>
            </div>

            {/* Quantity Input (Left aligned + RESTORED MAX button) */}
            <div className="flex items-center gap-2 shrink-0">
                <span className="font-pixel text-base font-bold w-6">QTY:</span>
                <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => {
                        const val = e.target.value;
                        if (val === '') setQuantity('');
                        else {
                            const parsed = parseInt(val);
                            if (!isNaN(parsed) && parsed >= 0) setQuantity(parsed);
                        }
                    }}
                    className="flex-1 font-pixel text-sm p-0.5 pl-1 border-2 border-[#F0ABFC] text-left no-spinner h-7"
                    style={{ MozAppearance: 'textfield' }}
                />
                <button
                    onClick={() => {
                        const maxBuy = Math.floor(user.balance / selectedStock.price);
                        setQuantity(maxBuy > 0 ? maxBuy : 1);
                    }}
                    className="bg-[#D946EF] hover:bg-[#C026D3] text-white font-pixel px-3 py-1 rounded text-base font-bold transition-colors shadow-sm"
                >
                    MAX
                </button>
            </div>

            {/* Total (Compact) */}
            <div className="text-right font-pixel text-base text-[#D946EF] font-bold shrink-0">
                TOT: ₩{totalCost.toLocaleString()}
            </div>

            {/* Buttons (Preserved size, just ensuring fit) */}
            <div className="grid grid-cols-2 gap-2 shrink-0">
                <button
                    onClick={handleBuy}
                    className="bg-blue-500 text-white font-pixel py-1.0 rounded border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 hover:bg-blue-600 transition-colors flex items-center justify-center text-lg shadow-sm"
                >
                    BUY
                </button>
                <button
                    onClick={handleSell}
                    className="bg-red-500 text-white font-pixel py-1.0 rounded border-b-4 border-red-700 active:border-b-0 active:translate-y-1 hover:bg-red-600 transition-colors flex items-center justify-center text-lg shadow-sm"
                >
                    SELL
                </button>
            </div>

            <style>{`
                .no-spinner::-webkit-inner-spin-button, 
                .no-spinner::-webkit-outer-spin-button { 
                    -webkit-appearance: none; 
                    margin: 0; 
                }
            `}</style>
        </div>
    );
}
