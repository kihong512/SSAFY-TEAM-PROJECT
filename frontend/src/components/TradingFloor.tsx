import { useState, useEffect, useRef } from "react";
import type { Stock } from "../data/mockData";
import { RetroCard } from "./ui/RetroCard";
import { Grid, List, TrendingUp } from "lucide-react";

interface TradingFloorProps {
    stocks: Stock[];
    onStockClick?: (id: string) => void;
}

export function TradingFloor({ stocks, onStockClick }: TradingFloorProps) {
    const [viewMode, setViewMode] = useState<"list" | "card">("list");
    const [activeTab, setActiveTab] = useState<"exchange" | "my">("exchange");

    // Extended Stock type to track trend for animation
    interface LiveStock extends Stock {
        trend?: 'up' | 'down' | 'neutral';
    }

    // Initialize with Bitcoin + Props
    // store initial base prices to calculate standard "change" % relative to day start
    // Initialize stocks from props, filtering out unwanted items (Bitcoin, Anti Gravity)
    const [liveStocks, setLiveStocks] = useState<LiveStock[]>(() => {
        // Data-level handling: Remove "Anti Gravity" and "Bitcoin"
        const cleanStocks = stocks.filter(s =>
            s.id !== "anti-gravity" &&
            s.name.toLowerCase() !== "anti gravity" &&
            s.id !== "btc" &&
            s.name.toLowerCase() !== "bitcoin"
        );
        return cleanStocks.map(s => ({ ...s, trend: 'neutral' }));
    });

    // Store base prices for reliable Change % calculation (Day Start Price)
    // We infer base price from the passed `change` (assuming props are "current" state)
    // base = price / (1 + change/100)
    const basePrices = useRef<Record<string, number>>({});

    // Init base prices once on mount
    useEffect(() => {
        if (Object.keys(basePrices.current).length === 0) {
            liveStocks.forEach(s => {
                basePrices.current[s.id] = s.price / (1 + s.change / 100);
            });
        }
    }, []); // Run once

    useEffect(() => {
        const interval = setInterval(() => {
            setLiveStocks(prevStocks => {
                return prevStocks.map(stock => {
                    // Fluctuation: ±0.1% to ±0.5%
                    // Random volatility between 0.001 (0.1%) and 0.005 (0.5%)
                    const volatility = (Math.random() * (0.005 - 0.001) + 0.001);
                    const direction = Math.random() > 0.5 ? 1 : -1;
                    const percentChange = volatility * direction;

                    const newPrice = Math.floor(stock.price * (1 + percentChange));
                    const basePrice = basePrices.current[stock.id] || stock.price; // fallback

                    // Calc new total change % based on original base price
                    const totalChange = ((newPrice - basePrice) / basePrice) * 100;

                    const isUp = newPrice > stock.price;
                    const isDown = newPrice < stock.price;

                    return {
                        ...stock,
                        price: newPrice,
                        change: parseFloat(totalChange.toFixed(2)),
                        trend: isUp ? 'up' : isDown ? 'down' : 'neutral'
                    };
                });
            });
        }, 1000); // 1.0s update

        return () => clearInterval(interval);
    }, []);

    const displayedStocks = (activeTab === "my" ? liveStocks.slice(0, 3) : liveStocks)
        .filter(s =>
            s.id !== "anti-gravity" &&
            s.name.toLowerCase() !== "anti gravity" &&
            s.id !== "btc" &&
            s.name.toLowerCase() !== "bitcoin"
        );

    return (
        <RetroCard variant="terminal" title="MARKET_TERMINAL_V1.0" icon={<TrendingUp size={16} />} className="h-full max-h-screen rounded-2xl border">
            <div className="flex flex-col h-full min-h-0 bg-white p-2 relative z-10 overflow-hidden">

                {/* Controls Area (Sharp) */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 bg-[#F1F5F9] p-2 border border-[#CBD5E1] shrink-0">

                    {/* Chunky Tabs (Sharp) */}
                    <div className="flex gap-2">
                        <button
                            onClick={() => setActiveTab("exchange")}
                            className={`
                        px-4 py-1 font-pixel text-lg border-2 transition-all active:translate-y-[2px] rounded-none
                        ${activeTab === "exchange"
                                    ? "bg-[#60A5FA] text-white border-[#2563EB] shadow-[2px_2px_0px_#1D4ED8]"
                                    : "bg-white text-[#64748B] border-[#94A3B8] hover:bg-[#F8FAFC]"
                                }
                    `}
                        >
                            EXCHANGE
                        </button>
                        <button
                            onClick={() => setActiveTab("my")}
                            className={`
                        px-4 py-1 font-pixel text-lg border-2 transition-all active:translate-y-[2px] rounded-none
                        ${activeTab === "my"
                                    ? "bg-[#F472B6] text-white border-[#DB2777] shadow-[2px_2px_0px_#BE185D]"
                                    : "bg-white text-[#64748B] border-[#94A3B8] hover:bg-[#F8FAFC]"
                                }
                    `}
                        >
                            MY_STOCKS
                        </button>
                    </div>

                    {/* View Toggles (Sharp) */}
                    <div className="flex gap-1">
                        <button
                            onClick={() => setViewMode("list")}
                            className={`p-2 border-2 rounded-none ${viewMode === 'list' ? 'bg-[#A78BFA] text-white border-[#7C3AED] shadow-[2px_2px_0_#5B21B6]' : 'bg-white text-[#64748B] border-[#94A3B8]'} hover:brightness-110 active:translate-y-1 active:shadow-none transition-all`}
                        >
                            <List size={16} />
                        </button>
                        <button
                            onClick={() => setViewMode("card")}
                            className={`p-2 border-2 rounded-none ${viewMode === 'card' ? 'bg-[#A78BFA] text-white border-[#7C3AED] shadow-[2px_2px_0_#5B21B6]' : 'bg-white text-[#64748B] border-[#94A3B8]'} hover:brightness-110 active:translate-y-1 active:shadow-none transition-all`}
                        >
                            <Grid size={16} />
                        </button>
                    </div>
                </div>

                {/* Data Display */}
                <div className="flex-1 min-h-0 overflow-hidden border border-[#CBD5E1] bg-white p-2 shadow-inner rounded-none flex flex-col">
                    {/* Fixed Header (List View Only) */}
                    {viewMode === "list" && (
                        <div className="grid grid-cols-[50px_2fr_1.5fr_1fr_1fr] px-2 py-2 text-[#475569] font-pixel text-sm border-b-2 border-[#E2E8F0] mb-2 bg-[#F8FAFC] rounded-none shrink-0">
                            <div>ICON</div>
                            <div>NAME</div>
                            <div className="text-right">PRICE</div>
                            <div className="text-right">CHG</div>
                            <div className="text-right">%</div>
                        </div>
                    )}

                    {/* Unified Scroll Container */}
                    <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar">
                        {viewMode === "list" ? (
                            <div className="flex flex-col gap-1">
                                {displayedStocks.map((stock) => (
                                    <div
                                        key={stock.id}
                                        onClick={() => onStockClick?.(stock.id)}
                                        className={`
                                            grid grid-cols-[50px_2fr_1.5fr_1fr_1fr] items-center px-2 py-3 bg-white border border-[#E2E8F0] 
                                            hover:border-[#60A5FA] hover:bg-[#EFF6FF] transition-all duration-300 group cursor-pointer mb-1 rounded-none
                                            ${stock.trend === 'up' ? 'bg-green-50/50' : stock.trend === 'down' ? 'bg-red-50/50' : ''}
                                        `}
                                    >
                                        <div className="text-2xl group-hover:scale-110 transition-transform">{stock.logo}</div>

                                        <div className="flex flex-col">
                                            <span className="font-pixel text-lg text-[#1E293B] tracking-wide font-bold">{stock.name}</span>
                                            <span className="font-pixel text-xs text-[#64748B]">ID: {stock.id}</span>
                                        </div>

                                        <div className={`text-right font-pixel text-xl transition-colors duration-300 ${stock.trend === 'up' ? 'text-[#059669]' : stock.trend === 'down' ? 'text-[#E11D48]' : 'text-[#1E293B]'
                                            }`}>
                                            {stock.price.toLocaleString()}
                                        </div>

                                        <div className={`text-right font-pixel text-sm ${stock.change >= 0 ? "text-[#059669]" : "text-[#E11D48]"}`}>
                                            {stock.change >= 0 ? "▲" : "▼"} {Math.abs(stock.change)}
                                        </div>

                                        <div className={`text-right font-pixel text-sm ${stock.roi >= 0 ? "text-[#059669]" : "text-[#E11D48]"}`}>
                                            {stock.roi}%
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 p-1">
                                {displayedStocks.map((stock) => (
                                    <div
                                        key={stock.id}
                                        onClick={() => onStockClick?.(stock.id)}
                                        className="bg-white border-2 border-[#E2E8F0] p-3 flex flex-col items-center hover:border-[#60A5FA] hover:shadow-[4px_4px_0px_rgba(96,165,250,0.2)] transition-all cursor-pointer group relative overflow-hidden rounded-none"
                                    >
                                        <div className="text-4xl mb-2 group-hover:-translate-y-1 transition-transform">{stock.logo}</div>
                                        <h3 className="font-pixel text-xl text-[#1E293B] mb-1">{stock.name}</h3>

                                        <div className={`font-pixel text-2xl mb-2 transition-colors duration-300 ${stock.trend === 'up' ? 'text-[#059669]' : stock.trend === 'down' ? 'text-[#E11D48]' : 'text-[#4338CA]'
                                            }`}>
                                            ₩{stock.price.toLocaleString()}
                                        </div>

                                        <div className={`w-full text-center font-pixel border py-1 rounded-none ${stock.change >= 0 ? "bg-[#D1FAE5] border-[#059669] text-[#059669]" : "bg-[#FFE4E6] border-[#E11D48] text-[#E11D48]"}`}>
                                            {stock.change >= 0 ? "+" : ""}{stock.change}%
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Status Bar */}
                <div className="mt-2 flex items-center justify-between text-[#64748B] font-pixel text-xs border-t border-[#E2E8F0] pt-2 shrink-0">
                    <span className="flex items-center gap-1"><div className="w-2 h-2 bg-[#10B981] animate-pulse"></div> SYSTEM ONLINE</span>
                    <span>SERVER: SEOUL-01</span>
                </div>
            </div>
        </RetroCard>
    );
}
