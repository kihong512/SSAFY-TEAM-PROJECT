import { useState, useEffect } from "react";
import type { Stock, User } from "../data/mockData";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Area,
    AreaChart
} from "recharts";

interface StockDetailCenterProps {
    stock: Stock;
    user: User;
    onTrade: (stockId: string, quantity: number, isBuy: boolean, price: number) => void;
}

// Generate monthly chart data
const generateMonthlyData = (basePrice: number) => {
    const months = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
    const currentMonth = new Date().getMonth();

    return Array.from({ length: 12 }, (_, i) => {
        const monthIndex = (currentMonth - 11 + i + 12) % 12;
        const variation = (Math.random() - 0.5) * basePrice * 0.2;
        const price = Math.floor(basePrice + variation);

        return {
            month: months[monthIndex],
            price: price,
            volume: Math.floor(Math.random() * 50) + 10
        };
    });
};

export function StockDetailCenter({ stock, user, onTrade }: StockDetailCenterProps) {
    const navigate = useNavigate();
    const [quantity, setQuantity] = useState<number>(1);
    // Generate initial history data
    const [chartData, setChartData] = useState(() => {
        const data = generateMonthlyData(stock.price);
        // Normalize initial data to have generic labels or timestamps if we want mixing? 
        // Keeping it simple for now, relying on the 'months' mock.
        return data; // Start with 12 months
    });
    const [currentPrice, setCurrentPrice] = useState(stock.price);
    const [currentChange, setCurrentChange] = useState({ value: 0, percentage: 0 });
    const isPositive = currentChange.value >= 0;

    // Intro Animation State
    const [isIntroDone, setIsIntroDone] = useState(false);

    // Trigger Animation on Mount
    useEffect(() => {
        const timer = setTimeout(() => {
            setIsIntroDone(true);
        }, 100); // Small delay to ensure "from" state renders first
        return () => clearTimeout(timer);
    }, []);

    // Simulate live price updates (Only after intro)
    useEffect(() => {
        if (!isIntroDone) return; // Wait for animation to finish before starting live updates

        const interval = setInterval(() => {
            const volatility = stock.price * 0.005; // Slightly increased volatility for "live" feel
            const change = Math.random() * volatility - (volatility / 2);
            const newPrice = Math.max(1, currentPrice + change); // Prevent negative price

            setCurrentPrice(newPrice);

            const changeValue = newPrice - stock.price;
            const changePercentage = ((newPrice - stock.price) / stock.price) * 100;
            setCurrentChange({ value: changeValue, percentage: changePercentage });

            // Update Chart Data (Live Append)
            setChartData(prev => {
                const now = new Date();
                const timeLabel = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });

                const newPoint = {
                    month: timeLabel, // Switching to time labels for live data
                    price: newPrice,
                    volume: Math.floor(Math.random() * 100)
                };

                // Keep last 15 points for a "zoomed in" live feel
                const newData = [...prev, newPoint];
                if (newData.length > 15) {
                    return newData.slice(newData.length - 15);
                }
                return newData;
            });

        }, 2000);

        return () => clearInterval(interval);
    }, [stock.price, currentPrice, isIntroDone]); // Depend on currentPrice to chain updates smoothly

    const handleBuy = () => {
        if (quantity <= 0) return;
        if (user.balance < currentPrice * quantity) {
            toast.error("잔액이 부족합니다!", {
                description: "Insufficient Balance",
                style: {
                    background: '#FEE2E2',
                    border: '2px solid #EF4444',
                    color: '#991B1B',
                    fontFamily: 'VT323, monospace'
                }
            });
            return;
        }
        onTrade(stock.id, quantity, true, currentPrice);
        toast.success(`매수 성공! ${stock.name} ${quantity}주`, {
            description: `Total: ₩${(currentPrice * quantity).toLocaleString()}`,
            style: {
                background: '#D1FAE5',
                border: '2px solid #10B981',
                color: '#065F46',
                fontFamily: 'VT323, monospace'
            }
        });
    };

    const handleSell = () => {
        if (quantity <= 0) return;
        const item = user.portfolio?.find(p => p.stockId === stock.id);
        if (!item || item.quantity < quantity) {
            toast.error("보유 주식이 부족합니다!", {
                description: "Insufficient Shares",
                style: {
                    background: '#FEE2E2',
                    border: '2px solid #EF4444',
                    color: '#991B1B',
                    fontFamily: 'VT323, monospace'
                }
            });
            return;
        }
        onTrade(stock.id, quantity, false, currentPrice);
        toast.success(`매도 성공! ${stock.name} ${quantity}주`, {
            description: `Total: ₩${(currentPrice * quantity).toLocaleString()}`,
            style: {
                background: '#DBEAFE',
                border: '2px solid #3B82F6',
                color: '#1E3A8A',
                fontFamily: 'VT323, monospace'
            }
        });
    };

    const currentHolding = user.portfolio?.find(p => p.stockId === stock.id)?.quantity || 0;

    // Status Colors (Light Mode Optimized)
    const colors = {
        live: "text-[#0D9488] bg-[#E0F2F1] border-[#2DD4BF]", // Soft Teal
        up: "text-[#16A34A]", // Natural Green
        down: "text-[#DC2626]", // Balanced Red
        neutral: "text-[#64748B]", // Muted Gray-Blue
        chartStroke: isPositive ? "#16A34A" : "#DC2626",
        chartFillStart: isPositive ? "#16A34A" : "#DC2626",
    };

    return (
        <div className="flex flex-col h-full overflow-hidden bg-white rounded-3xl shadow-xl border border-slate-200 relative">

            {/* 1. Top Thin Title Bar */}
            <div className="flex items-center justify-between px-4 py-2 bg-slate-50 border-b border-slate-100 shrink-0">
                <span className={`font-pixel text-xs ${colors.neutral} tracking-widest`}>MARKET_TERMINAL // S1</span>
                <button
                    onClick={() => navigate(-1)}
                    className={`flex items-center gap-1 ${colors.neutral} hover:text-slate-900 transition-colors font-pixel text-xs uppercase`}
                >
                    <ArrowLeft size={12} /> BACK
                </button>
            </div>

            {/* 2. Compact Header Section */}
            <div className="px-6 py-4 flex items-end justify-between shrink-0 bg-white relative z-10">
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-3">
                        <div className="text-3xl filter drop-shadow-sm">{stock.logo}</div>
                        <div className="flex flex-col">
                            <div className="flex items-baseline gap-2">
                                <h1 className="text-2xl font-bold text-slate-800 font-pixel tracking-wide">{stock.name}</h1>
                                <span className={`font-pixel text-sm ${isPositive ? colors.up : colors.down} font-bold`}>
                                    {isPositive ? "+" : ""}{currentChange.percentage.toFixed(2)}%
                                </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] font-pixel text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-sm font-bold border border-slate-200">KOSPI</span>

                                {/* LIVE Indicator: Soft Teal */}
                                <div className={`flex items-center gap-1 px-1.5 py-0.5 border rounded-full ${colors.live}`}>
                                    <div className="w-1.5 h-1.5 bg-[#0D9488] rounded-full animate-pulse"></div>
                                    <span className="text-[10px] font-pixel uppercase font-bold tracking-wide">Live</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col items-end">
                    <span className={`text-[10px] font-pixel ${colors.neutral} uppercase tracking-widest mb-1`}>Current Price</span>
                    <div className="text-4xl font-pixel font-bold text-slate-800 tracking-wider tabular-nums">
                        ₩{Math.floor(currentPrice).toLocaleString()}
                    </div>
                </div>
            </div>

            {/* 3. Main Chart Area */}
            <div className="flex-1 min-h-0 relative w-full group bg-slate-50/30 p-4">
                {/* Chart Header Overlay */}
                <div className="absolute top-3 left-4 z-10 bg-white/80 px-2 py-1 rounded backdrop-blur-sm border border-slate-100 shadow-sm">
                    <h3 className={`font-pixel text-xs ${colors.neutral} uppercase tracking-widest flex items-center gap-2`}>
                        Price Movement <span className={`w-1 h-3 inline-block`} style={{ backgroundColor: colors.chartStroke, opacity: 0.5 }}></span>
                    </h3>
                </div>

                <div
                    className="w-full h-full transition-[clip-path] duration-[900ms] ease-out"
                    style={{
                        clipPath: isIntroDone ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)'
                    }}
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 30, right: 30, left: 10, bottom: 10 }}>
                            <defs>
                                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={colors.chartFillStart} stopOpacity={0.1} />
                                    <stop offset="95%" stopColor={colors.chartFillStart} stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" vertical={false} opacity={0.4} />
                            <XAxis
                                dataKey="month"
                                stroke="#94A3B8"
                                tick={{ fill: '#64748B', fontFamily: 'VT323', fontSize: 12 }}
                                tickLine={false}
                                axisLine={false}
                                dy={10}
                                height={40}
                                padding={{ left: 20, right: 30 }}
                            />
                            <YAxis
                                stroke="#94A3B8"
                                tick={{ fill: '#64748B', fontFamily: 'VT323', fontSize: 12 }}
                                tickFormatter={(value) => `₩${(value / 1000).toFixed(0)}K`}
                                tickLine={false}
                                axisLine={false}
                                domain={[
                                    (dataMin: number) => Math.floor(dataMin * 0.99),
                                    (dataMax: number) => Math.ceil(dataMax * 1.01)
                                ]}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                    borderColor: colors.chartStroke,
                                    borderRadius: '8px',
                                    fontFamily: 'VT323',
                                    fontSize: '14px',
                                    color: '#1E293B',
                                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                                }}
                                cursor={{ stroke: colors.chartStroke, strokeWidth: 1, strokeDasharray: '4 4' }}
                                itemStyle={{ color: colors.chartStroke }}
                                formatter={(value: any) => ['₩' + (Number(value) || 0).toLocaleString(), 'Price']}
                            />
                            <Area
                                type="monotone"
                                dataKey="price"
                                stroke={colors.chartStroke}
                                strokeWidth={2}
                                isAnimationActive={false} /* Disable intro animation for smooth live updates */
                                fillOpacity={1}
                                fill="url(#colorPrice)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 4. Quick Trade Bar (Game Boy Style) */}
            <div className="shrink-0 p-3 bg-white z-20">
                <div className="relative bg-[#E5E7EB] rounded-2xl border-4 border-[#52525B] p-4 shadow-[inset_0_2px_8px_rgba(0,0,0,0.1)] overflow-hidden">

                    {/* Texture/Dithering Overlay */}
                    <div className="absolute inset-0 pointer-events-none opacity-10"
                        style={{
                            backgroundImage: 'radial-gradient(#52525B 1px, transparent 1px)',
                            backgroundSize: '4px 4px'
                        }}
                    ></div>

                    {/* Content Container */}
                    <div className="relative flex items-center justify-between gap-4">

                        {/* Speaker Grill Decoration */}
                        <div className="absolute -bottom-1 -right-1 flex gap-1">
                            <div className="w-1 h-8 bg-[#D4D4D8] rounded-full transform -rotate-12 shadow-[inset_1px_1px_2px_rgba(0,0,0,0.1)]"></div>
                            <div className="w-1 h-8 bg-[#D4D4D8] rounded-full transform -rotate-12 shadow-[inset_1px_1px_2px_rgba(0,0,0,0.1)]"></div>
                            <div className="w-1 h-8 bg-[#D4D4D8] rounded-full transform -rotate-12 shadow-[inset_1px_1px_2px_rgba(0,0,0,0.1)]"></div>
                        </div>

                        {/* Left Info Block: Inputs + Stats */}
                        <div className="flex-1 flex items-center gap-4">
                            {/* Quantity Input (LCD) */}
                            <div className="flex-1 bg-[#9CA3AF] p-[2px] rounded-lg shadow-[1px_1px_0_rgba(255,255,255,0.5),inset_2px_2px_4px_rgba(0,0,0,0.2)]">
                                <div className="bg-[#C4D6C4] h-full rounded-md border-2 border-[#8B9B8B] p-2 flex flex-col relative shadow-[inset_0_0_10px_rgba(0,0,0,0.1)] group">
                                    <label className="text-[10px] text-[#4A554A] font-pixel uppercase absolute top-1 left-2 opacity-70">Quantity</label>
                                    <div className="flex items-center">
                                        <input
                                            type="number"
                                            min="1"
                                            value={quantity}
                                            onChange={(e) => setQuantity(Number(e.target.value))}
                                            className="w-full bg-transparent text-[#2D332D] font-pixel text-xl p-0 pl-1 pt-3 focus:outline-none tabular-nums"
                                        />
                                        <button
                                            onClick={() => setQuantity(currentHolding > 0 ? currentHolding : 1)}
                                            className="bg-[#2D332D] active:bg-[#000] text-[10px] text-[#C4D6C4] px-2 py-1 rounded-sm font-pixel uppercase shadow-sm"
                                        >
                                            MAX
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Estimate Display (LCD) */}
                            <div className="flex-1 bg-[#9CA3AF] p-[2px] rounded-lg shadow-[1px_1px_0_rgba(255,255,255,0.5),inset_2px_2px_4px_rgba(0,0,0,0.2)]">
                                <div className="bg-[#C4D6C4] h-full rounded-md border-2 border-[#8B9B8B] p-2 flex flex-col relative shadow-[inset_0_0_10px_rgba(0,0,0,0.1)]">
                                    <label className="text-[10px] text-[#4A554A] font-pixel uppercase absolute top-1 left-2 opacity-70">Estimate</label>
                                    <div className="w-full bg-transparent text-[#2D332D] font-pixel text-xl p-0 pl-1 pt-3 tabular-nums font-bold">
                                        ₩{Math.floor(currentPrice * quantity).toLocaleString()}
                                    </div>
                                </div>
                            </div>

                            {/* Prominent Info HUD (Stats) */}
                            <div className="flex flex-col justify-center gap-1 min-w-[100px] px-2 border-l-2 border-[#D4D4D8]/50 pl-4">
                                <div className="flex flex-col">
                                    <span className="text-xs font-pixel uppercase text-[#71717A] tracking-wider leading-none mb-0.5">HOLDING</span>
                                    <span className="text-base font-pixel font-bold text-[#27272A] tabular-nums leading-none">{currentHolding}</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-xs font-pixel uppercase text-[#71717A] tracking-wider leading-none mb-0.5">BALANCE</span>
                                    <span className="text-base font-pixel font-bold text-[#27272A] tabular-nums leading-none">₩{user.balance.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>

                        {/* Gaming Buttons (Isolated on Right) */}
                        <div className="flex gap-3 pl-4 border-l-2 border-[#D4D4D8]/30 shrink-0">
                            <button
                                onClick={handleBuy}
                                className="group relative flex flex-col items-center justify-center"
                            >
                                <div className="w-20 h-10 bg-[#60A5FA] rounded-full border-b-4 border-[#2563EB] active:border-b-0 active:translate-y-1 transition-all shadow-md flex items-center justify-center z-10">
                                    <span className="font-pixel text-white text-lg tracking-wider drop-shadow-md">BUY</span>
                                </div>
                                <div className="text-[9px] font-pixel text-[#52525B] mt-1 font-bold tracking-widest uppercase">A Button</div>
                            </button>
                            <button
                                onClick={handleSell}
                                className="group relative flex flex-col items-center justify-center"
                            >
                                <div className="w-20 h-10 bg-[#F87171] rounded-full border-b-4 border-[#DC2626] active:border-b-0 active:translate-y-1 transition-all shadow-md flex items-center justify-center z-10">
                                    <span className="font-pixel text-white text-lg tracking-wider drop-shadow-md">SELL</span>
                                </div>
                                <div className="text-[9px] font-pixel text-[#52525B] mt-1 font-bold tracking-widest uppercase">B Button</div>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}