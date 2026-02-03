import { useState } from "react";
import { Grid, List } from "lucide-react";
import { useMarket } from "../context/MarketContext";
import { useUser } from "../context/UserContext";

interface TradingFloorProps {
    onStockClick?: (id: string) => void;
}

export function TradingFloor({ onStockClick }: TradingFloorProps) {
    const [viewMode, setViewMode] = useState<"list" | "card">("list");
    const [activeTab, setActiveTab] = useState<"exchange" | "my">("exchange");

    // Consume shared market data
    const { stocks: liveStocks } = useMarket();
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
        <div className="h-full flex flex-col bg-white/95 backdrop-blur-sm rounded-xl border-2 border-[var(--color-border)]/30 shadow-[0_8px_30px_var(--shadow-primary)] overflow-hidden">

            {/* Controls Bar - Responsive Height & Padding */}
            <div className="min-h-[48px] p-1.5 md:p-2 flex flex-wrap items-center justify-between gap-2 md:gap-4 bg-[#f5f5f5] border-b-2 border-[var(--color-border)]/20 shrink-0 relative z-30">

                {/* Tabs - Scaled for Small Screens */}
                <div className="flex items-center gap-2 md:gap-4">
                    {/* Exchange Tab */}
                    <button
                        onClick={() => setActiveTab("exchange")}
                        className={`
                            relative px-3 md:px-6 py-1.5 md:py-2 font-bold text-xs md:text-sm tracking-wider rounded-lg transition-all cursor-pointer
                            ${activeTab === "exchange"
                                ? "text-white bg-gradient-to-r from-[var(--color-primary-light)] to-[var(--color-primary)] shadow-[0_0_15px_var(--shadow-strong)] scale-105"
                                : "text-[var(--color-text-secondary)] hover:text-white hover:bg-[var(--color-primary)]/20 border-2 border-[var(--color-border)]/30"
                            }
                        `}
                    >
                        거래소
                    </button>

                    {/* My Stocks Tab */}
                    <button
                        onClick={() => setActiveTab("my")}
                        className={`
                            relative px-3 md:px-6 py-1.5 md:py-2 font-bold text-xs md:text-sm tracking-wider rounded-lg transition-all cursor-pointer
                            ${activeTab === "my"
                                ? "text-white bg-gradient-to-r from-[var(--color-primary-light)] to-[var(--color-primary)] shadow-[0_0_15px_var(--shadow-strong)] scale-105"
                                : "text-[var(--color-text-secondary)] hover:text-white hover:bg-[var(--color-primary)]/20 border-2 border-[var(--color-border)]/30"
                            }
                        `}
                    >
                        보유주식
                    </button>
                </div>


                {/* View Toggles - Scaled for Small Screens */}
                <div className="flex rounded-lg p-0.5 md:p-1 gap-0.5 md:gap-1">
                    <button
                        onClick={() => setViewMode('list')}
                        className={`p-1.5 md:p-2 rounded-lg transition-all cursor-pointer ${viewMode === 'list' ? 'text-white bg-[var(--color-primary)] shadow-[0_0_10px_var(--shadow-strong)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]'}`}
                    >
                        <List size={18} className="md:w-5 md:h-5" />
                    </button>
                    <button
                        onClick={() => setViewMode('card')}
                        className={`p-1.5 md:p-2 rounded-lg transition-all cursor-pointer ${viewMode === 'card' ? 'text-white bg-[var(--color-primary)] shadow-[0_0_10px_var(--shadow-strong)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]'}`}
                    >
                        <Grid size={18} className="md:w-5 md:h-5" />
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar bg-white/60">

                {/* List Header */}
                {viewMode === "list" && (
                    <div className="sticky top-0 z-20 px-2 pt-2 bg-[#f5f5f5]">
                        <div className={`grid ${activeTab === "my"
                            ? "grid-cols-[40px_1fr_0.8fr_1fr_1.2fr_1fr] md:grid-cols-[60px_1.5fr_0.8fr_1fr_1.5fr_1fr_1fr]"
                            : "grid-cols-[40px_1fr_1.2fr_1fr] md:grid-cols-[60px_2fr_1.5fr_1fr_1fr]"
                            } px-4 md:px-6 py-4 mb-3 text-[var(--color-text-secondary)] text-[10px] md:text-xs font-bold uppercase tracking-[0.1em] md:tracking-[0.2em] bg-[#f5f5f5] border-b-2 border-[var(--color-border-light)] rounded-t-xl shadow-sm shrink-0 gap-2`}>
                            <div></div>
                            <div>종목명</div>
                            {activeTab === "my" && (
                                <>
                                    <div className="text-right">보유</div>
                                    <div className="text-right">평단</div>
                                </>
                            )}
                            <div className="text-right">현재가</div>
                            <div className={`hidden ${activeTab === "my" ? "lg:block" : "md:block"} text-right`}>변동</div>
                            <div className="text-right">변동률</div>
                        </div>
                    </div>
                )}

                {/* Scrollable List */}
                <div className="space-y-1 px-2 pb-2">
                    {viewMode === "list" ? (
                        displayedStocks.map((stock) => {
                            const portfolioItem = activeTab === "my" ? user.portfolio?.find(p => p.stockId === stock.id) : null;

                            return (
                                <div
                                    key={stock.id}
                                    onClick={() => onStockClick?.(stock.id)}
                                    className={`grid ${activeTab === "my"
                                        ? "grid-cols-[40px_1fr_0.8fr_1fr_1.2fr_1fr] md:grid-cols-[60px_1.5fr_0.8fr_1fr_1.5fr_1fr_1fr]"
                                        : "grid-cols-[40px_1fr_1.2fr_1fr] md:grid-cols-[60px_2fr_1.5fr_1fr_1fr]"
                                        } items-center px-3 md:px-4 py-3 md:py-4 rounded-lg hover:bg-white/90 border-2 border-transparent hover:border-[var(--color-primary)]/30 hover:shadow-lg transition-all cursor-pointer group gap-2`}
                                >
                                    <div className="group-hover:scale-110 transition-transform text-xl md:text-2xl">
                                        {stock.logo}
                                    </div>

                                    <div className="flex flex-col min-w-0">
                                        <div className="flex items-center gap-1 md:gap-2">
                                            <span className="text-sm md:text-lg text-[#1E293B] tracking-wide font-bold truncate">{stock.name}</span>
                                            {stock.isNew && (
                                                <span className="animate-pulse bg-red-500 text-white text-[8px] md:text-[10px] px-1 py-0.5 rounded font-bold leading-none">NEW</span>
                                            )}
                                        </div>
                                    </div>

                                    {activeTab === "my" && (
                                        <>
                                            <div className="text-right text-xs md:text-sm font-bold text-slate-700">
                                                {portfolioItem?.quantity.toLocaleString()}
                                            </div>
                                            <div className="text-right text-xs md:text-sm font-bold text-slate-500">
                                                {Math.floor(portfolioItem?.averagePrice || 0).toLocaleString()}
                                            </div>
                                        </>
                                    )}

                                    <div className={`text-right text-sm md:text-base font-bold ${stock.change > 0 ? "text-red-500" : stock.change < 0 ? "text-blue-500" : "text-slate-600"}`}>
                                        ₩{stock.price.toLocaleString()}
                                    </div>

                                    {(stock.isActive !== false) ? (
                                        <>
                                            <div className={`hidden ${activeTab === "my" ? "lg:block" : "md:block"} text-right text-sm ${stock.change > 0 ? "text-red-400" : stock.change < 0 ? "text-blue-400" : "text-gray-500"}`}>
                                                {stock.change > 0 ? "▲" : stock.change < 0 ? "▼" : ""} {stock.changeAmount ? Math.abs(stock.changeAmount).toLocaleString() : "0"}
                                            </div>

                                            <div className={`text-right flex flex-col items-end gap-0.5 ${stock.change > 0 ? "text-red-400" : stock.change < 0 ? "text-blue-400" : "text-gray-500"} font-bold`}>
                                                <span className={`${activeTab === "my" ? "lg:hidden" : "md:hidden"} text-[9px] font-medium leading-none mb-0.5`}>
                                                    {stock.change > 0 ? "▲" : stock.change < 0 ? "▼" : ""} {stock.changeAmount ? Math.abs(stock.changeAmount).toLocaleString() : "0"}
                                                </span>
                                                <span className="text-[11px] md:text-sm">
                                                    {stock.change > 0 ? "+" : ""}{stock.change ? stock.change.toFixed(2) : "0.00"}%
                                                </span>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className={`col-span-1 ${activeTab === "my" ? "lg:col-span-2" : "md:col-span-2"} flex items-center justify-end md:justify-center`}>
                                                <span className="text-slate-500 text-[10px] md:text-xs font-bold px-2 py-0.5 rounded bg-gray-200 uppercase tracking-wide md:translate-x-10">
                                                    휴장
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            );
                        })
                    ) : (
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 p-3">
                            {displayedStocks.map((stock) => (
                                <div
                                    key={stock.id}
                                    onClick={() => onStockClick?.(stock.id)}
                                    className="bg-white border-2 border-[#E2E8F0] p-3 flex flex-col items-center hover:border-[#60A5FA] hover:shadow-[4px_4px_0px_rgba(96,165,250,0.2)] transition-all cursor-pointer group relative overflow-hidden rounded-none"
                                >
                                    <div className="text-4xl mb-2 group-hover:-translate-y-1 transition-transform">{stock.logo}</div>
                                    <div className="flex items-center gap-1 mb-1">
                                        <h3 className="text-lg font-bold text-[var(--color-text-primary)]">{stock.name}</h3>
                                        {stock.isNew && (
                                            <span className="animate-pulse bg-[var(--color-primary)] text-white text-[10px] px-1 py-0.5 rounded font-bold leading-none">NEW</span>
                                        )}
                                    </div>

                                    <div className={`text-sm font-extrabold mb-1.5 ${stock.change > 0 ? "text-red-500" : stock.change < 0 ? "text-blue-500" : "text-[var(--color-text-primary)]"}`}>
                                        {stock.price > 0 ? `₩${stock.price.toLocaleString()}` : "휴장"}
                                    </div>

                                    {(stock.isActive !== false) ? (
                                        <div className={`w-[150px] text-sm font-bold text-center py-1 rounded-lg ${stock.change > 0 ? "bg-red-400" : stock.change < 0 ? "bg-blue-400" : "bg-gray-400"}`}>
                                            {stock.change >= 0 ? "+" : ""}{stock.change}%
                                        </div>
                                    ) : (
                                        <div className="w-[150px] text-sm text-center py-1 rounded-lg bg-gray-100 text-gray-500 font-bold">
                                            휴장
                                        </div>
                                    )}

                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div >

    );
}
