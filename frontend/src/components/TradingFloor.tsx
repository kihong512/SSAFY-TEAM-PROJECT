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
        <div className="h-full flex flex-col bg-white/95 backdrop-blur-sm rounded-xl border-2 border-[var(--color-border)]/30 shadow-[0_8px_30px_var(--shadow-primary)] overflow-hidden">

            {/* Controls Bar */}
            <div className="p-2 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[var(--color-bg-secondary)] to-[var(--color-bg-gradient-end)] backdrop-blur border-b-2 border-[var(--color-border)]/20 shrink-0">

                {/* Tabs */}
                <div className="flex items-center gap-4">
                    {/* Exchange Tab */}
                    <button
                        onClick={() => setActiveTab("exchange")}
                        className={`
                            relative px-6 py-2 font-bold text-sm tracking-wider rounded-lg transition-all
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
                            relative px-6 py-2 font-bold text-sm tracking-wider rounded-lg transition-all
                            ${activeTab === "my"
                                ? "text-white bg-gradient-to-r from-[var(--color-primary-light)] to-[var(--color-primary)] shadow-[0_0_15px_var(--shadow-strong)] scale-105"
                                : "text-[var(--color-text-secondary)] hover:text-white hover:bg-[var(--color-primary)]/20 border-2 border-[var(--color-border)]/30"
                            }
                        `}
                    >
                        MY STOCKS
                    </button>
                </div>


                {/* View Toggles */}
                <div className="flex rounded-lg p-1 gap-1">
                    <button
                        onClick={() => setViewMode('list')}
                        className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'text-white bg-[var(--color-primary)] shadow-[0_0_10px_var(--shadow-strong)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]'}`}
                    >
                        <List size={20} />
                    </button>
                    <button
                        onClick={() => setViewMode('card')}
                        className={`p-2 rounded-lg transition-all ${viewMode === 'card' ? 'text-white bg-[var(--color-primary)] shadow-[0_0_10px_var(--shadow-strong)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]'}`}
                    >
                        <Grid size={20} />
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar bg-white/60 p-2">

                {/* List Header */}
                {viewMode === "list" && (
                    <div className="grid grid-cols-[60px_2fr_1.5fr_1fr_1fr] sticky top-0 z-20 px-6 py-4 mb-3 text-[var(--color-text-secondary)] text-xs font-bold uppercase tracking-[0.2em] bg-white/90 backdrop-blur-md border-b-2 border-[var(--color-border-light)] rounded-t-xl shadow-sm shrink-0">
                        <div>LOGO</div>
                        <div>종목명</div>
                        <div className="text-right">현재가</div>
                        <div className="text-right">변동</div>
                        <div className="text-right">변동률</div>
                    </div>
                )}

                {/* Scrollable List */}
                <div className="space-y-1">
                    {viewMode === "list" ? (
                        displayedStocks.map((stock) => (
                            <div
                                key={stock.id}
                                onClick={() => onStockClick?.(stock.id)}
                                className="grid grid-cols-[50px_2fr_1.5fr_1fr_1fr] items-center px-4 py-4 rounded-lg hover:bg-white/90 border-2 border-transparent hover:border-[var(--color-primary)]/30 hover:shadow-lg transition-all cursor-pointer group"
                            >
                                <div className={`group-hover:scale-110 transition-transform`}>
                                    <img
                                        src={stock.logo}
                                        alt={stock.name}
                                        className="w-8 h-8 object-contain drop-shadow-sm"
                                        onError={(e) => {
                                            (e.target as HTMLImageElement).src = "/logos/default.png"; // Fallback if needed, or handle gracefully
                                            (e.target as HTMLImageElement).style.display = 'none'; // Or hide
                                        }}
                                    />
                                </div>

                                <div className="flex flex-col">
                                    <div className="flex items-center gap-2">
                                        <span className="text-lg text-[#1E293B] tracking-wide font-bold">{stock.name}</span>
                                        {stock.isNew && (
                                            <span className="animate-pulse bg-red-500 text-white text-[10px] px-1 py-0.5 rounded font-bold font-pixel leading-none">NEW</span>
                                        )}
                                    </div>
                                </div>

                                <div className={`text-right text-base text-[var(--color-primary)] font-bold ${stock.change > 0 ? "text-red-500" : stock.change < 0 ? "text-blue-500" : "text-gray-500"}`}>
                                    ₩{stock.price.toLocaleString()}
                                </div>

                                {isMarketOpen ? (
                                    <>
                                        <div className={`text-right text-sm ${stock.change > 0 ? "text-red-500" : stock.change < 0 ? "text-blue-500" : "text-gray-500"}`}>
                                            {stock.change > 0 ? "▲" : stock.change < 0 ? "▼" : ""} {stock.changeAmount ? Math.abs(stock.changeAmount).toLocaleString() : "0"}
                                        </div>

                                        <div className={`text-right text-sm ${stock.change > 0 ? "text-red-500" : stock.change < 0 ? "text-blue-500" : "text-gray-500"}`}>
                                            {stock.change > 0 ? "+" : ""}{stock.change ? stock.change.toFixed(2) : "0.00"}%
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="col-span-2 flex items-center justify-center">
                                            <span className="text-[12px] px-2 py-0.5 rounded uppercase tracking-wide translate-x-10">
                                                MARKET CLOSED
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 p-1">
                            {displayedStocks.map((stock) => (
                                <div
                                    key={stock.id}
                                    onClick={() => onStockClick?.(stock.id)}
                                    className="bg-white border-2 border-[#E2E8F0] p-3 flex flex-col items-center hover:border-[#60A5FA] hover:shadow-[4px_4px_0px_rgba(96,165,250,0.2)] transition-all cursor-pointer group relative overflow-hidden rounded-none"
                                >
                                    <div className="text-4xl mb-2 group-hover:-translate-y-1 transition-transform">{stock.logo}</div>
                                    <div className="flex items-center gap-1 mb-1">
                                        <h3 className="text-xl text-[var(--color-text-primary)]">{stock.name}</h3>
                                        {stock.isNew && (
                                            <span className="animate-pulse bg-[var(--color-primary)] text-white text-[10px] px-1 py-0.5 rounded font-bold leading-none">NEW</span>
                                        )}
                                    </div>

                                    <div className={`text-base font-bold mb-1.5 ${stock.change > 0 ? "text-[var(--color-primary)]" : stock.change < 0 ? "text-[var(--color-primary)]" : "text-[var(--color-text-secondary)]"}`}>
                                        ₩{stock.price.toLocaleString()}
                                    </div>

                                    {isMarketOpen ? (
                                        <div className={`w-[150px] text-center py-1 rounded-lg ${stock.change > 0 ? "bg-[var(--color-primary)]" : stock.change < 0 ? "bg-[var(--color-primary)]" : "bg-white"}`}>
                                            {stock.change >= 0 ? "+" : ""}{stock.change}%
                                        </div>
                                    ) : (
                                        <div className="w-[150px] text-center py-1 rounded-lg text-slate-500">
                                            MARKET CLOSED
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
