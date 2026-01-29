import { useState } from "react";
import { RetroCard } from "./ui/RetroCard";
import { Grid, List, TrendingUp } from "lucide-react";
import { useMarket } from "../context/MarketContext";
import { useUser } from "../context/UserContext";

interface TradingFloorProps {
    onStockClick?: (id: string) => void;
}

export function TradingFloor({ onStockClick }: TradingFloorProps) {
    const [viewMode, setViewMode] = useState<"list" | "card">("list");
    const [activeTab, setActiveTab] = useState<"exchange" | "my">("exchange");

    // Consume shared market data
    const { stocks: liveStocks, isMarketOpen } = useMarket();
    const { user } = useUser();

    const portfolioStockIds = new Set(user.portfolio?.map(p => p.stockId) || []);
    const displayedStocks = (activeTab === "my"
        ? liveStocks.filter(s => portfolioStockIds.has(s.id))
        : liveStocks)
        .filter(s =>
            s.id !== "anti-gravity" &&
            s.name.toLowerCase() !== "anti gravity" &&
            s.id !== "btc" &&
            s.name.toLowerCase() !== "bitcoin"
        );

    return (
        <div className="flex flex-col h-full min-h-0 bg-white relative z-10 overflow-hidden">

            {/* Controls Area (Sharp) */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1 bg-[#1d293d] p-2 border border-[#204884] shrink-0">
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setActiveTab("exchange")}
                        className={`
                        px-2 py-1 font-mono font-bold text-xl transition-all active:translate-y-[2px] rounded-lg
                        ${activeTab === "exchange"
                                ? "bg-[#60A5FA] text-white"
                                : "bg-white text-[#64748B] hover:bg-[#F8FAFC]"
                            }
                    `}
                    >
                        거래소
                    </button>
                    <button
                        onClick={() => setActiveTab("my")}
                        className={`
                        px-2 py-1 font-mono font-bold text-xl transition-all active:translate-y-[2px] rounded-lg
                        ${activeTab === "my"
                                ? "bg-[#60A5FA] text-white"
                                : "bg-white text-[#64748B] hover:bg-[#F8FAFC]"
                            }
                    `}
                    >
                        보유주식
                    </button>
                </div>

                {/* View Toggles (Sharp) */}
                <div className="flex gap-1">
                    <button
                        onClick={() => setViewMode("list")}
                        className={`p-2 rounded-lg ${viewMode === 'list' ? 'bg-[#A78BFA] text-white' : 'bg-white text-[#64748B]'} hover:brightness-110 active:translate-y-1 active:shadow-none transition-all`}
                    >
                        <List size={16} />
                    </button>
                    <button
                        onClick={() => setViewMode("card")}
                        className={`p-2 rounded-lg ${viewMode === 'card' ? 'bg-[#A78BFA] text-white' : 'bg-white text-[#64748B]'} hover:brightness-110 active:translate-y-1 active:shadow-none transition-all`}
                    >
                        <Grid size={16} />
                    </button>
                </div>
            </div>

            {/* Data Display */}
            <div className="flex-1 min-h-0 overflow-hidden border border-[#CBD5E1] bg-white p-2 shadow-inner rounded-none flex flex-col">
                {/* Fixed Header (List View Only) */}
                {viewMode === "list" && (
                    <div className="grid grid-cols-[50px_2fr_1.5fr_1fr_1fr] px-2 py-2 text-[#475569] font-mono font-extrabold text-sm border-b-2 border-[#E2E8F0] mb-2 bg-[#F8FAFC] rounded-none shrink-0">
                        <div></div>
                        <div>종목명</div>
                        <div className="text-right">가격</div>
                        <div className="text-right">변동</div>
                        <div className="text-right">변동률</div>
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
                                            grid grid-cols-[50px_2fr_1.5fr_1fr_1fr] items-center px-2 py-3 bg-white border border-[#204884] 
                                            hover:border-[#204884] hover:bg-[#EFF6FF] transition-all duration-300 group cursor-pointer mb-1 rounded-none
                                            ${stock.trend === 'up' ? 'bg-green-50/50' : stock.trend === 'down' ? 'bg-red-50/50' : ''}
                                        `}
                                >
                                    <div className="text-2xl group-hover:scale-110 transition-transform">{stock.logo}</div>

                                    <div className="flex flex-col">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono text-lg text-[#1E293B] tracking-wide font-bold">{stock.name}</span>
                                            {stock.isNew && (
                                                <span className="animate-pulse bg-red-500 text-white text-[10px] px-1 py-0.5 rounded font-bold font-pixel leading-none">NEW</span>
                                            )}
                                        </div>
                                        <span className="font-mono text-xs text-[#64748B]">ID: {stock.id}</span>
                                    </div>

                                    <div className={`text-right font-mono text-lg transition-colors duration-300 ${stock.trend === 'up' ? 'text-[#E11D48]' : stock.trend === 'down' ? 'text-[#3982f6]' : 'text-[#1E293B]'
                                        }`}>
                                        {stock.price.toLocaleString()}
                                    </div>

                                    {isMarketOpen ? (
                                        <>
                                            <div className={`text-right font-mono text-sm ${stock.change >= 0 ? "text-red-500" : "text-blue-500"}`}>
                                                {stock.change >= 0 ? "▲" : "▼"} {stock.changeAmount ? Math.abs(stock.changeAmount).toLocaleString() : "0"}
                                            </div>

                                            <div className={`text-right font-mono text-sm ${stock.change >= 0 ? "text-red-500" : "text-blue-500"}`}>
                                                {stock.change >= 0 ? "+" : ""}{stock.change ? stock.change.toFixed(2) : "0.00"}%
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="col-span-2 flex items-center justify-end">
                                                <span className="font-mono text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded border border-slate-200 uppercase tracking-wide">
                                                    MARKET CLOSED
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 p-1">
                            {displayedStocks.map((stock) => (
                                <div
                                    key={stock.id}
                                    onClick={() => onStockClick?.(stock.id)}
                                    className="bg-white border-2 border-[#204884] p-3 rounded-lg flex flex-col items-center hover:border-[#204884] hover:shadow-[4px_4px_0px_rgba(32,72,132,0.2)] transition-all cursor-pointer group relative overflow-hidden"
                                >
                                    <div className="text-4xl mb-2 group-hover:-translate-y-1 transition-transform">{stock.logo}</div>
                                    <div className="flex items-center gap-1 mb-1">
                                        <h3 className="font-mono font-bold text-2xl text-[#1E293B]">{stock.name}</h3>
                                        {stock.isNew && (
                                            <span className="animate-pulse bg-red-500 text-white text-[10px] px-1 py-0.5 rounded-lg font-bold font-mono leading-none">NEW</span>
                                        )}
                                    </div>

                                    <div className={`font-mono font-bold text-xl mb-2 transition-colors duration-300 ${stock.trend === 'up' ? 'text-red-500' : stock.trend === 'down' ? 'text-blue-500' : 'text-[#1E293B]'}`}>
                                        ₩{stock.price.toLocaleString()}
                                    </div>

                                    {isMarketOpen ? (
                                        <div className={`w-[150px] text-center font-mono font-bold border py-1 rounded-lg ${stock.trend === 'up' ? 'text-[#1E293B] bg-red-500 border-red-500' : stock.trend === 'down' ? 'text-[#1E293B] bg-blue-500 border-blue-500' : 'text-[#1E293B]'}`}>
                                            {stock.change >= 0 ? "+" : ""}{stock.change.toFixed(2)}%
                                        </div>
                                    ) : (
                                        <div className="w-[150px] text-center font-mono font-bold border py-1 rounded-lg bg-slate-100 border-slate-300 text-slate-500 text-sm">
                                            MARKET CLOSED
                                        </div>
                                    )}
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
    );
}
