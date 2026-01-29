import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { useMarket } from "../context/MarketContext";
import { fetchMySnapshots, type Snapshot } from "../api/snapshotApi";
import type { User } from "../types";
import { RetroCard } from "../components/ui/RetroCard";
import { Button } from "../components/ui/button";
import { ArrowLeft, TrendingUp, AlertTriangle, Settings, Coins, Wallet, Link, Plus } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip } from 'recharts';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { lotteryApi, type LotteryMyTicket } from "../api/lotteryApi";

interface MyPageProps {
    user: User;
    onBankruptcy: () => void;
}

export function MyPage({ onBankruptcy }: MyPageProps) {
    const navigate = useNavigate();
    const { user, claimPrize, linkAccount, updateUserInfo, sendVerificationCode, verifyEmail, logout } = useUser();
    const { stocks } = useMarket();

    const [chartView, setChartView] = useState<"roi" | "rank">("roi");
    const [portfolioView, setPortfolioView] = useState<"holdings" | "history">("holdings");
    const [isBankruptcyOpen, setIsBankruptcyOpen] = useState(false);
    const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
    const [isLinkAccountOpen, setIsLinkAccountOpen] = useState(false);

    // Lottery State
    const [localUnclaimedAmount, setLocalUnclaimedAmount] = useState(0);
    const [myTickets, setMyTickets] = useState<LotteryMyTicket[]>([]);



    // Form States
    const [linkEmail, setLinkEmail] = useState("");
    const [linkCode, setLinkCode] = useState("");
    const [linkNickname, setLinkNickname] = useState("");
    const [linkPassword, setLinkPassword] = useState("");
    const [linkStep, setLinkStep] = useState<"email" | "verify" | "setup">("email");

    const [editNickname, setEditNickname] = useState("");
    const [editCurrentPassword, setEditCurrentPassword] = useState("");
    const [editNewPassword, setEditNewPassword] = useState("");
    const [isEditUnlocked, setIsEditUnlocked] = useState(false);

    const [snapshots, setSnapshots] = useState<Snapshot[]>([]);

    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user.id) return;

        setEditNickname(user.nickname);
        setLinkNickname(user.nickname);

        const loadSnapshots = async () => {
            try {
                const data = await fetchMySnapshots();
                setSnapshots(data);
            } catch (error) {
                console.error("Failed to load snapshots", error);
            } finally {
                setLoading(false);
            }
        };

        const loadLotteryData = async () => {
            try {
                // Winnings
                const winningsData = await lotteryApi.getUnclaimedPrizes();
                setLocalUnclaimedAmount(winningsData.totalUnclaimedAmount);

                // History
                const ticketsData = await lotteryApi.getMyTickets();
                setMyTickets(ticketsData.tickets);



            } catch (error) {
                console.error("Failed to load lottery data", error);
            }
        };

        loadSnapshots();
        loadLotteryData();
    }, [user]);

    const getStock = (id: string) => stocks.find(s => s.id === id);

    const handleClaim = async () => {
        if (localUnclaimedAmount > 0) {
            await claimPrize();
            setLocalUnclaimedAmount(0);
        }
    };

    const handleLinkAccount = async () => {
        if (linkStep === "email") {
            if (!linkEmail) return;
            const success = await sendVerificationCode(linkEmail);
            if (success) setLinkStep("verify");
        } else if (linkStep === "verify") {
            if (!linkCode) return;
            const success = await verifyEmail(linkEmail, linkCode);
            if (success) setLinkStep("setup");
        } else if (linkStep === "setup") {
            if (!linkNickname || !linkPassword) {
                alert("Please fill in all fields");
                return;
            }
            const success = await linkAccount({
                loginId: linkEmail,
                password: linkPassword,
                nickname: linkNickname
            });
            if (success) setIsLinkAccountOpen(false);
        }
    };

    const handleUnlockEdit = async () => {
        if (editCurrentPassword && editCurrentPassword.length > 0) {
            setIsEditUnlocked(true);
            setEditNickname(user.nickname);
        } else {
            alert("Password required");
        }
    };

    const handleSaveProfile = async () => {
        const success = await updateUserInfo({
            nickname: editNickname,
            password: editNewPassword
        });
        if (success) {
            setIsEditProfileOpen(false);
            setIsEditUnlocked(false);
            setEditCurrentPassword("");
            setEditNewPassword("");
        }
    };

    const totalProfit = user.balance - 10000000; // Assuming initial 10m
    const profitRate = (totalProfit / 10000000) * 100;


    return (
        <div className="flex flex-col h-full gap-6 pb-4 overflow-y-auto custom-scrollbar px-4 relative">

            {/* Header: Back Button & Title & Balance & Actions */}
            <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6 shrink-0 mt-2 border-b border-cyan-500/20 pb-6">
                <div className="flex items-center gap-4">
                    <Button
                        onClick={() => navigate("/")}
                        className="font-pixel bg-[#0F172A] hover:bg-[#1E293B] text-cyan-400 border border-cyan-500/50 shadow-[0_0_10px_rgba(34,211,238,0.2)] px-4 py-2 rounded transition-all hover:scale-105 uppercase tracking-wide font-bold flex items-center gap-2"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        BACK
                    </Button>
                    <h1 className="text-4xl md:text-5xl font-black font-pixel text-[#FCD34D] drop-shadow-[0_0_15px_rgba(252,211,77,0.5)] tracking-widest uppercase">
                        THE VAULT
                    </h1>
                </div>

                {/* Right Side: Balance + Actions */}
                <div className="flex flex-col md:flex-row items-end md:items-center gap-6 w-full xl:w-auto">
                    {/* Balance Info */}
                    <div className="flex flex-col items-end bg-[#020617] border border-[#22D3EE]/30 rounded-lg px-6 py-2 shadow-[0_0_20px_rgba(34,211,238,0.1)] relative overflow-hidden group">
                        <div className="absolute inset-0 bg-[linear-gradient(rgba(34,211,238,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.05)_1px,transparent_1px)] bg-[size:10px_10px] pointer-events-none"></div>
                        <div className="flex items-baseline gap-3 relative z-10">
                            <span className="text-[#22D3EE] font-pixel tracking-[0.2em] text-3xl font-bold uppercase">TOTAL</span>
                            <span className="text-5xl md:text-4xl font-black font-pixel text-white tracking-widest tabular-nums drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]">
                                ₩{user.balance.toLocaleString()}
                            </span>
                        </div>
                        <div className={`font-pixel text-xs tracking-wide font-bold relative z-10 ${profitRate >= 0 ? 'text-[#F87171]' : 'text-[#60A5FA]'}`}>
                            {totalProfit > 0 ? '+' : ''}₩{totalProfit.toLocaleString()} ({profitRate.toFixed(1)}%)
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pl-0 md:pl-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="bg-[#0F172A] border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 hover:text-cyan-300 w-10 h-10 rounded-lg transition-all"
                            onClick={() => setIsLinkAccountOpen(true)}
                            title="Link Account"
                        >
                            <Link className="w-5 h-5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="bg-[#0F172A] border border-white/10 text-slate-400 hover:bg-white/10 hover:text-white w-10 h-10 rounded-lg transition-all"
                            onClick={() => setIsEditProfileOpen(true)}
                            title="Edit Profile"
                        >
                            <Settings className="w-5 h-5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="bg-[#0F172A] border border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300 w-10 h-10 rounded-lg transition-all"
                            onClick={logout}
                            title="Logout"
                        >
                            <ArrowLeft className="w-5 h-5 rotate-180" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left Column: Asset Allocation & History (Span 2) */}
                {/* Left Column: Asset Allocation & History (Span 2) */}
                <div className="lg:col-span-2 space-y-6">

                    {/* Unified Assets & Activity Card */}
                    <RetroCard variant="terminal" title="ASSETS & ACTIVITY" icon={<Wallet size={20} />} className="min-h-[500px]">
                        <div className="flex flex-col h-full">
                            {/* Tabs */}
                            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 bg-black/20">
                                <button
                                    onClick={() => setPortfolioView("holdings")}
                                    className={`px-4 py-1.5 rounded text-xs font-pixel font-bold transition-all border ${portfolioView === "holdings"
                                        ? "bg-[#22D3EE]/20 text-[#22D3EE] border-[#22D3EE]/50 shadow-[0_0_10px_rgba(34,211,238,0.1)]"
                                        : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5"
                                        }`}
                                >
                                    HOLDINGS
                                </button>
                                <button
                                    onClick={() => setPortfolioView("history")}
                                    className={`px-4 py-1.5 rounded text-xs font-pixel font-bold transition-all border ${portfolioView === "history"
                                        ? "bg-[#22D3EE]/20 text-[#22D3EE] border-[#22D3EE]/50 shadow-[0_0_10px_rgba(34,211,238,0.1)]"
                                        : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5"
                                        }`}
                                >
                                    HISTORY
                                </button>
                            </div>

                            {/* Content Area */}
                            <div className="p-4 flex-1">
                                {portfolioView === "holdings" ? (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left font-mono text-sm">
                                            <thead className="text-[#22D3EE] border-b border-[#22D3EE]/30">
                                                <tr>
                                                    <th className="py-3 pl-2">ASSET</th>
                                                    <th className="py-3 text-right">QTY</th>
                                                    <th className="py-3 text-right">AVG PRICE</th>
                                                    <th className="py-3 text-right">CURRENT</th>
                                                    <th className="py-3 text-right">RETURN</th>
                                                    <th className="py-3 text-center">ACTION</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/10">
                                                {user.portfolio.map((item) => {
                                                    const stock = getStock(item.stockId);
                                                    if (!stock) return null;
                                                    const itemProfit = (stock.price - item.averagePrice) / item.averagePrice * 100;

                                                    return (
                                                        <tr key={item.stockId} className="group hover:bg-white/5 transition-colors">
                                                            <td className="py-3 pl-2">
                                                                <div className="flex items-center gap-3">
                                                                    <div className="w-8 h-8 rounded bg-white/5 flex items-center justify-center border border-white/10 text-lg">
                                                                        {stock.logo}
                                                                    </div>
                                                                    <div className="flex flex-col">
                                                                        <span className="font-bold text-white">{stock.name}</span>
                                                                        <span className="text-xs text-slate-500">{stock.id}</span>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="py-3 text-right text-white">
                                                                {item.quantity.toLocaleString()}
                                                            </td>
                                                            <td className="py-3 text-right text-slate-400">
                                                                ₩{Math.floor(item.averagePrice).toLocaleString()}
                                                            </td>
                                                            <td className="py-3 text-right text-white">
                                                                ₩{stock.price.toLocaleString()}
                                                            </td>
                                                            <td className={`py-3 text-right font-bold ${itemProfit >= 0 ? "text-[#F87171]" : "text-[#60A5FA]"}`}>
                                                                {itemProfit >= 0 ? "+" : ""}{itemProfit.toFixed(1)}%
                                                            </td>
                                                            <td className="py-3 text-center">
                                                                <div className="flex items-center justify-center gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                                                                    <Button
                                                                        size="sm"
                                                                        className="h-7 text-xs bg-[#1E293B] hover:bg-[#334155] text-[#22D3EE] border border-[#22D3EE]/50"
                                                                        onClick={() => navigate(`/stock/${stock.id}`)}
                                                                    >
                                                                        BUY
                                                                    </Button>
                                                                    <Button
                                                                        size="sm"
                                                                        className="h-7 text-xs bg-[#331111] hover:bg-[#450a0a] text-red-400 border border-red-500/30"
                                                                        onClick={() => navigate(`/stock/${stock.id}`)}
                                                                    >
                                                                        SELL
                                                                    </Button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                                {/* Buy New Row */}
                                                <tr className="hover:bg-white/5 transition-colors cursor-pointer border-t border-dashed border-white/20" onClick={() => navigate("/")}>
                                                    <td colSpan={6} className="py-4 text-center text-[#22D3EE] font-pixel tracking-widest hover:text-cyan-300">
                                                        <div className="flex items-center justify-center gap-2">
                                                            <Plus className="w-4 h-4" /> BUY NEW ASSET
                                                        </div>
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto max-h-[400px] custom-scrollbar">
                                        <table className="w-full text-left font-mono text-sm">
                                            <thead className="text-slate-400 border-b border-slate-700 bg-[#0F172A] sticky top-0 z-10">
                                                <tr>
                                                    <th className="py-2 pl-2">TIME</th>
                                                    <th className="py-2">ASSET</th>
                                                    <th className="py-2 text-center">TYPE</th>
                                                    <th className="py-2 text-right">PRICE</th>
                                                    <th className="py-2 text-right">QTY</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5">
                                                {(!user.transactions || user.transactions.length === 0) ? (
                                                    <tr>
                                                        <td colSpan={5} className="py-8 text-center text-slate-600 font-pixel">
                                                            NO TRANSACTIONS RECORDED
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    [...user.transactions].reverse().map((tx) => (
                                                        <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                                                            <td className="py-2 pl-2 text-xs text-slate-500">
                                                                {new Date(tx.timestamp).toLocaleString(undefined, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                            </td>
                                                            <td className="py-2 text-white font-bold">
                                                                {tx.stockName}
                                                            </td>
                                                            <td className="py-2 text-center">
                                                                <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${tx.type === 'buy'
                                                                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                                                    : 'bg-red-500/20 text-red-400 border border-red-500/30'
                                                                    }`}>
                                                                    {tx.type}
                                                                </span>
                                                            </td>
                                                            <td className="py-2 text-right text-slate-300">
                                                                ₩{tx.price.toLocaleString()}
                                                            </td>
                                                            <td className="py-2 text-right text-white">
                                                                {tx.quantity.toLocaleString()}
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    </RetroCard>
                </div>

                {/* Right Column: Analytics & Lottery (Span 1) */}
                <div className="space-y-6 flex flex-col h-full">

                    {/* 1. Account Analytics (Swapped to Top) */}
                    <RetroCard variant="terminal" title="ACCOUNT METRICS" icon={<TrendingUp size={20} />} className="min-h-[300px] flex-1">
                        <div className="p-4 h-full flex flex-col gap-4">
                            {/* Toggle */}
                            <div className="flex bg-[#0F172A] p-1 rounded-lg border border-slate-700 w-fit">
                                <button
                                    onClick={() => setChartView("roi")}
                                    className={`px-4 py-1.5 rounded text-xs font-pixel font-bold transition-all ${chartView === "roi" ? "bg-[#3B82F6] text-white shadow-lg" : "text-slate-400 hover:text-white"}`}
                                >
                                    ROI TREND
                                </button>
                                <button
                                    onClick={() => setChartView("rank")}
                                    className={`px-4 py-1.5 rounded text-xs font-pixel font-bold transition-all ${chartView === "rank" ? "bg-[#8B5CF6] text-white shadow-lg" : "text-slate-400 hover:text-white"}`}
                                >
                                    RANKING HISTORY
                                </button>
                            </div>

                            {/* Chart */}
                            <div className="flex-1 bg-[#0F172A] border border-slate-700 rounded-lg p-2 min-h-[200px]">
                                {loading ? (
                                    <div className="h-full flex items-center justify-center text-slate-500 font-pixel animate-pulse">LOADING ANALYTICS...</div>
                                ) : snapshots.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={snapshots}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                                            <XAxis
                                                dataKey="recordedAt"
                                                stroke="#475569"
                                                tick={{ fill: '#64748B', fontFamily: 'monospace', fontSize: 10 }}
                                                tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}
                                            />
                                            <YAxis
                                                stroke="#475569"
                                                tick={{ fill: '#64748B', fontFamily: 'monospace', fontSize: 10 }}
                                                domain={['auto', 'auto']}
                                            />
                                            <RechartsTooltip
                                                contentStyle={{ backgroundColor: '#0F172A', border: '1px solid #334155', color: '#fff', fontFamily: 'monospace' }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey={chartView === "roi" ? "totalBalance" : "rank"}
                                                stroke={chartView === "roi" ? "#3B82F6" : "#8B5CF6"}
                                                strokeWidth={2}
                                                dot={false}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-full flex items-center justify-center text-slate-500 font-pixel">NO HISTORICAL DATA RECORDED</div>
                                )}
                            </div>
                        </div>
                    </RetroCard>

                    {/* 2. Lottery Center (Swapped to Bottom) */}
                    <RetroCard variant="terminal" title="LOTTERY CENTER" icon={<Coins size={20} />} className="flex-1 min-h-[300px] border-amber-500/50">
                        <div className="h-full flex flex-col p-6">
                            {/* Winnings Section */}
                            <div className="flex items-center justify-between bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl mb-6">
                                <div>
                                    <h3 className="text-amber-500 font-pixel text-sm mb-1">UNCLAIMED WINNINGS</h3>
                                    <div className="text-3xl font-bold text-white font-pixel">
                                        ₩{localUnclaimedAmount.toLocaleString()}
                                    </div>
                                </div>
                                <Button
                                    disabled={localUnclaimedAmount === 0}
                                    onClick={handleClaim}
                                    className={`font-pixel font-bold px-6 py-4 text-lg ${localUnclaimedAmount > 0 ? 'bg-amber-500 hover:bg-amber-400 text-black animate-pulse' : 'bg-slate-800 text-slate-500'}`}
                                >
                                    CLAIM PRIZE
                                </Button>
                            </div>

                            {/* Ticket History Archive */}
                            <div className="flex-1 min-h-0 flex flex-col">
                                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-white/10">
                                    <Wallet size={16} className="text-slate-400" />
                                    <span className="text-sm font-pixel text-slate-400 tracking-wider">TICKET ARCHIVE</span>
                                </div>

                                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-2 max-h-[200px]">
                                    {myTickets.length === 0 ? (
                                        <div className="text-center text-slate-600 font-pixel py-8">NO TICKET HISTORY FOUND</div>
                                    ) : (
                                        myTickets.map((ticket, i) => (
                                            <div key={ticket.ticketId || i} className="flex items-center justify-between p-2 bg-slate-900/50 border border-slate-800 rounded hover:bg-slate-800 transition-colors">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded bg-slate-800 flex items-center justify-center text-amber-500 font-bold font-mono text-xs border border-amber-500/20">
                                                        #{ticket.roundNumber}
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-xs text-slate-400 font-mono">TICKET NO.</span>
                                                        <span className="text-sm font-bold text-white font-mono tracking-wider">{ticket.ticketNumber}</span>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col items-end">
                                                    <span className="text-[10px] text-slate-500">{new Date(ticket.purchaseTime).toLocaleDateString()}</span>
                                                    {ticket.isWinner ? (
                                                        <span className="text-xs font-bold text-green-400 font-pixel bg-green-900/30 px-2 py-0.5 rounded border border-green-500/30">WINNER</span>
                                                    ) : (
                                                        <span className="text-xs text-slate-600 font-pixel">MISS</span>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </RetroCard>
                </div>



            </div>



            {/* Bankruptcy Dialog */}
            <Dialog open={isBankruptcyOpen} onOpenChange={setIsBankruptcyOpen}>
                <DialogContent className="border-red-600 bg-[#1a0505] text-red-100 font-pixel">
                    <DialogHeader>
                        <DialogTitle className="text-3xl text-red-500 tracking-widest text-center">WARNING: SYSTEM RESET</DialogTitle>
                        <DialogDescription className="text-red-300/70 text-center text-lg">
                            This action is IRREVERSIBLE. All assets, money, and rankings will be wiped.
                            <br />
                            Are you sure you want to proceed?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="sm:justify-center gap-4 mt-4">
                        <Button variant="outline" onClick={() => setIsBankruptcyOpen(false)} className="border-red-800 text-red-500 hover:bg-red-900/20">ABORT</Button>
                        <Button variant="destructive" onClick={onBankruptcy} className="bg-red-600 hover:bg-red-700 text-black font-bold text-lg animate-pulse">CONFIRM WIPE</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Settings Dialog (Link Account & Edit Profile) */}
            <Dialog open={isEditProfileOpen} onOpenChange={setIsEditProfileOpen}>
                <DialogContent className="bg-[#0F172A] border-slate-700 text-slate-200">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold font-pixel text-white">USER SETTINGS</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-6 py-4">
                        {/* Link Account Section (Only if guest) */}
                        {user.id && user.id.toString().length > 10 && ( // Crude check for guest, ideally check role
                            <div className="bg-blue-900/20 p-4 rounded-lg border border-blue-500/30">
                                <h4 className="flex items-center gap-2 text-blue-400 font-bold mb-2">
                                    <Link size={16} /> Link Account
                                </h4>
                                <p className="text-sm text-slate-400 mb-3">Link your guest account to an email to save progress.</p>
                                <Button onClick={() => setIsLinkAccountOpen(true)} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-pixel">
                                    LINK NOW
                                </Button>
                            </div>
                        )}

                        {/* Edit Profile Section */}
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label>Current Password (Required)</Label>
                                <Input
                                    type="password"
                                    value={editCurrentPassword}
                                    onChange={(e) => setEditCurrentPassword(e.target.value)}
                                    placeholder="Enter current password to unlock"
                                    className="bg-slate-900 border-slate-700"
                                />
                            </div>
                            {!isEditUnlocked ? (
                                <Button onClick={handleUnlockEdit} className="w-full bg-slate-700 hover:bg-slate-600 text-white">
                                    UNLOCK EDITING
                                </Button>
                            ) : (
                                <>
                                    <div className="space-y-2">
                                        <Label>New Nickname</Label>
                                        <Input
                                            value={editNickname}
                                            onChange={(e) => setEditNickname(e.target.value)}
                                            className="bg-slate-900 border-slate-700"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>New Password</Label>
                                        <Input
                                            type="password"
                                            value={editNewPassword}
                                            onChange={(e) => setEditNewPassword(e.target.value)}
                                            className="bg-slate-900 border-slate-700"
                                            placeholder="Leave empty to keep current"
                                        />
                                    </div>
                                    <Button onClick={handleSaveProfile} className="w-full bg-green-600 hover:bg-green-500 text-white font-pixel">
                                        SAVE CHANGES
                                    </Button>
                                </>
                            )}
                        </div>

                        {/* Danger Zone */}
                        <div className="pt-6 border-t border-slate-700">
                            <h4 className="flex items-center gap-2 text-red-500 font-bold mb-4 font-pixel">
                                <AlertTriangle size={16} /> DANGER ZONE
                            </h4>
                            <Button
                                variant="destructive"
                                className="w-full bg-red-900/20 hover:bg-red-900/40 text-red-500 border border-red-900/50 font-pixel"
                                onClick={() => {
                                    setIsEditProfileOpen(false); // Close settings
                                    setIsBankruptcyOpen(true); // Open bankruptcy warning
                                }}
                            >
                                DECLARE BANKRUPTCY
                            </Button>
                        </div>
                    </div>

                </DialogContent>
            </Dialog>

            {/* Link Account Wizard Dialog */}
            <Dialog open={isLinkAccountOpen} onOpenChange={setIsLinkAccountOpen}>
                <DialogContent className="bg-[#0F172A] border-slate-700 text-slate-200">
                    <DialogHeader>
                        <DialogTitle className="font-pixel text-blue-400">LINK ACCOUNT WIZARD</DialogTitle>
                        <DialogDescription>
                            Step {linkStep === "email" ? "1/3" : linkStep === "verify" ? "2/3" : "3/3"}
                        </DialogDescription>
                    </DialogHeader>

                    {linkStep === "email" && (
                        <div className="space-y-4">
                            <Label>Email Address</Label>
                            <Input value={linkEmail} onChange={(e) => setLinkEmail(e.target.value)} placeholder="name@example.com" className="bg-slate-900 border-slate-700" />
                            <Button onClick={handleLinkAccount} className="w-full bg-blue-600 hover:bg-blue-500 font-pixel">SEND CODE</Button>
                        </div>
                    )}
                    {linkStep === "verify" && (
                        <div className="space-y-4">
                            <Label>Verification Code</Label>
                            <Input value={linkCode} onChange={(e) => setLinkCode(e.target.value)} placeholder="123456" className="bg-slate-900 border-slate-700" />
                            <Button onClick={handleLinkAccount} className="w-full bg-green-600 hover:bg-green-500 font-pixel">VERIFY</Button>
                        </div>
                    )}
                    {linkStep === "setup" && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label>Select Nickname</Label>
                                <Input value={linkNickname} onChange={(e) => setLinkNickname(e.target.value)} className="bg-slate-900 border-slate-700" />
                            </div>
                            <div className="space-y-2">
                                <Label>Set Password</Label>
                                <Input type="password" value={linkPassword} onChange={(e) => setLinkPassword(e.target.value)} className="bg-slate-900 border-slate-700" />
                            </div>
                            <Button onClick={handleLinkAccount} className="w-full bg-purple-600 hover:bg-purple-500 font-pixel">COMPLETE SETUP</Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

        </div >
    );
}
