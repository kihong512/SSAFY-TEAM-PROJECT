import { useState, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { NEWS_FEED, STOCKS } from "../data/mockData";
import type { User } from "../data/mockData";
import { NewsFeed } from "../components/NewsFeed";
import { RetroCard } from "../components/ui/RetroCard";
import { ArrowLeft, Video, Zap } from "lucide-react";

interface StreamingPageProps {
    user: User;
    onTrade: (stockId: string, quantity: number, isBuy: boolean, price: number) => void;
}

export function StreamingPage({ user, onTrade }: StreamingPageProps) {
    const { userId } = useParams<{ userId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const decodedUserId = userId ? decodeURIComponent(userId) : "User";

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
                <div className="flex-1 min-h-0 flex flex-col">
                    <div className="bg-[#E0E7FF] border-2 border-[#818CF8] px-2 py-1 mb-2 rounded-t-lg font-pixel font-bold text-[#3730A3] flex items-center gap-2">
                        <Zap size={16} className="text-[#F59E0B]" /> MARKET_WATCH
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar border-2 border-[#818CF8] bg-white p-2 shadow-inner">
                        {STOCKS.map(stock => (
                            <div key={stock.id} className="flex items-center justify-between p-2 border-b border-dashed border-gray-200 last:border-0 hover:bg-gray-50 transition-colors">
                                <div className="flex items-center gap-2">
                                    <span className="text-xl">{stock.logo}</span>
                                    <div className="flex flex-col">
                                        <span className="font-pixel text-sm font-bold truncate max-w-[80px]">{stock.name}</span>
                                        <span className="text-[10px] text-gray-500">{stock.id}</span>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end">
                                    <span className="font-pixel text-sm">{stock.price.toLocaleString()}</span>
                                    <span className={`font-pixel text-xs ${stock.change >= 0 ? "text-red-500" : "text-blue-500"}`}>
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
                <div className="h-[280px] shrink-0 flex flex-col">
                    <div className="bg-[#FAE8FF] border-2 border-[#D946EF] px-2 py-1 mb-2 rounded-t-lg font-pixel font-bold text-[#86198F] flex items-center gap-2">
                        <Zap size={16} className="text-[#D946EF]" /> QUICK_TRADE
                    </div>
                    <MiniTradingConsole user={user} onTrade={onTrade} />
                </div>

            </div>
        </div>
    );
}

// Mini Trading Console Component
function MiniTradingConsole({ user, onTrade }: { user: User, onTrade: (stockId: string, quantity: number, isBuy: boolean, price: number) => void }) {
    const [selectedStockId, setSelectedStockId] = useState<string>(STOCKS[0].id);
    const [quantity, setQuantity] = useState<number>(1);

    const selectedStock = STOCKS.find(s => s.id === selectedStockId) || STOCKS[0];
    const portfolioItem = user.portfolio?.find(p => p.stockId === selectedStockId);
    const currentHolding = portfolioItem?.quantity || 0;
    const totalCost = selectedStock.price * quantity;

    const handleBuy = () => {
        if (user.balance < totalCost) {
            alert("INSUFFICIENT FUNDS");
            return;
        }
        onTrade(selectedStockId, quantity, true, selectedStock.price);
        alert(`BOUGHT ${quantity} ${selectedStock.name}`);
    };

    const handleSell = () => {
        if (currentHolding < quantity) {
            alert("INSUFFICIENT SHARES");
            return;
        }
        onTrade(selectedStockId, quantity, false, selectedStock.price);
        alert(`SOLD ${quantity} ${selectedStock.name}`);
    };

    return (
        <div className="flex-1 bg-white border-2 border-[#D946EF] p-3 shadow-lg flex flex-col gap-3">
            {/* Stock Selector */}
            <select
                value={selectedStockId}
                onChange={(e) => setSelectedStockId(e.target.value)}
                className="w-full font-pixel text-lg p-1 border-2 border-[#F0ABFC] focus:outline-none focus:border-[#D946EF]"
            >
                {STOCKS.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.price})</option>
                ))}
            </select>

            {/* Info Display */}
            <div className="grid grid-cols-2 gap-2 text-xs font-pixel text-gray-600">
                <div className="bg-gray-100 p-1 rounded">
                    HOLDING: <span className="font-bold text-[#D946EF]">{currentHolding}</span>
                </div>
                <div className="bg-gray-100 p-1 rounded">
                    BALANCE: <span className="font-bold text-[#D946EF]">{(user.balance / 10000).toFixed(0)}만</span>
                </div>
            </div>

            {/* Quantity Input */}
            <div className="flex items-center gap-2">
                <span className="font-pixel text-sm font-bold">QTY:</span>
                <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="flex-1 font-pixel text-lg p-1 border-2 border-[#F0ABFC] text-right"
                />
            </div>

            {/* Total */}
            <div className="text-right font-pixel text-lg text-[#D946EF] font-bold">
                TOT: ₩{totalCost.toLocaleString()}
            </div>

            {/* Buttons */}
            <div className="grid grid-cols-2 gap-2 mt-auto">
                <button
                    onClick={handleBuy}
                    className="bg-blue-500 text-white font-pixel py-2 rounded border-b-4 border-blue-700 active:border-b-0 active:translate-y-1"
                >
                    BUY
                </button>
                <button
                    onClick={handleSell}
                    className="bg-red-500 text-white font-pixel py-2 rounded border-b-4 border-red-700 active:border-b-0 active:translate-y-1"
                >
                    SELL
                </button>
            </div>
        </div>
    );
}
