import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { useMarket } from "../context/MarketContext";
import { fetchMySnapshots, type Snapshot } from "../api/snapshotApi";
import type { User } from "../types";
import { RetroCard } from "../components/ui/RetroCard";
import { Button } from "../components/ui/button";
import { ArrowLeft, TrendingUp, Trophy, AlertTriangle, User as UserIcon, Settings, Coins, Wallet } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip } from 'recharts';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "../components/ui/dialog";

interface MyPageProps {
    user: User;
    onBankruptcy: () => void;
}

export function MyPage({ onBankruptcy }: MyPageProps) {
    const navigate = useNavigate();
    const { user, claimPrize } = useUser();
    const { stocks } = useMarket();

    const [chartView, setChartView] = useState<"roi" | "rank">("roi");
    const [isBankruptcyOpen, setIsBankruptcyOpen] = useState(false);
    const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
    const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
    const [loading, setLoading] = useState(true);

    // Fetch snapshots on mount
    useEffect(() => {
        const loadSnapshots = async () => {
            setLoading(true);
            const data = await fetchMySnapshots();
            setSnapshots(data);
            setLoading(false);
        };
        loadSnapshots();
    }, []);

    // Helper to get stock details
    const getStock = (id: string) => stocks.find(s => s.id === id);

    const handleClaim = () => {
        if (user.lotteryWinnings > 0) {
            const amount = user.lotteryWinnings;
            claimPrize();
            alert(`CLAIMED ₩${amount.toLocaleString()}!`);
        }
    };

    return (
        <div className="flex flex-col h-full gap-4 pb-2">

            {/* Header Area (Back Button + UserProfile) */}
            <div className="flex gap-4 shrink-0 h-16">
                <Button
                    onClick={() => navigate("/")}
                    className="h-full aspect-square bg-white border-2 border-black shadow-[4px_4px_0_#000] rounded-lg hover:translate-y-[1px] hover:shadow-[2px_2px_0_#000] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center p-0"
                >
                    <ArrowLeft size={24} className="text-[#1E293B]" />
                    <span className="text-[#1E293B] font-bold ml-1">BACK</span>
                </Button>

                <div className="flex-1 flex items-center justify-between bg-white border-2 border-black px-4 py-2 shadow-[4px_4px_0_#000] rounded-lg h-full">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-[#F472B6] to-[#DB2777] border-[2px] border-black flex items-center justify-center rounded-full shadow-sm">
                            <UserIcon size={20} className="text-white" />
                        </div>
                        <div className="flex flex-col justify-center">
                            <div className="flex items-center gap-2">
                                <h1 className="font-rounded font-bold text-lg text-[#1E293B] leading-none">{user.nickname}</h1>
                                <span className="font-pixel text-[10px] bg-cyan-200 text-cyan-900 px-1.5 py-[1px] border border-black rounded-full leading-none font-bold uppercase">{user.class}</span>
                            </div>
                            <div className="font-pixel text-[10px] text-[#64748B] mt-0.5">
                                RANK #{user.rank} • BALANCE: ₩{user.balance.toLocaleString()}
                            </div>
                        </div>
                    </div>

                    <Button
                        variant="outline"
                        size="sm"
                        className="h-8font-pixel border-2 border-black shadow-[2px_2px_0_#000] hover:translate-y-[1px] hover:shadow-[1px_1px_0_#000] transition-all text-xs h-8 px-3"
                        onClick={() => setIsEditProfileOpen(true)}
                    >
                        <Settings className="w-3 h-3 mr-1.5" /> EDIT
                    </Button>
                </div>
            </div>

            {/* Middle Section: Grid Layout */}
            <div className="flex-1 min-h-0 flex flex-col gap-4">

                {/* Top Row (50%) */}
                <div className="flex-1 min-h-0 flex gap-4">

                    {/* Section 1: Stock Holdings (60%) */}
                    <div className="flex-[6] min-w-0">
                        <RetroCard variant="terminal" title="MY_PORTFOLIO" className="h-full relative">


                            <div className="bg-white p-2 h-full overflow-y-auto custom-scrollbar">
                                <div className="grid grid-cols-[auto_1fr_1fr_1fr_1fr] gap-2 font-pixel text-xs text-gray-500 border-b-2 border-gray-100 pb-2 mb-2 sticky top-0 bg-white z-10">
                                    <div className="w-8">ICON</div>
                                    <div>NAME</div>
                                    <div className="text-right">QTY</div>
                                    <div className="text-right">AVG</div>
                                    <div className="text-right">CUR</div>
                                </div>

                                {user.portfolio.map((item) => {
                                    const stock = getStock(item.stockId);
                                    if (!stock) return null;
                                    const profit = (stock.price - item.averagePrice) / item.averagePrice * 100;

                                    return (
                                        <div key={item.stockId} className="grid grid-cols-[auto_1fr_1fr_1fr_1fr] gap-2 items-center py-1 border-b border-dashed border-gray-200 last:border-0 hover:bg-gray-50">
                                            <div className="text-xl">{stock.logo}</div>
                                            <div className="font-bold text-gray-800">{stock.name}</div>
                                            <div className="text-right font-mono">{item.quantity}</div>
                                            <div className="text-right font-mono text-gray-500 text-[10px]">{item.averagePrice.toLocaleString()}</div>
                                            <div className="text-right">
                                                <div className="font-bold text-[10px]">{stock.price.toLocaleString()}</div>
                                                <span className={`text-[9px] ${profit >= 0 ? "text-red-500" : "text-blue-500"}`}>
                                                    {profit >= 0 ? "+" : ""}{profit.toFixed(1)}%
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}

                                {user.portfolio.length === 0 && (
                                    <div className="h-full flex flex-col items-center justify-center text-gray-400 font-pixel opacity-50">
                                        <AlertTriangle size={32} className="mb-2" />
                                        NO STOCKS FOUND
                                    </div>
                                )}
                            </div>
                        </RetroCard>
                    </div>

                    {/* Section 2: Performance Charts (40%) */}
                    <div className="flex-[4] min-w-0">
                        <RetroCard variant="game-panel" title="ANALYTICS" className="h-full flex flex-col min-h-0">
                            <div className="flex items-center gap-2 p-2 bg-[#FEFCE8] border-b-2 border-[#FEF08A]">
                                <button
                                    onClick={() => setChartView("roi")}
                                    className={`flex-1 flex items-center justify-center gap-1 font-pixel text-xs py-1 border-2 rounded ${chartView === "roi" ? "bg-[#FCD34D] border-[#F59E0B] text-[#78350F]" : "bg-white border-gray-300 text-gray-500"}`}
                                >
                                    <TrendingUp size={12} /> ROI
                                </button>
                                <button
                                    onClick={() => setChartView("rank")}
                                    className={`flex-1 flex items-center justify-center gap-1 font-pixel text-xs py-1 border-2 rounded ${chartView === "rank" ? "bg-[#FCD34D] border-[#F59E0B] text-[#78350F]" : "bg-white border-gray-300 text-gray-500"}`}
                                >
                                    <Trophy size={12} /> RANK
                                </button>
                            </div>
                            <div className="flex-1 bg-white p-2 min-h-0" style={{ minHeight: '200px' }}>
                                {loading ? (
                                    <div className="h-full flex items-center justify-center text-gray-400 font-pixel">
                                        LOADING...
                                    </div>
                                ) : snapshots.length === 0 ? (
                                    <div className="h-full flex items-center justify-center text-gray-400 font-pixel">
                                        NO DATA AVAILABLE
                                    </div>
                                ) : (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={snapshots.map(s => ({
                                            name: s.month.substring(2), // "2023-05" -> "23-05"
                                            value: chartView === "roi" ? Number(s.profitRate) : s.rank
                                        }))}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                            <XAxis dataKey="name" tick={{ fontSize: 10, fontFamily: 'var(--font-pixel)' }} />
                                            <YAxis tick={{ fontSize: 10, fontFamily: 'var(--font-pixel)' }} reversed={chartView === "rank"} />
                                            <RechartsTooltip
                                                contentStyle={{ fontFamily: 'var(--font-pixel)', fontSize: '12px', borderRadius: '0px', border: '2px solid black', boxShadow: '4px 4px 0 rgba(0,0,0,0.1)' }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="value"
                                                stroke={chartView === "roi" ? "#F43F5E" : "#8B5CF6"}
                                                strokeWidth={3}
                                                dot={{ r: 4, strokeWidth: 2, fill: "white" }}
                                                activeDot={{ r: 6, strokeWidth: 0 }}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </RetroCard>
                    </div>
                </div>


                {/* Bottom Row (50%) */}
                <div className="flex-1 min-h-0 flex gap-4">

                    {/* Section 3: Transaction History (60%) */}
                    <div className="flex-[6] min-w-0">
                        <RetroCard variant="terminal" title="HISTORY_LOG" className="h-full">
                            <div className="bg-[#1E293B] h-full overflow-y-auto custom-scrollbar p-2 text-green-400 font-mono text-xs">
                                <table className="w-full text-left border-collapse">
                                    <thead className="sticky top-0 bg-[#0F172A] shadow-sm z-10">
                                        <tr className="text-gray-500 border-b border-gray-700">
                                            <th className="py-2">TIME</th>
                                            <th className="py-2">STOCK</th>
                                            <th className="py-2">TYPE</th>
                                            <th className="py-2 text-right">QTY</th>
                                            <th className="py-2 text-right">PRICE</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {[...user.transactions].reverse().map((tx) => (
                                            <tr key={tx.id} className="border-b border-gray-800 hover:bg-[#334155]">
                                                <td className="py-2 opacity-70">{tx.timestamp.split(' ')[1]}</td>
                                                <td className="py-2 text-white">{tx.stockName}</td>
                                                <td className={`py-2 ${tx.type === 'buy' ? 'text-red-400' : 'text-blue-400'}`}>
                                                    {tx.type.toUpperCase()}
                                                </td>
                                                <td className="py-2 text-right">{tx.quantity}</td>
                                                <td className="py-2 text-right opacity-70">{tx.price.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                        {user.transactions.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="py-8 text-center text-gray-600 italic">
                                                    NO TRANSACTIONS RECORDED
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </RetroCard>
                    </div>

                    {/* Section 4: Lottery Winnings (40%) */}
                    <div className="flex-[4] min-w-0">
                        <RetroCard variant="game-panel" title="WINNINGS" className="h-full bg-[#FFF7ED] relative overflow-hidden group">
                            {/* Background Decoration */}
                            <div className="absolute inset-0 opacity-10 pointer-events-none"
                                style={{
                                    backgroundImage: 'radial-gradient(circle, #F59E0B 2px, transparent 2.5px)',
                                    backgroundSize: '20px 20px'
                                }}
                            />

                            <div className="h-full flex flex-col p-3 relative z-10 overflow-hidden">
                                {/* 1. Header Zone (Fixed Height) */}
                                <div className="shrink-0 flex items-center justify-between border-b-2 border-dashed border-amber-200 pb-2 mb-1">
                                    <div className="flex flex-col">
                                        <span className="font-pixel text-xs text-amber-600 font-bold flex items-center gap-1">
                                            <Coins size={12} /> UNCLAIMED
                                        </span>
                                        <span className="font-mono text-[10px] text-amber-400 leading-tight">
                                            ID: {user.id}
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-pixel text-[9px] text-gray-400">STATUS</div>
                                        <div className={`font-pixel text-[10px] font-bold ${user.lotteryWinnings > 0 ? "text-green-500 animate-pulse" : "text-gray-400"}`}>
                                            {user.lotteryWinnings > 0 ? "AVAILABLE" : "EMPTY"}
                                        </div>
                                    </div>
                                </div>

                                {/* 2. Content Zone (Flexible, Centered, No Scroll) */}
                                <div className="flex-1 min-h-0 flex flex-col items-center justify-center py-1">
                                    <div className="font-mono font-black text-gray-800 tracking-tighter drop-shadow-sm w-full text-center leading-none text-[clamp(1.5rem,5cqw,2.5rem)]">
                                        ₩{user.lotteryWinnings.toLocaleString()}
                                    </div>
                                    {user.lotteryWinnings > 0 && (
                                        <div className="text-[10px] text-amber-500 font-pixel mt-1 animate-bounce shrink-0">
                                            ✨ LUCKY WINNER! ✨
                                        </div>
                                    )}
                                </div>

                                {/* 3. Action Bar (Fixed Height) */}
                                <Button
                                    className={`shrink-0 w-full font-pixel text-sm h-9 shadow-[2px_2px_0_rgba(0,0,0,0.1)] active:shadow-none active:translate-y-[1px] transition-all border-2
                                    ${user.lotteryWinnings > 0
                                            ? "bg-gradient-to-r from-amber-400 to-yellow-400 text-amber-950 border-amber-700 hover:from-amber-300 hover:to-yellow-300"
                                            : "bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed"
                                        }`}
                                    onClick={handleClaim}
                                    disabled={user.lotteryWinnings === 0}
                                >
                                    <Wallet className="mr-2 h-4 w-4" />
                                    {user.lotteryWinnings > 0 ? "CLAIM PRIZE" : "NO WINNINGS"}
                                </Button>
                            </div>
                        </RetroCard>
                    </div>
                </div>
            </div>

            {/* Bankruptcy Confirmation Modal */}
            <Dialog open={isBankruptcyOpen} onOpenChange={setIsBankruptcyOpen}>
                <DialogContent className="sm:max-w-[425px] font-pixel border-4 border-red-500 bg-[#1a1a1a] text-white">
                    <DialogHeader>
                        <DialogTitle className="text-2xl text-red-500 flex items-center gap-2">
                            <AlertTriangle /> WARNING
                        </DialogTitle>
                        <DialogDescription className="text-gray-400">
                            All current assets (Cash + Stocks) will be reset to initial seed money.
                            Your bankruptcy count will increase.
                            <br /><br />
                            <span className="text-white font-bold">Do you really want to proceed?</span>
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="secondary" onClick={() => setIsBankruptcyOpen(false)} className="font-pixel">CANCEL</Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                onBankruptcy();
                                setIsBankruptcyOpen(false);
                            }}
                            className="font-pixel bg-red-600 hover:bg-red-700"
                        >
                            YES, I SURRENDER
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Profile Stub */}
            <Dialog open={isEditProfileOpen} onOpenChange={setIsEditProfileOpen}>
                <DialogContent className="font-pixel border-2 border-black shadow-[8px_8px_0_rgba(0,0,0,0.2)] sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle className="text-xl flex items-center gap-2">
                            <Settings className="w-5 h-5" /> EDIT PROFILE
                        </DialogTitle>
                        <DialogDescription>
                            Update your personal information settings.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-8 text-center text-gray-500 italic border-y-2 border-dashed border-gray-200 my-4">
                        User customization features coming soon...
                    </div>

                    <DialogFooter className="flex-col sm:flex-col gap-2 items-stretch">
                        <Button onClick={() => setIsEditProfileOpen(false)} variant="outline" className="border-2 border-black">CLOSE</Button>

                        <div className="relative py-2 flex items-center justify-center">
                            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-gray-300"></span></div>
                            <span className="relative bg-white px-2 text-xs text-gray-400">DANGER ZONE</span>
                        </div>

                        <Button
                            variant="destructive"
                            className="w-full font-pixel bg-red-100 text-red-600 border-2 border-red-200 hover:bg-red-600 hover:text-white hover:border-red-700 transition-colors"
                            onClick={() => {
                                setIsEditProfileOpen(false);
                                setIsBankruptcyOpen(true);
                            }}
                        >
                            <AlertTriangle className="w-4 h-4 mr-2" /> DECLARE BANKRUPTCY
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
