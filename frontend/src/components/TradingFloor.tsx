import { useState } from "react";
import { Grid, List, TrendingUp, Smartphone, Save, MessageCircle, Car } from "lucide-react";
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

    // Mapping icons for demo (since removed RetroCard might have had context, re-adding specific icons here or usage)
    const getIcon = (name: string) => {
        if (name.includes("Samsung")) return <Smartphone />;
        if (name.includes("Hynix")) return <Save />;
        if (name.includes("Kakao")) return <MessageCircle />;
        if (name.includes("Hyundai")) return <Car />;
        return <TrendingUp />;
    };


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
                            relative px-6 py-2 font-mono font-bold text-sm tracking-wider rounded-lg transition-all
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
                            relative px-6 py-2 font-mono font-bold text-sm tracking-wider rounded-lg transition-all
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
                <div className="flex bg-white/80 rounded-lg border-2 border-[var(--color-border)]/20 p-1 gap-1">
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
                    <div className="grid grid-cols-[60px_2fr_1.5fr_1fr_1fr] sticky top-0 z-20 px-6 py-4 mb-3 text-[var(--color-text-secondary)] font-mono text-xs font-bold uppercase tracking-[0.2em] bg-white/90 backdrop-blur-md border-b-2 border-[var(--color-border-light)] rounded-t-xl shadow-sm shrink-0">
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
                                <div className={`text-[var(--color-primary)] group-hover:scale-110 transition-transform`}>
                                    {getIcon(stock.name)}
                                </div>

                                <div className="flex flex-col">
                                    <div className="flex items-center gap-2">
                                        <span className="font-pixel text-lg text-[#1E293B] tracking-wide font-bold">{stock.name}</span>
                                        {stock.isNew && (
                                            <span className="animate-pulse bg-red-500 text-white text-[10px] px-1 py-0.5 rounded font-bold font-pixel leading-none">NEW</span>
                                        )}
                                    </div>
                                    <span className="font-pixel text-xs text-[#64748B]">ID: {stock.id}</span>
                                </div>

                                <div className={`text-right font-mono text-base text-[var(--color-primary)] font-bold ${stock.change >= 0 ? "text-[var(--color-primary)]" : "text-[var(--color-text-muted)]"}`}>
                                    ₩{stock.price.toLocaleString()}
                                </div>

                                {isMarketOpen ? (
                                    <>
                                        <div className={`text-right font-pixel text-sm ${stock.change >= 0 ? "text-[#059669]" : "text-[#E11D48]"}`}>
                                            {stock.change >= 0 ? "▲" : "▼"} {stock.changeAmount ? Math.abs(stock.changeAmount).toLocaleString() : "0"}
                                        </div>

                                        <div className={`text-right font-pixel text-sm ${stock.change >= 0 ? "text-[#059669]" : "text-[#E11D48]"}`}>
                                            {stock.change >= 0 ? "+" : ""}{stock.change ? stock.change.toFixed(2) : "0.00"}%
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="col-span-2 flex items-center justify-end">
                                            <span className="font-pixel text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded border border-slate-200 uppercase tracking-wide">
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
                                        <h3 className="font-pixel text-xl text-[#1E293B]">{stock.name}</h3>
                                        {stock.isNew && (
                                            <span className="animate-pulse bg-red-500 text-white text-[10px] px-1 py-0.5 rounded font-bold font-pixel leading-none">NEW</span>
                                        )}
                                    </div>

                                    <div className={`font-mono text-base font-bold mb-1.5 ${stock.change >= 0 ? "text-[var(--color-primary)]" : "text-[var(--color-text-muted)]"}`}>
                                        ₩{stock.price.toLocaleString()}
                                    </div>

                                    {isMarketOpen ? (
                                        <div className={`w-full text-center font-pixel border py-1 rounded-none ${stock.change >= 0 ? "bg-[#D1FAE5] border-[#059669] text-[#059669]" : "bg-[#FFE4E6] border-[#E11D48] text-[#E11D48]"}`}>
                                            {stock.change >= 0 ? "+" : ""}{stock.change}%
                                        </div>
                                    ) : (
                                        <div className="w-full text-center font-pixel border py-1 rounded-none bg-slate-100 border-slate-300 text-slate-500 text-sm">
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
        </div >

    );
}
