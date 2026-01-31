import { useState, useEffect } from "react";
import type { User } from "../types";
import type { Stock } from "../api/assetApi";
import { fetchStockDetail } from "../api/assetApi";
import { ArrowLeft, Plus, Minus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useMarket } from "../context/MarketContext";
import {
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Area,
    AreaChart
} from "recharts";
import { Tooltip as CustomTooltip, TooltipTrigger, TooltipContent } from './ui/tooltip';

interface StockDetailCenterProps {
    stock: Stock;
    user: User;
    onTrade: (stockId: string, stockName: string, quantity: number, isBuy: boolean, price: number) => void;
}

export function StockDetailCenter({ stock, user, onTrade }: StockDetailCenterProps) {
    const navigate = useNavigate();
    const { isMarketOpen, gameDate } = useMarket();
    const [quantity, setQuantity] = useState<number>(1);
    const [tradeMode, setTradeMode] = useState<"buy" | "sell">("buy");

    // Chart data from backend
    const [chartData, setChartData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPrice, setCurrentPrice] = useState(stock.price);
    const [currentChange, setCurrentChange] = useState({ value: 0, percentage: 0 });

    // Intro Animation State
    const [isIntroDone, setIsIntroDone] = useState(false);

    // Trigger Animation on Mount
    useEffect(() => {
        const timer = setTimeout(() => {
            setIsIntroDone(true);
        }, 100);
        return () => clearTimeout(timer);
    }, []);

    // Fetch real chart data from backend
    // Reset state when stock changes
    useEffect(() => {
        setChartData([]);
        setLoading(true);
    }, [stock.id]);

    // Fetch real chart data from backend
    useEffect(() => {
        const loadChartData = async () => {
            if (!stock.id) return;

            // Note: We don't set setLoading(true) here.
            // If it's a new stock, the previous effect set it to true.
            // If it's a date update, we want to keep showing the old chart (silent update).

            try {
                const detail = await fetchStockDetail(
                    parseInt(stock.id),
                    '1d',
                    100
                );

                if (detail && detail.chartData) {
                    // Backend 데이터를 차트 형식으로 변환
                    const formattedData = detail.chartData.map((item: any) => ({
                        month: item.date || item.marketDate || '',
                        price: item.close || item.price || 0,
                        volume: item.volume || 0
                    })).reverse(); // Reverse to show oldest -> newest (Left -> Right)

                    setChartData(formattedData);
                } else {
                    // 백엔드 데이터가 없으면 빈 배열
                    setChartData([]);
                }
            } catch (error) {
                console.error('Failed to load chart data:', error);
                setChartData([]);
            } finally {
                setLoading(false);
            }
        };

        loadChartData();
    }, [stock.id, gameDate]);

    // Real-time price updates from WebSocket (MarketContext)
    useEffect(() => {
        // stock.price는 MarketContext의 WebSocket으로 업데이트됨
        setCurrentPrice(stock.price);

        // 변동률 계산 (전일 종가 대비)
        let basePrice = stock.price;
        if (chartData.length >= 2) {
            // chartData가 오름차순(과거->미래)이므로, 마지막 요소가 오늘, 뒤에서 두 번째가 어제
            basePrice = chartData[chartData.length - 2].price;
        } else if (chartData.length === 1) {
            // 데이터가 하나뿐이면 변동 없음으로 처리 (오늘 상장 등)
            basePrice = chartData[0].price;
        }

        const changeValue = stock.price - basePrice;
        const changePercentage = basePrice !== 0 ? ((changeValue) / basePrice) * 100 : 0;
        setCurrentChange({ value: changeValue, percentage: changePercentage });
    }, [stock.price, chartData]);

    const currentHolding = user.portfolio?.find(p => p.stockId === stock.id)?.quantity || 0;

    const handleExecute = () => {
        if (quantity <= 0) return;

        if (tradeMode === "buy") {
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
            onTrade(stock.id, stock.name, quantity, true, currentPrice);
            toast.success(`매수 성공! ${stock.name} ${quantity}주`, {
                description: `Total: ₩${(currentPrice * quantity).toLocaleString()}`,
                style: {
                    background: '#D1FAE5',
                    border: '2px solid #10B981',
                    color: '#065F46',
                    fontFamily: 'VT323, monospace'
                }
            });
        } else {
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
            onTrade(stock.id, stock.name, quantity, false, currentPrice);
            toast.success(`매도 성공! ${stock.name} ${quantity}주`, {
                description: `Total: ₩${(currentPrice * quantity).toLocaleString()}`,
                style: {
                    background: '#DBEAFE',
                    border: '2px solid #3B82F6',
                    color: '#1E3A8A',
                    fontFamily: 'VT323, monospace'
                }
            });
        }
    };

    // Chart Color Logic
    const chartColor = currentChange.percentage > 0 ? "#ef4444" : currentChange.percentage < 0 ? "#3b82f6" : "#000000";

    // Status Colors (Light Mode Optimized)
    const colors = {
        live: "text-[#0D9488] bg-[#E0F2F1] border-[#2DD4BF]", // Soft Teal
        up: "text-[#16A34A]", // Natural Green
        down: "text-[#DC2626]", // Balanced Red
        neutral: "text-[#64748B]", // Muted Gray-Blue
        chartStroke: chartColor,
        chartFillStart: chartColor,
    };

    // Helper for Korean Currency Formatting
    const formatKRW = (amount: number) => {
        if (amount >= 10000) {
            return `${Math.floor(amount / 10000).toLocaleString()}만`;
        }
        return `₩${Math.floor(amount).toLocaleString()}`;
    };

    // Generate unique monthly ticks (Stepping back 1 month from the LAST date)
    const monthlyTicks = (() => {
        if (chartData.length === 0) return [];
        const ticks: string[] = [];
        const lastItem = chartData[chartData.length - 1];
        const lastDate = new Date(lastItem.month);

        let targetDate = new Date(lastDate);
        // Add current (latest) date
        ticks.push(lastItem.month);

        // Loop backwards to find previous months
        while (true) {
            // Subtract 1 month
            targetDate.setMonth(targetDate.getMonth() - 1);

            // Stop if target is before the first data point (with some buffer)
            const firstDate = new Date(chartData[0].month);
            if (targetDate < firstDate) break;

            // Find closest data point to targetDate
            let closestItem = chartData[0];
            let minDiff = Number.MAX_VALUE;

            for (const item of chartData) {
                const d = new Date(item.month);
                const diff = Math.abs(d.getTime() - targetDate.getTime());
                if (diff < minDiff) {
                    minDiff = diff;
                    closestItem = item;
                }
            }

            // Avoid duplicates
            if (!ticks.includes(closestItem.month)) {
                ticks.push(closestItem.month);
            } else {
                // If we hit a duplicate (e.g. data gap), break to avoid infinite loop or stacking
                break;
            }
        }

        return ticks.sort(); // Return sorted for XAxis
    })();

    return (
        <div className="flex flex-col h-full overflow-hidden bg-white rounded-xl border border-slate-200 relative">

            {/* 1. Top Thin Title Bar */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100 shrink-0 bg-[#f5f5f5]">
                <CustomTooltip>
                    <TooltipTrigger asChild>
                        <button
                            onClick={() => navigate(-1)}
                            className="flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-slate-200 shadow-sm text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-all active:scale-95"
                        >
                            <ArrowLeft size={18} strokeWidth={2.5} />
                        </button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="bg-gray-900/95 backdrop-blur-md border-white/10">
                        <div className="flex items-center gap-2">
                            <span className="text-lg">🏠</span>
                            <span className="text-white font-medium">메인 화면으로 돌아가기</span>
                        </div>
                    </TooltipContent>
                </CustomTooltip>
            </div>

            {/* 2. Compact Header Section */}
            <div className="px-6 py-2 flex items-end justify-between shrink-0 relative z-10">
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-3">
                        <div className="text-3xl filter drop-shadow-sm">{stock.logo}</div>
                        <div className="flex flex-col">
                            <div className="flex items-baseline gap-2">
                                <h1 className="text-2xl font-bold text-slate-800 tracking-wide">{stock.name}</h1>

                                {isMarketOpen ? (
                                    <span className={`text-sm ${currentChange.percentage > 0 ? "text-red-500" : currentChange.percentage < 0 ? "text-blue-500" : "text-gray-500"} font-bold`}>
                                        {currentChange.percentage > 0 ? "+" : ""}{currentChange.percentage.toFixed(2)}%
                                    </span>
                                ) : (
                                    <span className={`text-xs ${colors.neutral} font-bold px-1.5 py-0.5 rounded`}>
                                        휴장
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col items-end">
                    <span className={`text-[12px] font-bold ${colors.neutral} uppercase tracking-widest mb-1`}>현재가</span>
                    <div className="text-4xl font-bold text-slate-800 tracking-wider tabular-nums">
                        ₩{Math.floor(currentPrice).toLocaleString()}
                    </div>
                </div>
            </div>

            {/* 3. Main Chart Area */}
            <div className="flex-1 min-h-0 relative w-full group bg-slate-50/30 p-4">
                {/* Chart Header Overlay */}
                {loading ? (
                    <div className="w-full h-full flex items-center justify-center">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-800 mx-auto mb-2"></div>
                            <p className="text-sm text-slate-600">로딩 중...</p>
                        </div>
                    </div>
                ) : chartData.length === 0 ? (
                    <div className="w-full h-full flex items-center justify-center">
                        <p className="text-sm text-slate-600">차트 데이터가 없습니다.</p>
                    </div>
                ) : (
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
                                        <stop offset="5%" stopColor={colors.chartFillStart} stopOpacity={currentChange.percentage === 0 ? 0 : 0.1} />
                                        <stop offset="95%" stopColor={colors.chartFillStart} stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" vertical={false} opacity={0.4} />
                                <XAxis
                                    dataKey="month"
                                    ticks={monthlyTicks}
                                    interval={0}
                                    stroke="#94A3B8"
                                    tick={{ fill: '#64748B', fontFamily: 'VT323', fontSize: 12 }}
                                    tickFormatter={(value) => {
                                        if (!chartData.length) return "";
                                        const last = new Date(chartData[chartData.length - 1].month);
                                        const cur = new Date(value);
                                        const diff = (last.getFullYear() - cur.getFullYear()) * 12 + (last.getMonth() - cur.getMonth());
                                        if (diff <= 0) return "현재";
                                        return `${diff}달 전`;
                                    }}
                                    tickLine={false}
                                    axisLine={false}
                                    dy={10}
                                    height={40}
                                    padding={{ left: 20, right: 0 }}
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
                                    cursor={{ stroke: colors.chartStroke, strokeWidth: 1, strokeDasharray: '4 4' }}
                                    labelFormatter={(label) => {
                                        if (!chartData.length) return "";
                                        const last = new Date(chartData[chartData.length - 1].month);
                                        const curr = new Date(label);
                                        // Calculate difference in days
                                        const diffTime = last.getTime() - curr.getTime();
                                        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

                                        if (diffDays <= 0) return "Now";
                                        return `D-${diffDays}`;
                                    }}
                                    contentStyle={{
                                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                        borderColor: colors.chartStroke,
                                        borderRadius: '8px',
                                        fontFamily: 'VT323',
                                        fontSize: '14px',
                                        color: '#1E293B',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                                    }}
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
                                    activeDot={{ r: 6, strokeWidth: 0 }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>

            {/* 4. Unified Trade Panel */}
            <div className="shrink-0 p-3 bg-white z-20">
                <div className="relative rounded-xl bg-white border border-slate-200 shadow-sm flex h-28 overflow-hidden">
                    {/* Left: Stacked Mode Switches */}
                    <div className="w-24 flex flex-col p-1.5 gap-1.5 bg-slate-50 border-r border-slate-200">
                        <button
                            onClick={() => setTradeMode("buy")}
                            className={`flex-1 flex items-center justify-center font-pixel text-lg tracking-wider transition-all rounded-lg
                                ${tradeMode === "buy"
                                    ? "bg-red-500 text-white shadow-sm font-bold scale-100"
                                    : "text-slate-400 hover:bg-white hover:text-slate-600 hover:shadow-sm font-normal scale-95"
                                }
                            `}
                        >
                            매수
                        </button>
                        <button
                            onClick={() => setTradeMode("sell")}
                            className={`flex-1 flex items-center justify-center font-pixel text-lg tracking-wider transition-all rounded-lg
                                ${tradeMode === "sell"
                                    ? "bg-blue-500 text-white shadow-sm font-bold scale-100"
                                    : "text-slate-400 hover:bg-white hover:text-slate-600 hover:shadow-sm font-normal scale-95"
                                }
                            `}
                        >
                            매도
                        </button>
                    </div>

                    {/* Right: Trading Content */}
                    <div className="flex-1 flex items-center p-4 gap-2">

                        {/* 1. Quantity Block */}
                        <div className="flex-[2] flex flex-col justify-center px-2 relative group h-full">
                            <label className="text-[12px] text-slate-400 font-bold uppercase tracking-wider mb-1">수량</label>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                                    className="w-6 h-6 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-colors"
                                >
                                    <Minus size={14} strokeWidth={3} />
                                </button>
                                <input
                                    type="number"
                                    min="1"

                                    value={quantity}
                                    onChange={(e) => {
                                        let val = Number(e.target.value);
                                        const max = tradeMode === "buy"
                                            ? Math.floor(user.balance / currentPrice)
                                            : currentHolding;
                                        if (val > max) val = max;
                                        setQuantity(val);
                                    }}
                                    className="w-20 bg-transparent text-xl font-bold text-slate-800 text-center focus:outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                />
                                <button
                                    onClick={() => {
                                        const max = tradeMode === "buy"
                                            ? Math.floor(user.balance / currentPrice)
                                            : currentHolding;
                                        if (quantity < max) setQuantity(prev => prev + 1);
                                    }}
                                    className="w-6 h-6 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-colors"
                                >
                                    <Plus size={14} strokeWidth={3} />
                                </button>
                                <button
                                    onClick={() => {
                                        const max = tradeMode === "buy"
                                            ? Math.floor(user.balance / currentPrice)
                                            : currentHolding;
                                        setQuantity(Math.max(1, max));
                                    }}
                                    className="text-[10px] font-bold bg-slate-200 px-1.5 py-0.5 rounded text-slate-800 hover:bg-slate-300 transition-colors ml-1"
                                >
                                    MAX
                                </button>
                            </div>
                        </div>

                        {/* 2. Estimate Block */}
                        <div className="flex-[2] flex flex-col justify-center px-2 h-full">
                            <label className="text-[12px] text-slate-400 font-bold uppercase tracking-wider mb-1">평가액</label>
                            <div className="text-xl font-bold text-slate-800 tracking-tighter">
                                {new Intl.NumberFormat('ko-KR').format(currentPrice * quantity)} 원
                            </div>
                        </div>

                        {/* 3. Info Block */}
                        <div className="flex-[2] flex flex-col justify-center px-2 h-full">
                            {tradeMode === 'sell' ? (
                                <div className="flex flex-col">
                                    <span className="text-[12px] text-slate-400 font-bold uppercase tracking-wider mb-1">잔고</span>
                                    <span className="text-xl font-bold text-slate-800 tracking-tighter tabular-nums">
                                        {currentHolding} 주
                                    </span>
                                </div>
                            ) : (
                                <div className="flex flex-col">
                                    <span className="text-[12px] text-slate-400 font-bold uppercase tracking-wider mb-1">잔액</span>
                                    <span className="text-xl font-bold text-slate-800 tracking-tighter tabular-nums">
                                        {formatKRW(user.balance)}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* 4. Execute Button */}
                        <div className="w-24 h-full flex items-center pl-2">
                            <button
                                onClick={handleExecute}
                                className={`w-full h-12 rounded-lg text-lg font-bold text-white shadow-sm transition-all active:scale-95 flex items-center justify-center tracking-wider
                                    ${tradeMode === 'buy'
                                        ? 'bg-red-500 hover:bg-red-600'
                                        : 'bg-blue-500 hover:bg-blue-600'
                                    }
                                `}
                            >
                                주문
                            </button>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
