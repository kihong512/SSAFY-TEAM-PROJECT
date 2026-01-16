import { useState, useEffect } from "react";
import type { Stock, User } from "../data/mockData";
import { ArrowLeft, DollarSign, TrendingUp, TrendingDown } from "lucide-react";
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

// Generate monthly chart data (simplified)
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
    const [chartData] = useState(() => generateMonthlyData(stock.price));
    const [currentPrice, setCurrentPrice] = useState(stock.price);
    const [currentChange, setCurrentChange] = useState({ value: 0, percentage: 0 });
    const isPositive = currentChange.value >= 0;

    // Simulate live price updates
    useEffect(() => {
        const interval = setInterval(() => {
            const volatility = stock.price * 0.002;
            const change = Math.random() * volatility - (volatility / 2);
            const newPrice = currentPrice + change;

            setCurrentPrice(newPrice);

            const changeValue = newPrice - stock.price;
            const changePercentage = ((newPrice - stock.price) / stock.price) * 100;
            setCurrentChange({ value: changeValue, percentage: changePercentage });
        }, 2000);

        return () => clearInterval(interval);
    }, [stock.price, currentPrice]);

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

    return (
        <div className="flex flex-col h-full gap-2 overflow-y-auto custom-scrollbar">
            {/* Header Section */}
            <div className="bg-white rounded-lg border-2 border-[#A78BFA] p-3 shadow-lg shrink-0">
                <div className="flex items-center justify-between mb-2">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-1 px-3 py-1 bg-white border-2 border-[#A78BFA] text-[#6D28D9] hover:bg-[#F3E8FF] font-pixel transition-all shadow-[2px_2px_0_#A78BFA] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] rounded-md text-sm"
                    >
                        <ArrowLeft size={14} /> BACK
                    </button>
                    <div className="flex items-center gap-2 bg-[#F3E8FF] px-3 py-1 rounded-full border border-[#DDD6FE]">
                        <span className="font-pixel text-xs text-[#7C3AED]">CODE: {stock.id.toUpperCase()}</span>
                    </div>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="text-4xl">{stock.logo}</div>
                        <div>
                            <h1 className="text-3xl font-bold text-[#1E293B] font-pixel mb-1">{stock.name}</h1>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-white font-pixel bg-gradient-to-r from-[#7C3AED] to-[#A78BFA] px-2 py-0.5 rounded-full">KOSPI 200</span>
                                <div className="flex items-center gap-1">
                                    <div className="w-1.5 h-1.5 bg-[#22C55E] rounded-full animate-pulse"></div>
                                    <span className="text-[10px] text-[#64748B] font-pixel">LIVE</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="text-right bg-gradient-to-br from-white to-purple-50 px-4 py-2 rounded-xl border-2 border-[#DDD6FE] shadow-lg">
                        <div className="text-4xl font-pixel font-bold text-[#1E293B] mb-1">
                            ₩{Math.floor(currentPrice).toLocaleString()}
                        </div>
                        <div className={`flex items-center justify-end gap-1 text-lg font-pixel font-bold ${isPositive ? 'text-[#F43F5E]' : 'text-[#3B82F6]'}`}>
                            {isPositive ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                            <span>{isPositive ? "▲" : "▼"} {Math.abs(currentChange.value).toFixed(0)} ({currentChange.percentage.toFixed(2)}%)</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Chart Section */}
            <div className="bg-gradient-to-br from-[#0f172a] to-[#1e293b] rounded-lg border-2 border-[#10B981] p-3 shadow-lg shrink-0" style={{ height: '280px' }}>
                <div className="flex items-center justify-between mb-2">
                    <h2 className="font-pixel text-lg text-[#10B981]">{stock.name} - 월간 차트 (MONTHLY CHART)</h2>
                    <div className="flex items-center gap-1">
                        <div className="w-1.5 h-1.5 bg-[#22C55E] rounded-full animate-pulse"></div>
                        <span className="text-xs text-[#10B981] font-pixel">LIVE DATA</span>
                    </div>
                </div>

                <div style={{ width: '100%', height: '240px' }}>
                    <ResponsiveContainer>
                        <AreaChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.8} />
                                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                            <XAxis
                                dataKey="month"
                                stroke="#64748B"
                                tick={{ fill: '#94A3B8', fontFamily: 'VT323', fontSize: 12 }}
                            />
                            <YAxis
                                stroke="#10B981"
                                tick={{ fill: '#10B981', fontFamily: 'VT323', fontSize: 12 }}
                                tickFormatter={(value) => `₩${(value / 1000).toFixed(0)}K`}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                                    border: '2px solid #10B981',
                                    borderRadius: '8px',
                                    fontFamily: 'VT323',
                                    fontSize: '14px'
                                }}
                                labelStyle={{ color: '#94A3B8' }}
                                itemStyle={{ color: '#10B981' }}
                                formatter={(value: any) => ['₩' + (Number(value) || 0).toLocaleString(), '가격']}
                            />
                            <Area
                                type="monotone"
                                dataKey="price"
                                stroke="#10B981"
                                strokeWidth={2}
                                fillOpacity={1}
                                fill="url(#colorPrice)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Trading Section */}
            <div className="bg-gradient-to-br from-[#FFF1F2] to-[#FCE7F3] rounded-lg border-2 border-[#F472B6] p-3 shadow-lg shrink-0">
                <h3 className="text-lg font-pixel font-bold text-[#BE185D] mb-2">거래 TRADE</h3>

                <div className="grid grid-cols-2 gap-3 mb-3">
                    {/* Quantity */}
                    <div>
                        <label className="block text-sm font-bold text-[#BE185D] font-pixel mb-1">
                            수량 QUANTITY
                        </label>
                        <div className="relative">
                            <input
                                type="number"
                                min="1"
                                value={quantity}
                                onChange={(e) => setQuantity(Number(e.target.value))}
                                className="w-full h-12 px-3 text-2xl font-pixel border-2 border-[#F472B6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F472B6]/30 text-right bg-white text-[#831843] shadow-md"
                            />
                            <button
                                onClick={() => setQuantity(currentHolding > 0 ? currentHolding : 1)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-0.5 bg-[#F472B6] hover:bg-[#EC4899] text-white text-xs font-pixel rounded"
                            >
                                MAX
                            </button>
                        </div>
                        <div className="text-xs text-[#BE185D] font-pixel mt-1">보유: {currentHolding}주</div>
                    </div>

                    {/* Total Price */}
                    <div>
                        <label className="block text-sm font-bold text-[#BE185D] font-pixel mb-1">
                            총액 TOTAL
                        </label>
                        <div className="h-12 px-3 flex items-center justify-end text-2xl font-pixel bg-white border-2 border-[#FBCFE8] rounded-lg text-[#831843] shadow-inner">
                            ₩{Math.floor(currentPrice * quantity).toLocaleString()}
                        </div>
                        <div className="text-xs text-[#BE185D] font-pixel mt-1">잔액: ₩{user.balance.toLocaleString()}</div>
                    </div>
                </div>

                {/* Trading Buttons */}
                <div className="grid grid-cols-2 gap-3">
                    <button
                        onClick={handleBuy}
                        className="h-14 bg-gradient-to-br from-[#3B82F6] to-[#2563EB] hover:from-[#2563EB] hover:to-[#1D4ED8] text-white font-pixel text-2xl rounded-lg border-b-4 border-[#1D4ED8] active:border-b-2 active:translate-y-0.5 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                    >
                        <DollarSign size={20} />
                        <span>BUY 매수</span>
                    </button>
                    <button
                        onClick={handleSell}
                        className="h-14 bg-gradient-to-br from-[#F43F5E] to-[#E11D48] hover:from-[#E11D48] hover:to-[#BE123C] text-white font-pixel text-2xl rounded-lg border-b-4 border-[#BE123C] active:border-b-2 active:translate-y-0.5 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                    >
                        <DollarSign size={20} />
                        <span>SELL 매도</span>
                    </button>
                </div>

                {/* Info */}
                <div className="mt-2 pt-2 border-t border-[#FBCFE8] flex items-center justify-between text-xs font-pixel text-[#BE185D]">
                    <div className="flex items-center gap-1">
                        <div className="w-1.5 h-1.5 bg-[#22C55E] rounded-full animate-pulse"></div>
                        <span>거래 가능</span>
                    </div>
                    <span>평균매입가: ₩{(user.portfolio?.find(p => p.stockId === stock.id)?.averagePrice || 0).toLocaleString()}</span>
                </div>
            </div>
        </div>
    );
}