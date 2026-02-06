import { useState, useEffect, useRef, useMemo } from "react";
import type { User } from "../types";
import type { Stock } from "../api/assetApi";
import { fetchStockDetail } from "../api/assetApi";
import { ArrowLeft, Plus, Minus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useMarket } from "../context/MarketContext";
import { CanvasStockChart } from "./CanvasStockChart";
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
    const [isMaxSelected, setIsMaxSelected] = useState(false);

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
                    3000
                );

                if (detail && detail.chartData) {
                    // Backend 데이터를 차트 형식으로 변환
                    // Lightweight Charts: { time: string | number, value: number }
                    const formattedData = detail.chartData.map((item: any) => ({
                        time: item.date || item.marketDate || '', // Ensure YYYY-MM-DD
                        value: item.close || item.price || 0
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
            basePrice = chartData[chartData.length - 2].value;
        } else if (chartData.length === 1) {
            // 데이터가 하나뿐이면 변동 없음으로 처리 (오늘 상장 등)
            basePrice = chartData[0].value;
        }

        const changeValue = stock.price - basePrice;
        const changePercentage = basePrice !== 0 ? ((changeValue) / basePrice) * 100 : 0;
        setCurrentChange({ value: changeValue, percentage: changePercentage });
    }, [stock.price, chartData]);



    const portfolioItem = user.portfolio?.find(p => p.stockId === stock.id);
    const currentHolding = portfolioItem?.quantity || 0;
    const averagePrice = portfolioItem?.averagePrice || 0;

    // Real-time update for MAX button
    useEffect(() => {
        if (!isMaxSelected) return;

        if (tradeMode === 'buy') {
            const max = Math.floor(user.balance / currentPrice);
            setQuantity(max > 0 ? max : 1);
        } else {
            setQuantity(currentHolding);
        }
    }, [isMaxSelected, currentPrice, user.balance, currentHolding, tradeMode]);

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
        }
    };

    // Chart Color Logic
    const prevChartColorRef = useRef<string>("#ef4444"); // Default to Red to prevent black flash
    const chartColor = useMemo(() => {
        if (currentChange.percentage > 0) {
            const color = "#ef4444";
            prevChartColorRef.current = color;
            return color;
        } else if (currentChange.percentage < 0) {
            const color = "#3b82f6";
            prevChartColorRef.current = color;
            return color;
        } else {
            // Maintain previous color
            return prevChartColorRef.current;
        }
    }, [currentChange.percentage]);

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

    return (
        <div className="flex flex-col h-full overflow-hidden bg-white rounded-xl border border-slate-200 relative">

            {/* 1. Top Thin Title Bar */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100 shrink-0 bg-[#f5f5f5]">
                <CustomTooltip>
                    <TooltipTrigger asChild>
                        <button
                            onClick={() => navigate(-1)}
                            className="flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-slate-200 shadow-sm text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-all active:scale-95 cursor-pointer"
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
            <div className="px-[clamp(12px,3.5vw,24px)] py-3 flex items-start justify-between shrink-0 relative z-10 gap-x-3">
                {/* Left: Logo & Name/Change */}
                <div className="flex items-start gap-2 min-w-0 flex-1">
                    <div className="text-2xl md:text-3xl filter drop-shadow-sm shrink-0 mt-0.5">{stock.logo}</div>
                    <div className="flex flex-col min-w-0">
                        <h1 className="text-[clamp(16px,2.2vw,22px)] font-bold text-slate-800 tracking-tight leading-tight truncate">
                            {stock.name}
                        </h1>

                        <div className="flex items-center gap-1.5 mt-0.5 min-h-[1.25rem]">
                            {/* Market Status or Change */}
                            {(isMarketOpen && currentPrice > 0) ? (
                                <span className={`text-[clamp(11px,1.2vw,14px)] font-bold ${currentChange.percentage > 0 ? "text-red-500" : currentChange.percentage < 0 ? "text-blue-500" : "text-gray-500"}`}>
                                    {currentChange.percentage > 0 ? "▲" : currentChange.percentage < 0 ? "▼" : ""}
                                    {Math.abs(currentChange.value).toLocaleString()} ({currentChange.percentage > 0 ? "+" : ""}{currentChange.percentage.toFixed(2)}%)
                                </span>
                            ) : (
                                <span className={`text-[clamp(10px,1vw,12px)] ${colors.neutral} font-bold px-1.5 py-0.5 rounded bg-slate-100`}>
                                    휴장
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right: Current Price */}
                <div className="flex flex-col items-end shrink-0 pt-0.5">
                    <span className={`text-[clamp(9px,1vw,12px)] font-bold ${colors.neutral} uppercase tracking-widest mb-0.5`}>현재가</span>
                    <div className="text-[clamp(24px,3.5vw,36px)] font-bold text-slate-800 tracking-tighter tabular-nums leading-none">
                        {currentPrice > 0 ? Math.floor(currentPrice).toLocaleString() : "휴장"}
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
                        className="w-full h-full transition-[opacity] duration-[900ms] ease-out"
                        style={{
                            opacity: isIntroDone ? 1 : 0
                        }}
                    >
                        <CanvasStockChart
                            data={chartData}
                            currentPrice={currentPrice}
                            color={chartColor}
                            tooltipLabel="현재가"
                            averagePrice={averagePrice} // [NEW] Pass Average Price
                            valueFormatter={(val) => val === 0 ? "휴장" : `₩${Math.floor(val).toLocaleString()}`}
                        />
                    </div>
                )}
            </div>

            {/* 4. Unified Trade Panel - Fluid Scaling (All Elements Persistent) */}
            <div className="shrink-0 p-[clamp(6px,1.2vw,12px)] bg-white z-20">
                <div className="relative rounded-xl bg-white border border-slate-200 shadow-sm flex h-[clamp(80px,12vw,112px)] overflow-hidden">
                    {/* Left: Stacked Mode Switches */}
                    <div className="w-[clamp(54px,10vw,96px)] flex flex-col p-1 md:p-1.5 gap-1 bg-slate-50 border-r border-slate-200">
                        <button
                            onClick={() => setTradeMode("buy")}
                            className={`flex-1 flex items-center justify-center font-pixel text-[clamp(12px,1.6vw,18px)] tracking-wider transition-all rounded-lg cursor-pointer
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
                            className={`flex-1 flex items-center justify-center font-pixel text-[clamp(12px,1.6vw,18px)] tracking-wider transition-all rounded-lg cursor-pointer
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
                    <div className="flex-1 flex items-center px-[clamp(6px,1.5vw,16px)] py-1.5 gap-[clamp(4px,1vw,12px)]">

                        {/* 1. Quantity Block */}
                        <div className="flex-[2] flex flex-col justify-center relative h-full min-w-0">
                            <label className="text-[clamp(8px,0.9vw,11px)] text-slate-400 font-bold uppercase tracking-wider mb-0.5 whitespace-nowrap">수량</label>
                            <div className="flex items-center gap-[clamp(2px,0.6vw,8px)]">
                                <button
                                    onClick={() => {
                                        setIsMaxSelected(false);
                                        setQuantity(prev => Math.max(1, prev - 1));
                                    }}
                                    className="w-[clamp(16px,1.8vw,24px)] h-[clamp(16px,1.8vw,24px)] flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                                >
                                    <Minus size={12} strokeWidth={3} />
                                </button>
                                <input
                                    type="number"
                                    min="1"
                                    value={quantity}
                                    onChange={(e) => {
                                        setIsMaxSelected(false);
                                        let val = Number(e.target.value);
                                        const max = tradeMode === "buy"
                                            ? Math.floor(user.balance / currentPrice)
                                            : currentHolding;
                                        if (val > max) val = max;
                                        setQuantity(val);
                                    }}
                                    className="w-[clamp(24px,5vw,60px)] bg-transparent text-[clamp(12px,1.8vw,20px)] font-bold text-slate-800 text-center focus:outline-none tabular-nums"
                                />
                                <button
                                    onClick={() => {
                                        setIsMaxSelected(false);
                                        const max = tradeMode === "buy"
                                            ? Math.floor(user.balance / currentPrice)
                                            : currentHolding;
                                        if (quantity < max) setQuantity(prev => prev + 1);
                                    }}
                                    className="w-[clamp(16px,1.8vw,24px)] h-[clamp(16px,1.8vw,24px)] flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                                >
                                    <Plus size={12} strokeWidth={3} />
                                </button>
                                <button
                                    onClick={() => {
                                        setIsMaxSelected(true);
                                        const max = tradeMode === "buy"
                                            ? Math.floor(user.balance / currentPrice)
                                            : currentHolding;
                                        setQuantity(max);
                                    }}
                                    className={`text-[clamp(7px,0.9vw,10px)] font-bold px-1 py-0.5 rounded transition-colors ${isMaxSelected
                                        ? "bg-slate-800 text-white"
                                        : "bg-slate-200 text-slate-800 hover:bg-slate-300"
                                        }`}
                                >
                                    MAX
                                </button>
                            </div>
                        </div>

                        {/* 2. Estimate Block */}
                        <div className="flex-[2] flex flex-col justify-center h-full min-w-0">
                            <label className="text-[clamp(8px,0.9vw,11px)] text-slate-400 font-bold uppercase tracking-wider mb-0.5 whitespace-nowrap">평가액</label>
                            <div className="text-[clamp(11px,1.8vw,18px)] font-bold text-slate-800 tracking-tighter truncate">
                                {new Intl.NumberFormat('ko-KR').format(currentPrice * quantity)}원
                            </div>
                        </div>

                        {/* 3. Info Block */}
                        <div className="flex-[2] flex flex-col justify-center h-full min-w-0">
                            {tradeMode === 'sell' ? (
                                <div className="flex flex-col">
                                    <span className="text-[clamp(8px,0.9vw,11px)] text-slate-400 font-bold uppercase tracking-wider mb-0.5 whitespace-nowrap">잔고</span>
                                    <span className="text-[clamp(11px,1.8vw,18px)] font-bold text-slate-800 tracking-tighter tabular-nums truncate">
                                        {currentHolding}주
                                    </span>
                                </div>
                            ) : (
                                <div className="flex flex-col">
                                    <span className="text-[clamp(8px,0.9vw,11px)] text-slate-400 font-bold uppercase tracking-wider mb-0.5 whitespace-nowrap">잔액</span>
                                    <span className="text-[clamp(11px,1.8vw,18px)] font-bold text-slate-800 tracking-tighter tabular-nums truncate">
                                        {formatKRW(user.balance)}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* 4. Execute Button */}
                        <div className="w-[clamp(50px,9vw,96px)] h-full flex items-center">
                            <button
                                onClick={handleExecute}
                                disabled={currentPrice <= 0} // Only disable if price is invalid (0 or null)
                                className={`w-full h-[clamp(32px,7vw,48px)] rounded-lg text-[clamp(12px,1.6vw,18px)] font-bold text-white shadow-sm transition-all active:scale-95 flex items-center justify-center tracking-wider
                                    ${currentPrice <= 0
                                        ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none active:scale-100'
                                        : tradeMode === 'buy'
                                            ? 'bg-red-500 hover:bg-red-600'
                                            : 'bg-blue-500 hover:bg-blue-600'
                                    }
                                `}
                            >
                                {currentPrice <= 0 ? "휴장 (거래불가)" : "주문"}
                            </button>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
