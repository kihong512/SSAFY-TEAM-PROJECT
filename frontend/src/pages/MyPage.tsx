import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { format, subYears, parseISO, differenceInCalendarMonths, addMonths } from "date-fns";
import { checkPassword } from "../api/userApi";
import { useUser } from "../context/UserContext";
import { useMarket } from "../context/MarketContext";
import { fetchMySnapshots, type Snapshot } from "../api/snapshotApi";
import { CanvasStockChart } from "../components/CanvasStockChart";
import type { User } from "../types";
import { Button } from "../components/ui/button";
import { ArrowLeft, TrendingUp, AlertTriangle, Settings, Coins, Wallet, Link, Plus, MessageCircle, ChevronDown } from "lucide-react";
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
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/ui/tooltip";
import { lotteryApi, type LotteryMyTicket } from "../api/lotteryApi";

interface MyPageProps {
    user: User;
    onBankruptcy: () => void;
}

export function MyPage({ onBankruptcy }: MyPageProps) {
    const navigate = useNavigate();
    const { user, claimPrize, linkAccount, updateUserInfo, sendVerificationCode, verifyEmail, logout } = useUser();
    const { stocks, gameDate, initialCapital } = useMarket();

    const [chartView, setChartView] = useState<"roi" | "rank">("roi");
    const [portfolioView, setPortfolioView] = useState<"holdings" | "history">("holdings");
    const [isBankruptcyOpen, setIsBankruptcyOpen] = useState(false);
    const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
    const [isLinkAccountOpen, setIsLinkAccountOpen] = useState(false);

    // Lottery State
    const [localUnclaimedAmount, setLocalUnclaimedAmount] = useState(0);
    const [myTickets, setMyTickets] = useState<LotteryMyTicket[]>([]);
    const [currentLotteryRound, setCurrentLotteryRound] = useState<number | null>(null);

    const [linkEmail, setLinkEmail] = useState("");
    const [emailLocal, setEmailLocal] = useState("");
    const [emailDomain, setEmailDomain] = useState("");
    const [linkCode, setLinkCode] = useState("");
    const [linkNickname, setLinkNickname] = useState("");
    const [linkPassword, setLinkPassword] = useState("");
    const [linkStep, setLinkStep] = useState<"email" | "verify" | "setup">("email");

    const [editNickname, setEditNickname] = useState("");
    const [editCurrentPassword, setEditCurrentPassword] = useState("");
    const [editNewPassword, setEditNewPassword] = useState("");
    const [isEditUnlocked, setIsEditUnlocked] = useState(false);
    const [verificationCooldown, setVerificationCooldown] = useState(0);

    const [snapshots, setSnapshots] = useState<Snapshot[]>([]);

    const [loading, setLoading] = useState(true);

    // 이메일 인증 쿨다운 타이머
    useEffect(() => {
        if (verificationCooldown > 0) {
            const timer = setTimeout(() => setVerificationCooldown(verificationCooldown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [verificationCooldown]);

    // Pagination for lottery tickets
    const [ticketPage, setTicketPage] = useState(0);
    const TICKETS_PER_PAGE = 5;

    // Mobile Section Tabs
    const [activeTab, setActiveTab] = useState<"assets" | "analytics" | "lottery">("assets");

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

                // Get current round
                const currentRoundData = await lotteryApi.getCurrentRound();
                setCurrentLotteryRound(currentRoundData.roundNumber);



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
            const fullEmail = `${emailLocal}@${emailDomain}`;
            if (!emailLocal || !emailDomain) {
                alert("이메일을 모두 입력해주세요.");
                return;
            }
            // Update linkEmail state for consistency, though we use fullEmail variable for the API call immediately
            setLinkEmail(fullEmail);

            // 즉시 버튼 비활성화 (중복 클릭 방지)
            setVerificationCooldown(60);

            const success = await sendVerificationCode(fullEmail);
            if (success) {
                setLinkStep("verify");
            } else {
                // 실패 시 쿨다운 취소
                setVerificationCooldown(0);
            }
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

    const openLinkAccount = () => {
        setLinkStep("email");
        setLinkEmail("");
        setEmailLocal("");
        setEmailDomain("");
        setLinkCode("");
        setLinkNickname(user.nickname || "");
        setLinkPassword("");
        setIsLinkAccountOpen(true);
    };



    const handleUnlockEdit = async () => {
        if (!editCurrentPassword || editCurrentPassword.length === 0) {
            alert("비밀번호를 입력해주세요");
            return;
        }

        try {
            const isValid = await checkPassword(editCurrentPassword);
            if (isValid) {
                setIsEditUnlocked(true);
                setEditNickname(user.nickname);
            } else {
                alert("비밀번호가 일치하지 않습니다");
            }
        } catch (error) {
            console.error("Password check failed", error);
            alert("비밀번호 확인 중 오류가 발생했습니다");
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

    // Calculate stock portfolio value
    const stockPortfolioValue = user.portfolio.reduce((sum, item) => {
        const stock = getStock(item.stockId);
        return sum + (stock ? stock.price * item.quantity : 0);
    }, 0);

    // Calculate total assets: cash + stocks + unclaimed lottery winnings
    const totalAssets = user.balance + stockPortfolioValue + localUnclaimedAmount;

    // Chart Data Preparation
    const chartData = useMemo(() => {
        if (!snapshots) return [];

        const latestDate = (gameDate && !isNaN(gameDate.getTime())) ? gameDate : new Date();
        const oneYearAgo = subYears(latestDate, 1);

        // 1. Filter & Sort Raw Snapshots
        const rawData = snapshots
            .filter(s => {
                try {
                    const snapshotDate = parseISO(`${s.month}-01`);
                    if (isNaN(snapshotDate.getTime())) return false;

                    // Strict 1 year window filter
                    if (snapshotDate.getTime() < oneYearAgo.getTime()) return false;

                    // Rank filter
                    if (chartView === "rank" && (!s.rank || s.rank <= 0)) return false;

                    return true;
                } catch (e) {
                    return false;
                }
            })
            .map(s => {
                // Calculate ROI % if view is ROI, using user's individual initialBalance
                const userInitialBalance = user.initialBalance ?? initialCapital;
                const val = chartView === "roi"
                    ? ((s.totalAssets - userInitialBalance) / userInitialBalance) * 100
                    : -s.rank;

                return {
                    time: `${s.month}-01`,
                    value: val
                };
            })
            .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

        if (rawData.length === 0 && chartView === "rank") return [];

        // 2. Interpolate Gaps (Linear Interpolation)
        const filledData: { time: string; value: number }[] = [];

        for (let i = 0; i < rawData.length; i++) {
            const current = rawData[i];
            filledData.push(current);

            if (i < rawData.length - 1) {
                const next = rawData[i + 1];
                const currentDate = parseISO(current.time);
                const nextDate = parseISO(next.time);

                const monthDiff = differenceInCalendarMonths(nextDate, currentDate);

                if (monthDiff > 1) {
                    const valueDiff = next.value - current.value;
                    const stepValue = valueDiff / monthDiff;

                    for (let j = 1; j < monthDiff; j++) {
                        const interpolatedDate = addMonths(currentDate, j);
                        filledData.push({
                            time: format(interpolatedDate, 'yyyy-MM-dd'),
                            value: current.value + (stepValue * j)
                        });
                    }
                }
            }
        }

        // 3. Interpolate to Today (Current State)


        // Determine current value
        let currentValue = 0;
        if (chartView === "roi") {
            const userInitialBalance = user.initialBalance ?? initialCapital;
            currentValue = ((totalAssets - userInitialBalance) / userInitialBalance) * 100;
        } else {
            // Rank View
            currentValue = (user && user.rank && user.rank > 0) ? -user.rank : 0;
        }

        // Interpolation to "Today" removed.
        // Reason: Using the volatile "currentValue" (live price) to interpolate missing historical points (e.g., last month)
        // causes the "Past" points to fluctuate every time the stock price changes.
        // We now only show: [Stable History] ... [Live Today Point]. No fake points in between.

        // Always add current state (Today)
        if (chartView === "roi" || (chartView === "rank" && currentValue !== 0)) {
            filledData.push({
                time: format(latestDate, 'yyyy-MM-dd'),
                value: currentValue
            });
        }

        // Final sort to be safe
        return filledData.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

    }, [snapshots, gameDate, chartView, totalAssets, user]);

    // Use user's individual initialBalance (fallback to initialCapital if not set)
    const userInitialBalance = user.initialBalance ?? initialCapital;
    const totalProfit = totalAssets - userInitialBalance;
    const profitRate = userInitialBalance > 0 ? (totalProfit / userInitialBalance) * 100 : 0;


    return (
        <div className="flex flex-col h-full gap-4 pb-4 overflow-y-auto custom-scrollbar relative bg-slate-50">

            {/* Header: Back Button & Title & Balance & Actions */}
            <div className="flex flex-col xl:flex-row items-center justify-between w-full border-b border-slate-200 pb-2 px-4 gap-4 mt-2">

                {/* Mobile Row: Back & Actions */}
                <div className="flex xl:hidden items-center justify-between w-full">
                    <button
                        onClick={() => navigate("/")}
                        className="flex items-center justify-center w-9 h-8 rounded-lg bg-white border border-slate-200 shadow-sm text-slate-500 hover:text-blue-600 transition-all active:scale-95 cursor-pointer"
                    >
                        <ArrowLeft size={18} strokeWidth={2.5} />
                    </button>

                    <div className="flex gap-2">
                        {user.role === 'GUEST' && (
                            <button
                                className="flex items-center justify-center w-9 h-8 rounded-lg bg-white border border-blue-600 text-blue-600 shadow-sm cursor-pointer"
                                onClick={() => setIsLinkAccountOpen(true)}
                            >
                                <Link size={18} />
                            </button>
                        )}
                        <button
                            className="flex items-center justify-center w-9 h-8 rounded-lg bg-white border border-slate-200 text-slate-600 shadow-sm cursor-pointer"
                            onClick={() => setIsEditProfileOpen(true)}
                        >
                            <Settings size={18} />
                        </button>
                        <button
                            className="flex items-center justify-center w-9 h-8 rounded-lg bg-white border border-amber-300 text-amber-500 hover:text-amber-600 hover:border-amber-400 hover:bg-amber-50 shadow-sm cursor-pointer"
                            onClick={() => window.open("https://forms.gle/tyHL4H2R7tu1eLVc6", "_blank")}
                        >
                            <MessageCircle size={18} />
                        </button>
                        <button
                            className="flex items-center justify-center w-9 h-8 rounded-lg bg-white border border-red-200 text-red-500 shadow-sm cursor-pointer"
                            onClick={logout}
                        >
                            <ArrowLeft size={18} className="rotate-180" />
                        </button>
                    </div>
                </div>

                {/* Desktop Back Button */}
                <div className="hidden xl:flex flex-1 items-center justify-start gap-6">
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                onClick={() => navigate("/")}
                                className="flex items-center justify-center w-9 h-8 rounded-lg bg-white border border-slate-200 shadow-sm text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-all active:scale-95 cursor-pointer"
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
                    </Tooltip>
                    <span className="text-xl font-bold text-slate-800 tracking-tight">마이페이지</span>
                </div>

                {/* Balance Info Box & Desktop Actions */}
                <div className="flex flex-col xl:flex-row items-center gap-4 w-full xl:w-auto">
                    <div className="flex items-center border border-slate-200 rounded-lg p-1 w-full xl:w-auto bg-white/50 shadow-sm">
                        {/* Balance Info */}
                        <div className="flex flex-wrap w-full xl:w-auto items-center px-4 py-2 justify-center sm:justify-between gap-x-8 gap-y-2 whitespace-normal sm:whitespace-nowrap">
                            <div className="flex items-baseline gap-2">
                                <span className="text-[#333d4b] tracking-wider text-sm sm:text-lg font-semibold">총 자산:</span>
                                <span className="text-base sm:text-lg text-[#333d4b] font-bold tabular-nums">
                                    ₩ {Math.floor(totalAssets).toLocaleString()}
                                </span>
                            </div>
                            <div className="flex items-baseline gap-2">
                                <span className="text-[#333d4b] tracking-wider text-sm sm:text-lg font-semibold">수익률:</span>
                                <div className={`text-base sm:text-lg font-semibold ${profitRate > 0 ? 'text-red-600' : profitRate < 0 ? 'text-blue-600' : 'text-gray-600'} flex items-baseline gap-1 flex-wrap justify-center`}>
                                    <span>{totalProfit > 0 ? '+' : ''}₩{Math.floor(totalProfit).toLocaleString()}</span>
                                    <span className="text-xs sm:text-base opacity-80 font-bold">({profitRate.toFixed(1)}%)</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Desktop Actions */}
                    <div className="hidden xl:flex justify-end gap-2 pr-2">
                        {user.role === 'GUEST' && (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <button
                                        className="flex items-center justify-center w-9 h-8 rounded-lg bg-white border border-blue-600 text-blue-600 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-all shadow-sm cursor-pointer"
                                        onClick={openLinkAccount}
                                    >
                                        <Link size={18} />
                                    </button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom" className="bg-gray-900/95 backdrop-blur-md border-white/10">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-lg">🔗</span>
                                            <span className="text-[#FFD700] font-bold">계정 연동</span>
                                        </div>
                                        <span className="text-gray-300 text-xs pl-7">게스트 계정을 이메일로 연결하여<br />📋<span className="text-blue-300 font-bold">투자 성향 결과표</span>와 📦<span className="text-amber-300 font-bold">상품</span>을 받아가세요</span>
                                    </div>
                                </TooltipContent>
                            </Tooltip>
                        )}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    className="flex items-center justify-center w-9 h-8 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-800 hover:border-slate-300 hover:bg-slate-50 transition-all shadow-sm cursor-pointer"
                                    onClick={() => setIsEditProfileOpen(true)}
                                >
                                    <Settings size={18} />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="bg-gray-900/95 backdrop-blur-md border-white/10">
                                <div className="flex flex-col gap-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-lg">⚙️</span>
                                        <span className="text-[#FFD700] font-bold">계정 설정</span>
                                    </div>
                                    <span className="text-gray-300 text-[11px] pl-7">회원정보 수정 및 계정 초기화</span>
                                </div>
                            </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    className="flex items-center justify-center w-9 h-8 rounded-lg bg-white border border-amber-300 text-amber-500 hover:text-amber-600 hover:border-amber-400 hover:bg-amber-50 transition-all shadow-sm cursor-pointer"
                                    onClick={() => window.open("https://forms.gle/tyHL4H2R7tu1eLVc6", "_blank")}
                                >
                                    <MessageCircle size={18} />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="bg-gray-900/95 backdrop-blur-md border-white/10">
                                <div className="flex flex-col gap-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-lg">💬</span>
                                        <span className="text-[#FFD700] font-bold">문의사항</span>
                                    </div>
                                    <span className="text-gray-300 text-[11px] pl-7">버그 제보 및 건의사항</span>
                                </div>
                            </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    className="flex items-center justify-center w-9 h-8 rounded-lg bg-white border border-red-200 text-red-500 hover:text-red-600 hover:border-red-300 hover:bg-red-50 transition-all shadow-sm cursor-pointer"
                                    onClick={logout}
                                >
                                    <ArrowLeft size={18} className="rotate-180" />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="bg-gray-900/95 backdrop-blur-md border-white/10">
                                <div className="flex items-center gap-2">
                                    <span className="text-lg">🚪</span>
                                    <span className="text-white font-medium">로그아웃</span>
                                </div>
                            </TooltipContent>
                        </Tooltip>
                    </div>
                </div>
            </div>

            {/* Mobile Navigation Tabs */}
            <div className="lg:hidden flex p-2 gap-2 bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-30 shrink-0">
                <button
                    onClick={() => setActiveTab("assets")}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs transition-all ${activeTab === "assets"
                        ? "bg-[#3B82F6] text-white shadow-lg scale-[1.02]"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        }`}
                >
                    <Wallet size={16} /> 자산 및 활동
                </button>
                <button
                    onClick={() => setActiveTab("analytics")}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs transition-all ${activeTab === "analytics"
                        ? "bg-[#3B82F6] text-white shadow-lg scale-[1.02]"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        }`}
                >
                    <TrendingUp size={16} /> 계정 분석
                </button>
                <button
                    onClick={() => setActiveTab("lottery")}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs transition-all ${activeTab === "lottery"
                        ? "bg-[#3B82F6] text-white shadow-lg scale-[1.02]"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        }`}
                >
                    <Coins size={16} /> 복권 센터
                </button>
            </div>

            {/* Main Content Grid */}
            <div className="flex flex-col lg:flex-row gap-4 px-4 w-full max-w-[1440px] mx-auto">

                {/* Left Column: Asset Allocation & History */}
                <div className={`flex-1 w-full min-w-0 ${activeTab !== "assets" ? "hidden lg:block" : ""}`}>
                    <div className="bg-white rounded-xl border border-slate-200 flex flex-col h-[600px] lg:h-[690px]">
                        {/* Header with Tabs */}
                        <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100 bg-slate-50">
                            <div className="flex items-center gap-2">
                                <Wallet size={18} className="text-slate-600" />
                                <span className="text-sm font-semibold text-slate-700">자산 및 활동</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setPortfolioView("holdings")}
                                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${portfolioView === "holdings"
                                        ? "text-white bg-gradient-to-r from-[var(--color-primary-light)] to-[var(--color-primary)] shadow-[0_0_15px_var(--shadow-strong)] scale-105"
                                        : "text-[#314158] hover:text-slate-900 hover:bg-slate-200"
                                        }`}
                                >
                                    보유 자산
                                </button>
                                <button
                                    onClick={() => setPortfolioView("history")}
                                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${portfolioView === "history"
                                        ? "text-white bg-gradient-to-r from-[var(--color-primary-light)] to-[var(--color-primary)] shadow-[0_0_15px_var(--shadow-strong)] scale-105"
                                        : "text-[#314158] hover:text-slate-900 hover:bg-slate-200"
                                        }`}
                                >
                                    거래 내역
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col h-full">

                            {/* Content Area */}
                            <div className="p-4 flex-1">
                                {portfolioView === "holdings" ? (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-slate-50">
                                                <tr className="text-xs text-[#314158] font-semibold">
                                                    <th className="py-3 text-center">종목명</th>
                                                    <th className="py-3 text-center">수량</th>
                                                    <th className="py-3 text-center">평균 단가</th>
                                                    <th className="py-3 text-center">현재가</th>
                                                    <th className="py-3 text-center">평가 금액</th>
                                                    <th className="py-3 text-center">수익률</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {user.portfolio.map((item) => {
                                                    const stock = getStock(item.stockId);
                                                    if (!stock) return null;
                                                    const itemProfit = (stock.price - item.averagePrice) / item.averagePrice * 100;

                                                    return (
                                                        <tr
                                                            key={item.stockId}
                                                            className="group hover:bg-slate-50 transition-colors cursor-pointer"
                                                            onClick={() => navigate(`/stock/${stock.id}`)}
                                                        >
                                                            <td className="py-3">
                                                                <div className="flex items-center justify-center gap-3">
                                                                    <div className="flex flex-col">
                                                                        <span className="font-semibold text-[#314158]">{stock.logo} {stock.name}</span>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="py-3 text-center text-[#314158] font-medium">
                                                                {item.quantity.toLocaleString()}
                                                            </td>
                                                            <td className="py-3 text-center text-[#314158]">
                                                                {Math.floor(item.averagePrice).toLocaleString()}
                                                            </td>
                                                            <td className="py-3 text-center text-[#314158] font-medium">
                                                                {stock.price.toLocaleString()}
                                                            </td>
                                                            <td className="py-3 text-center text-[#314158] font-medium">
                                                                {(stock.price * item.quantity).toLocaleString()}
                                                            </td>
                                                            <td className={`py-3 text-center font-semibold ${itemProfit > 0 ? "text-red-600" : itemProfit < 0 ? "text-blue-600" : "text-slate-600"}`}>
                                                                {itemProfit > 0 ? "+" : ""}{itemProfit.toFixed(1)}%
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                                {/* Buy New Row */}
                                                <tr className="hover:bg-slate-100 transition-colors cursor-pointer border-t border-dashed border-slate-200" onClick={() => navigate("/")}>
                                                    <td colSpan={6} className="py-4 text-center text-[#314158] font-semibold tracking-wide hover:text-[#314158]">
                                                        <div className="flex items-center justify-center gap-2">
                                                            <Plus className="w-4 h-4" /> 새 자산 매수하기
                                                        </div>
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto max-h-[400px] custom-scrollbar">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-slate-50 sticky top-0">
                                                <tr className="text-xs text-[#314158] font-semibold">
                                                    <th className="py-3 text-center">시간</th>
                                                    <th className="py-3 text-center">자산</th>
                                                    <th className="py-3 text-center">구분</th>
                                                    <th className="py-3 text-center">가격</th>
                                                    <th className="py-3 text-center">수량</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {(!user.transactions || user.transactions.length === 0) ? (
                                                    <tr>
                                                        <td colSpan={5} className="py-8 text-center text-slate-400 font-medium">
                                                            기록된 거래 내역이 없습니다
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    user.transactions.map((tx) => (
                                                        <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                                                            <td className="py-2 text-center text-[#314158] font-medium">
                                                                {new Date(tx.timestamp).toLocaleString(undefined, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                            </td>
                                                            <td className="py-2 text-center text-[#314158] font-semibold">
                                                                {tx.stockName}
                                                            </td>
                                                            <td className="py-2 text-center">
                                                                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${tx.type === 'buy'
                                                                    ? 'bg-blue-100 text-blue-700'
                                                                    : 'bg-red-100 text-red-700'
                                                                    }`}>
                                                                    {tx.type === 'buy' ? '매수' : '매도'}
                                                                </span>
                                                            </td>
                                                            <td className="py-2 text-center text-[#314158] font-semibold">
                                                                ₩{tx.price.toLocaleString()}
                                                            </td>
                                                            <td className="py-2 text-center text-[#314158] font-semibold">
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
                    </div>
                </div>

                {/* Right Column: Analytics & Lottery */}
                <div className="w-full lg:w-[450px] space-y-4 flex flex-col">

                    {/* 1. Account Analytics */}
                    <div className={`bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[315px] ${activeTab !== "analytics" ? "hidden lg:flex" : ""}`}>
                        {/* Header with Tabs */}
                        <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100 bg-slate-50">
                            <div className="flex items-center gap-2">
                                <TrendingUp size={18} className="text-slate-600" />
                                <span className="text-sm font-semibold text-slate-700">계정 분석</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setChartView("roi")}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${chartView === "roi" ? "text-white bg-gradient-to-r from-[var(--color-primary-light)] to-[var(--color-primary)] shadow-[0_0_15px_var(--shadow-strong)] scale-105" : "text-[#314158] hover:text-slate-900 hover:bg-slate-200"}`}
                                >
                                    수익률 추이
                                </button>
                                <button
                                    onClick={() => setChartView("rank")}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${chartView === "rank" ? "text-white bg-gradient-to-r from-[var(--color-primary-light)] to-[var(--color-primary)] shadow-[0_0_15px_var(--shadow-strong)] scale-105" : "text-[#314158] hover:text-slate-900 hover:bg-slate-200"}`}
                                >
                                    순위 기록
                                </button>
                            </div>
                        </div>

                        <div className="p-4 h-full flex flex-col gap-4">
                            <div className="flex-1 bg-white border border-slate-200 rounded-lg min-h-[180px] overflow-hidden p-4 relative group">
                                {loading ? (
                                    <div className="h-full flex items-center justify-center text-slate-400 font-medium animate-pulse">분석 중...</div>
                                ) : (
                                    <div className="w-full h-full">
                                        {/* chartData useMemo */}
                                        {/* Assuming `useMemo`, `subYears`, `parseISO`, `format` are imported */}
                                        {/* This block should be placed within the component's scope, before the return statement */}
                                        {/* For the purpose of this edit, I'm placing it here as a placeholder for where it would logically go */}
                                        {/* In a real React component, this would be at the top level of the functional component */}
                                        {/* For example: const chartData = useMemo(() => { ... }, [dependencies]); */}
                                        {/* Since I don't have the full component context, I'll just show the resulting `CanvasStockChart` usage */}
                                        <CanvasStockChart
                                            data={chartData}
                                            currentPrice={chartView === "roi" ? ((totalAssets - userInitialBalance) / userInitialBalance * 100) : undefined}
                                            color={chartView === "rank" ? "#9333ea" : undefined}
                                            tooltipLabel={chartView === "rank" ? "순위" : "수익률"}
                                            valueFormatter={chartView === "rank"
                                                ? (val) => {
                                                    // Rank View: Absolute integer + "위"
                                                    if (Math.abs(val - Math.round(val)) > 0.05) return "";
                                                    return `${Math.abs(Math.round(val))}위`;
                                                }
                                                : (val) => {
                                                    // ROI View: ROI% with sign
                                                    const sign = val > 0 ? "+" : "";
                                                    return `${sign}${val.toFixed(2)}%`;
                                                }
                                            }
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* 2. Lottery Center */}
                    <div className={`bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[360px] ${activeTab !== "lottery" ? "hidden lg:flex" : ""}`}>
                        {/* Header */}
                        <div className="flex items-center gap-2 px-4 py-2 border-b border-slate-100">
                            <Coins size={18} className="text-amber-600" />
                            <span className="text-sm font-semibold text-slate-700">복권 센터</span>
                        </div>

                        <div className="h-full flex flex-col p-2">
                            {/* Winnings Section */}
                            <div className={`rounded-xl mb-2 overflow-hidden transition-all duration-300 ${localUnclaimedAmount > 0
                                ? 'bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 shadow-[0_8px_20px_rgba(251,191,36,0.6)] border-2 border-amber-300'
                                : 'bg-slate-100 border border-slate-200'}`}>
                                <div className="px-4 py-1 flex flex-col gap-2">
                                    {/* Prize Label */}
                                    <div className="flex items-center justify-center gap-2">
                                        <Coins size={18} className={localUnclaimedAmount > 0 ? "text-white" : "text-slate-400"} />
                                        <span className={`text-xs font-bold uppercase tracking-wide ${localUnclaimedAmount > 0 ? 'text-white' : 'text-slate-500'}`}>
                                            미수령 상금
                                        </span>
                                    </div>

                                    {/* Prize Amount - Centered */}
                                    <div className={`text-center text-2xl font-bold tabular-nums ${localUnclaimedAmount > 0 ? 'text-white drop-shadow-lg' : 'text-slate-600'}`}>
                                        ₩{localUnclaimedAmount.toLocaleString()}
                                    </div>

                                    {/* Claim Button */}
                                    <button
                                        disabled={localUnclaimedAmount === 0}
                                        onClick={handleClaim}
                                        className={`w-full py-2 px-4 rounded-lg font-bold text-xs uppercase tracking-wide transition-all ${localUnclaimedAmount > 0
                                            ? 'bg-white text-amber-600 hover:bg-amber-50 shadow-md hover:shadow-xl hover:scale-105 active:scale-95 cursor-pointer'
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                            }`}
                                    >
                                        {localUnclaimedAmount > 0 ? '💰 지금 수령하기' : '수령할 상금 없음'}
                                    </button>
                                </div>
                            </div>

                            {/* Ticket History Archive */}
                            <div className="flex-1 min-h-0 flex flex-col">
                                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-100">
                                    <Wallet size={16} className="text-slate-500" />
                                    <span className="text-sm font-semibold text-slate-600">티켓 기록</span>
                                </div>

                                <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-2">
                                    {myTickets.length === 0 ? (
                                        <div className="text-center text-slate-400 font-medium py-2">티켓 기록이 없습니다</div>
                                    ) : (() => {
                                        // Group tickets by round
                                        const roundGroups = Object.entries(
                                            myTickets.reduce((acc, ticket) => {
                                                const roundKey = ticket.roundNumber;
                                                if (!acc[roundKey]) {
                                                    acc[roundKey] = {
                                                        roundNumber: ticket.roundNumber,
                                                        count: 0,
                                                        winners: 0,
                                                        latestTime: ticket.purchaseTime
                                                    };
                                                }
                                                acc[roundKey].count += 1;
                                                if (ticket.isWinner) acc[roundKey].winners += 1;
                                                if (new Date(ticket.purchaseTime) > new Date(acc[roundKey].latestTime)) {
                                                    acc[roundKey].latestTime = ticket.purchaseTime;
                                                }
                                                return acc;
                                            }, {} as Record<number, { roundNumber: number; count: number; winners: number; latestTime: string }>)
                                        ).sort((a, b) => b[1].roundNumber - a[1].roundNumber).map(([_, data]) => data);

                                        // Separate current round and winning rounds
                                        const currentRoundData = roundGroups.find(r => r.roundNumber === currentLotteryRound);
                                        const winningRounds = roundGroups.filter(r => r.winners > 0);

                                        const totalPages = Math.ceil(winningRounds.length / TICKETS_PER_PAGE);
                                        const startIdx = ticketPage * TICKETS_PER_PAGE;
                                        const endIdx = startIdx + TICKETS_PER_PAGE;
                                        const currentPageWinners = winningRounds.slice(startIdx, endIdx);

                                        return (
                                            <>
                                                {/* Current Round (if exists) */}
                                                {currentRoundData && (
                                                    <div className="p-1.5 bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-lg">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-sm shadow-sm">
                                                                    #{currentRoundData.roundNumber}
                                                                </div>
                                                                <div className="flex flex-col">
                                                                    <span className="text-xs text-amber-700 font-bold uppercase">진행중</span>
                                                                    <span className="text-base font-bold text-amber-900">{currentRoundData.count}장 구매</span>
                                                                </div>
                                                            </div>
                                                            <div className="px-3 py-1 bg-amber-500 text-white text-xs font-bold rounded-full shadow-sm">
                                                                LIVE
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Winning Rounds Only */}
                                                {winningRounds.length > 0 && (
                                                    <>
                                                        <div className="border-t border-slate-200 pt-2 mt-1">
                                                            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">당첨 기록</span>
                                                        </div>
                                                        {currentPageWinners.map((roundData) => (
                                                            <div key={roundData.roundNumber} className="flex items-center justify-between p-2 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-colors">
                                                                <div className="flex items-center gap-3">
                                                                    <div className="w-8 h-8 rounded bg-white flex items-center justify-center text-green-700 font-bold text-xs border border-green-300 shadow-sm">
                                                                        #{roundData.roundNumber}
                                                                    </div>
                                                                    <div className="flex flex-col">
                                                                        <span className="text-xs text-green-600 font-medium">구매 매수</span>
                                                                        <span className="text-sm font-bold text-green-900">{roundData.count}장</span>
                                                                    </div>
                                                                </div>
                                                                <div className="flex flex-col items-end gap-1">
                                                                    <span className="text-xs font-bold text-green-700 bg-green-200 px-2 py-0.5 rounded">
                                                                        🎉 당첨 {roundData.winners}건
                                                                    </span>
                                                                    <span className="text-[10px] text-green-600">{new Date(roundData.latestTime).toLocaleDateString()}</span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                        {totalPages > 1 && (
                                                            <div className="flex items-center justify-center gap-2 pt-2">
                                                                <button
                                                                    onClick={() => setTicketPage(Math.max(0, ticketPage - 1))}
                                                                    disabled={ticketPage === 0}
                                                                    className="px-3 py-1 text-xs font-semibold rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700"
                                                                >
                                                                    이전
                                                                </button>
                                                                <span className="text-xs text-slate-500">
                                                                    {ticketPage + 1} / {totalPages}
                                                                </span>
                                                                <button
                                                                    onClick={() => setTicketPage(Math.min(totalPages - 1, ticketPage + 1))}
                                                                    disabled={ticketPage >= totalPages - 1}
                                                                    className="px-3 py-1 text-xs font-semibold rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700"
                                                                >
                                                                    다음
                                                                </button>
                                                            </div>
                                                        )}
                                                    </>
                                                )}

                                                {/* Empty State for No Wins */}
                                                {winningRounds.length === 0 && !currentRoundData && (
                                                    <div className="text-center text-slate-400 font-medium py-4 text-xs">
                                                        당첨 기록이 없습니다
                                                    </div>
                                                )}
                                            </>
                                        );
                                    })()}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>



            </div>



            {/* Bankruptcy Dialog */}
            <Dialog open={isBankruptcyOpen} onOpenChange={setIsBankruptcyOpen}>
                <DialogContent className="border-red-300 bg-white text-slate-900">
                    <DialogHeader>
                        <DialogTitle className="text-2xl text-red-600 font-bold text-center">경고: 회원 탈퇴 (파산 선언)</DialogTitle>
                        <DialogDescription className="text-slate-600 text-center">
                            이 작업은 되돌릴 수 없습니다. 모든 자산, 거래 내역, 업적이 <strong>영구 삭제</strong>되며 복구할 수 없습니다.
                            <br /><br />
                            정말로 파산 신고를 하고 탈퇴하시겠습니까?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="sm:justify-center gap-4 mt-4">
                        <Button variant="outline" onClick={() => setIsBankruptcyOpen(false)} className="border-slate-300 text-slate-700 hover:bg-slate-100">취소</Button>
                        <Button variant="destructive" onClick={onBankruptcy} className="bg-red-600 hover:bg-red-700 text-white font-semibold">파산 신고 및 탈퇴</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Settings Dialog (Link Account & Edit Profile) */}
            <Dialog open={isEditProfileOpen} onOpenChange={(open) => {
                setIsEditProfileOpen(open);
                if (!open) {
                    // Reset state when dialog closes
                    setIsEditUnlocked(false);
                    setEditCurrentPassword("");
                    setEditNewPassword("");
                    setEditNickname(user.nickname); // Reset nickname to current user nickname
                }
            }}>
                <DialogContent className="bg-white border-slate-200 text-slate-900">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold text-slate-900">사용자 설정</DialogTitle>
                        <DialogDescription className="text-slate-500 sr-only">
                            내 정보를 수정하거나 계정을 관리합니다.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6 py-4">
                        {/* Edit Profile Section - Hidden for GUESTS */}
                        {user.role !== 'GUEST' && (
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label>현재 비밀번호 (필수)</Label>
                                    <Input
                                        type="password"
                                        value={editCurrentPassword}
                                        onChange={(e) => setEditCurrentPassword(e.target.value)}
                                        placeholder="현재 비밀번호를 입력하세요"
                                        className="bg-white border-slate-300"
                                    />
                                </div>
                                {!isEditUnlocked ? (
                                    <Button onClick={handleUnlockEdit} className="w-full bg-slate-600 hover:bg-slate-700 text-white font-semibold">
                                        수정 잠금 해제
                                    </Button>
                                ) : (
                                    <>
                                        <div className="space-y-2">
                                            <Label>새 닉네임</Label>
                                            <Input
                                                value={editNickname}
                                                onChange={(e) => setEditNickname(e.target.value)}
                                                className="bg-white border-slate-300"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>새 비밀번호</Label>
                                            <Input
                                                type="password"
                                                value={editNewPassword}
                                                onChange={(e) => setEditNewPassword(e.target.value)}
                                                className="bg-white border-slate-300"
                                                placeholder="비워두면 기존 비밀번호 유지"
                                            />
                                        </div>
                                        <Button onClick={handleSaveProfile} className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold">
                                            변경사항 저장
                                        </Button>
                                    </>
                                )}
                            </div>
                        )}

                        {/* Guest Message */}
                        {user.role === 'GUEST' && (
                            <div className="bg-amber-50 p-4 rounded-lg border border-amber-200 text-sm text-amber-800">
                                <div className="flex items-center gap-2 font-bold mb-1">
                                    <AlertTriangle size={16} />
                                    <span>게스트 계정 안내</span>
                                </div>
                                <p>게스트 계정은 회원정보를 수정할 수 없습니다.<br />정식 계정으로 연동하여 더 많은 기능을 사용해보세요!</p>
                            </div>
                        )}

                        {/* Danger Zone - Visible to ALL */}
                        <div className="pt-6 border-t border-slate-200">
                            <h4 className="flex items-center gap-2 text-red-600 font-semibold mb-4">
                                <AlertTriangle size={16} /> 위험 구역
                            </h4>
                            <Button
                                variant="destructive"
                                className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-semibold"
                                onClick={() => {
                                    setIsEditProfileOpen(false); // Close settings
                                    setIsBankruptcyOpen(true); // Open bankruptcy warning
                                }}
                            >
                                파산 선언
                            </Button>
                        </div>
                    </div>

                </DialogContent>
            </Dialog>


            {/* Link Account Wizard Dialog */}
            <Dialog open={isLinkAccountOpen} onOpenChange={(open) => {
                // 닫으려고 할 때 (open === false)
                if (!open) {
                    // 2단계 또는 3단계 진행 중이면 경고창 띄우기
                    if (linkStep === "verify" || linkStep === "setup") {
                        const confirmed = window.confirm(
                            "계정 연동을 중단하시겠습니까?\n" +
                            "진행 중인 인증 내역이 초기화됩니다.\n" +
                            (linkStep === "verify" 
                                ? "이메일 인증을 다시 처음부터 진행해야 합니다." 
                                : "인증 코드를 다시 받아야 합니다.")
                        );
                        
                        // 사용자가 취소를 선택하면 다이얼로그를 닫지 않음
                        if (!confirmed) {
                            return;
                        }
                    }
                    
                    // Reset state when dialog closes
                    setLinkStep("email");
                    setLinkEmail("");
                    setEmailLocal("");
                    setEmailDomain("");
                    setLinkCode("");
                    setLinkNickname(user.nickname || "");
                    setLinkPassword("");
                }
                
                setIsLinkAccountOpen(open);
            }}>
                <DialogContent className="bg-white border-slate-200 text-slate-900">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold text-[#333d4b]">계정 연동</DialogTitle>
                        <DialogDescription className="text-slate-500">
                            {linkStep === "email" ? "1/3 단계" : linkStep === "verify" ? "2/3 단계" : "3/3 단계"}
                        </DialogDescription>
                    </DialogHeader>

                    {linkStep === "email" && (
                        <div className="space-y-4">
                            <Label className="text-sm font-semibold text-slate-700">이메일 주소</Label>
                            <div className="flex items-center gap-2">
                                <Input
                                    value={emailLocal}
                                    onChange={(e) => setEmailLocal(e.target.value)}
                                    placeholder="아이디"
                                    className="bg-white border-slate-200 focus:border-blue-500 text-slate-900 flex-1"
                                />
                                <span className="text-slate-500 font-bold">@</span>
                                <div className="flex-1 relative">
                                    <Input
                                        value={emailDomain}
                                        onChange={(e) => setEmailDomain(e.target.value)}
                                        placeholder="도메인 입력"
                                        className="bg-white border-slate-200 focus:border-blue-500 text-slate-900 w-full"
                                    />
                                    <select
                                        className="absolute top-0 right-0 h-full w-8 opacity-0 cursor-pointer"
                                        onChange={(e) => {
                                            if (e.target.value === "direct") {
                                                setEmailDomain("");
                                            } else {
                                                setEmailDomain(e.target.value);
                                            }
                                        }}
                                        value={["naver.com", "gmail.com", "daum.net", "hanmail.net", "kakao.com", "icloud.com"].includes(emailDomain) ? emailDomain : "direct"}
                                    >
                                        <option value="direct">직접 입력</option>
                                        <option value="naver.com">naver.com</option>
                                        <option value="gmail.com">gmail.com</option>
                                        <option value="daum.net">daum.net</option>
                                        <option value="hanmail.net">hanmail.net</option>
                                        <option value="kakao.com">kakao.com</option>
                                        <option value="icloud.com">icloud.com</option>
                                    </select>
                                    {/* Custom Dropdown Chevron */}
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                                        <ChevronDown size={16} strokeWidth={5} />
                                    </div>
                                </div>
                            </div>
                            <Button
                                onClick={handleLinkAccount}
                                disabled={verificationCooldown > 0}
                                className={`w-full font-semibold transition-all ${verificationCooldown > 0
                                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                                    : 'bg-blue-600 hover:bg-blue-500 text-white cursor-pointer'
                                    }`}
                            >
                                {verificationCooldown > 0
                                    ? `${verificationCooldown}초 후 재전송 가능`
                                    : '인증 코드 전송'
                                }
                            </Button>
                        </div>
                    )}
                    {linkStep === "verify" && (
                        <div className="space-y-4">
                            <Label className="text-sm font-semibold text-slate-700">인증 코드</Label>
                            <Input
                                value={linkCode}
                                onChange={(e) => setLinkCode(e.target.value)}
                                placeholder="123456"
                                className="bg-white border-slate-200 focus:border-green-500 text-slate-900"
                            />
                            <Button
                                onClick={handleLinkAccount}
                                className="w-full bg-green-600 hover:bg-green-500 text-white font-semibold cursor-pointer"
                            >
                                인증 확인
                            </Button>
                        </div>
                    )}
                    {linkStep === "setup" && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-slate-700">닉네임</Label>
                                <Input
                                    value={linkNickname}
                                    onChange={(e) => setLinkNickname(e.target.value)}
                                    className="bg-white border-slate-200 focus:border-purple-500 text-slate-900"
                                    placeholder="닉네임을 입력하세요"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-slate-700">비밀번호</Label>
                                <Input
                                    type="password"
                                    value={linkPassword}
                                    onChange={(e) => setLinkPassword(e.target.value)}
                                    className="bg-white border-slate-200 focus:border-purple-500 text-slate-900"
                                    placeholder="비밀번호를 입력하세요"
                                />
                            </div>
                            <Button
                                onClick={handleLinkAccount}
                                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
                            >
                                설정 완료
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

        </div >
    );
}
