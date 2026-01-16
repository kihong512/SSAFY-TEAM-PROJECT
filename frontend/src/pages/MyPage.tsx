import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { STOCKS, NEWS_FEED } from "../data/mockData";
import type { User } from "../data/mockData";
import { RetroCard } from "../components/ui/RetroCard";
import { Button } from "../components/ui/button";
import { ArrowLeft, TrendingUp, Trophy, AlertTriangle, User as UserIcon, Settings } from "lucide-react";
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

// Mock data for charts
const ROI_DATA = [
    { name: 'Jan', value: 10 },
    { name: 'Feb', value: 25 },
    { name: 'Mar', value: 15 },
    { name: 'Apr', value: 45 },
    { name: 'May', value: 80 },
    { name: 'Jun', value: 125.5 },
];

const RANK_DATA = [
    { name: 'Jan', value: 150 },
    { name: 'Feb', value: 120 },
    { name: 'Mar', value: 100 },
    { name: 'Apr', value: 80 },
    { name: 'May', value: 60 },
    { name: 'Jun', value: 42 },
];

export function MyPage({ user, onBankruptcy }: MyPageProps) {
    const navigate = useNavigate();
    const [chartView, setChartView] = useState<"roi" | "rank">("roi");
    const [isBankruptcyOpen, setIsBankruptcyOpen] = useState(false);
    const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

    // Helper to get stock details
    const getStock = (id: string) => STOCKS.find(s => s.id === id);

    return (
        <div className="flex flex-col h-full gap-4 pb-2">

            {/* Header Area (User Info & Edit Profile) */}
            <div className="flex items-center justify-between bg-white border-2 border-black p-4 shadow-[4px_4px_0_#000] rounded-lg">
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-[#F472B6] to-[#DB2777] border-[3px] border-black flex items-center justify-center rounded-full shadow-sm">
                        <UserIcon size={32} className="text-white" />
                    </div>
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                            <h1 className="font-rounded font-bold text-2xl text-[#1E293B]">{user.nickname}</h1>
                            <span className="font-pixel text-xs bg-[#FDE047] px-2 py-0.5 border border-black rounded-full">LVL.{user.level}</span>
                        </div>
                        <div className="font-pixel text-sm text-[#64748B]">
                            RANK #{user.rank} • BANKRUPTCY COUNT: {user.bankruptcyCount}
                        </div>
                    </div>
                </div>

                <Button
                    variant="outline"
                    className="font-pixel border-2 border-black shadow-[2px_2px_0_#000] hover:translate-y-[1px] hover:shadow-[1px_1px_0_#000] transition-all"
                    onClick={() => setIsEditProfileOpen(true)}
                >
                    <Settings className="w-4 h-4 mr-2" /> EDIT_PROFILE
                </Button>
            </div>

            {/* Middle Section: Grid Layout */}
            <div className="flex-1 min-h-0 flex flex-col gap-4">

                {/* Top Row (60%) */}
                <div className="flex-[6] min-h-0 flex gap-4">

                    {/* Section 1: Stock Holdings (60%) */}
                    <div className="flex-[6] min-w-0">
                        <RetroCard variant="terminal" title="MY_PORTFOLIO" className="h-full relative">
                            <button
                                onClick={() => navigate("/")}
                                className="absolute top-2 right-2 md:top-3 md:right-3 z-20 bg-white border-2 border-black px-2 py-1 font-pixel text-xs shadow-[2px_2px_0_#000] hover:bg-gray-100 active:translate-y-[1px] active:shadow-[1px_1px_0_#000] transition-all flex items-center gap-1"
                            >
                                <ArrowLeft size={12} /> BACK
                            </button>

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
                                        <div key={item.stockId} className="grid grid-cols-[auto_1fr_1fr_1fr_1fr] gap-2 items-center py-2 border-b border-dashed border-gray-200 last:border-0 hover:bg-gray-50">
                                            <div className="text-xl">{stock.logo}</div>
                                            <div className="font-bold text-gray-800">{stock.name}</div>
                                            <div className="text-right font-mono">{item.quantity}</div>
                                            <div className="text-right font-mono text-gray-500">{item.averagePrice.toLocaleString()}</div>
                                            <div className="text-right">
                                                <div className="font-bold">{stock.price.toLocaleString()}</div>
                                                <span className={`text-[10px] ${profit >= 0 ? "text-red-500" : "text-blue-500"}`}>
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
                        <RetroCard variant="game-panel" title="ANALYTICS" className="h-full flex flex-col">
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
                            <div className="flex-1 bg-white p-2 min-h-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={chartView === "roi" ? ROI_DATA : RANK_DATA}>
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
                            </div>
                        </RetroCard>
                    </div>
                </div>

                {/* Bottom Row (40%) */}
                <div className="flex-[4] min-h-0 flex gap-4">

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

                    {/* Section 4: Bankruptcy (40%) - No Frame */}
                    <div className="flex-[4] min-w-0 flex flex-col justify-center items-center bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 p-4 relative overflow-hidden group">
                        <div className="absolute inset-0 bg-white border-2 border-black rounded-lg shadow-[4px_4px_0px_rgba(0,0,0,0.1)]"></div>

                        <AlertTriangle size={48} className="text-gray-400 mb-4 group-hover:text-red-500 transition-colors" />
                        <h3 className="font-pixel text-xl text-gray-600 mb-2">GAME OVER?</h3>
                        <p className="text-center text-xs text-gray-500 mb-6 max-w-[200px]">
                            If you have lost everything, you can start over. But it will cost you your pride.
                        </p>

                        <Button
                            variant="destructive"
                            className="font-pixel text-lg py-6 px-6 border-b-4 border-red-900 active:border-b-0 active:translate-y-1 shadow-lg animate-pulse hover:animate-none"
                            onClick={() => setIsBankruptcyOpen(true)}
                        >
                            DECLARE BANKRUPTCY
                        </Button>
                    </div>
                </div>
            </div>

            {/* Section 5: News Ticker */}
            <div className="h-10 shrink-0 bg-black text-[#00FF00] font-pixel text-lg flex items-center overflow-hidden whitespace-nowrap border-2 border-gray-700 shadow-[0_-4px_10px_rgba(0,0,0,0.2)]">
                <div className="animate-marquee inline-block">
                    {NEWS_FEED.map(news => `+++ ${news.headline} +++ `).join('')}
                    {NEWS_FEED.map(news => `+++ ${news.headline} +++ `).join('')}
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
                <DialogContent className="font-pixel">
                    <DialogHeader>
                        <DialogTitle>EDIT PROFILE</DialogTitle>
                        <DialogDescription>
                            Feature coming soon in the next update!
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button onClick={() => setIsEditProfileOpen(false)}>CLOSE</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
