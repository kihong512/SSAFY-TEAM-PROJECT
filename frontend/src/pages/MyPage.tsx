import { useState, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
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
    const location = useLocation();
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
    const [lotteryTab, setLotteryTab] = useState<'center' | 'history'>('center');


    const [linkEmail, setLinkEmail] = useState("");
    const [emailLocal, setEmailLocal] = useState("");
    const [emailDomain, setEmailDomain] = useState("");
    const [linkCode, setLinkCode] = useState("");
    const [linkNickname, setLinkNickname] = useState("");
    const [linkPassword, setLinkPassword] = useState("");
    const [linkStep, setLinkStep] = useState<"privacy" | "email" | "verify" | "setup">("privacy");
    const [privacyAgreed, setPrivacyAgreed] = useState(false);

    const [editNickname, setEditNickname] = useState("");
    const [editCurrentPassword, setEditCurrentPassword] = useState("");
    const [editNewPassword, setEditNewPassword] = useState("");
    const [editNewPasswordConfirm, setEditNewPasswordConfirm] = useState(""); // [Added] State for password confirmation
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



    // Mobile Section Tabs - Initialize from navigation state
    const [activeTab, setActiveTab] = useState<"assets" | "analytics" | "lottery">(() => {
        const state = location.state as { activeTab?: string } | null;
        return (state?.activeTab as "assets" | "analytics" | "lottery") || "assets";
    });

    // 닉네임 변경 시 state 동기화 (게임 일수 변경 등으로 user 객체가 바뀌어도 닉네임이 그대로면 실행되지 않음)
    useEffect(() => {
        if (user.nickname) {
            setEditNickname(user.nickname);
            setLinkNickname(user.nickname);
        }
    }, [user.nickname]);

    useEffect(() => {
        if (!user.id) return;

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
                // History & Unclaimed Calculation
                const ticketsData = await lotteryApi.getMyTickets();
                setMyTickets(ticketsData.tickets);

                // Calculate unclaimed amount from tickets
                const unclaimedTotal = ticketsData.tickets
                    .filter(t => t.rank > 0 && !t.isClaimed)
                    .reduce((sum, t) => sum + t.prizeAmount, 0);

                setLocalUnclaimedAmount(unclaimedTotal);
            } catch (error) {
                console.error("Failed to load lottery data", error);
            }
        };

        loadSnapshots();
        loadLotteryData();
    }, [user.id]);

    const getStock = (id: string) => stocks.find(s => s.id === id);

    const handleClaim = async () => {
        if (localUnclaimedAmount > 0) {
            await claimPrize();
            setLocalUnclaimedAmount(0);
        }
    };

    const handleLinkAccount = async () => {
        if (linkStep === "privacy") {
            if (!privacyAgreed) {
                alert("개인정보처리방침에 동의해주세요.");
                return;
            }
            setLinkStep("email");
        } else if (linkStep === "email") {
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
            if (linkNickname.length < 2 || linkNickname.length > 10) {
                alert("닉네임은 2자 이상 10자 이하여야 합니다.");
                return;
            }
            const success = await linkAccount({
                loginId: linkEmail,
                password: linkPassword,
                nickname: linkNickname,
                email: linkEmail
            });
            if (success) setIsLinkAccountOpen(false);
        }
    };

    const openLinkAccount = () => {
        setLinkStep("privacy");
        setPrivacyAgreed(false);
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
        if (editNickname.length < 2 || editNickname.length > 10) {
            alert("닉네임은 2자 이상 10자 이하여야 합니다.");
            return;
        }

        // [Validation] Check if passwords match
        if (editNewPassword && editNewPassword !== editNewPasswordConfirm) {
            alert("새 비밀번호가 일치하지 않습니다.");
            return;
        }

        const success = await updateUserInfo({
            nickname: editNickname,
            password: editNewPassword
        });
        if (success) {
            setIsEditProfileOpen(false);
            setIsEditUnlocked(false);
            setEditCurrentPassword("");
            setEditNewPassword("");
            setEditNewPasswordConfirm(""); // [Reset]
            setEditNickname(user.nickname);
        }
    };

    // Calculate stock portfolio value
    const stockPortfolioValue = user.portfolio.reduce((sum, item) => {
        const stock = getStock(item.stockId);
        return sum + (stock ? stock.price * item.quantity : 0);
    }, 0);

    // [Changed] Exclude unclaimed lottery winnings from total assets
    // Unclaimed winnings are displayed separately in the lottery section
    const totalAssets = user.balance + stockPortfolioValue;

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

    // [Changed] Use backend-calculated ROI (excludes lottery winnings)
    const profitRate = user.roi ?? 0;

    // [Changed] Calculate profit amount based on ROI percentage (excludes lottery winnings)
    const totalProfit = (profitRate / 100) * userInitialBalance;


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
                            onClick={() => window.open("https://forms.gle/uiRdEAWjzRbja9gq7", "_blank")}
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
                </div>

                {user.role === 'GUEST' && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                className="relative overflow-hidden group flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl shadow-lg hover:shadow-blue-500/30 hover:scale-[1.02] transition-all duration-300 mx-4"
                                onClick={openLinkAccount}
                            >
                                <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out"></div>
                                <div className="p-1.5 bg-white/20 rounded-lg">
                                    <Link size={20} className="text-white" />
                                </div>
                                <div className="flex flex-col items-start leading-none">
                                    <span className="text-[10px] text-blue-100 font-medium mb-0.5">데이터를 안전하게 보관하세요</span>
                                    <span className="text-base font-bold tracking-tight">계정 연동하기</span>
                                </div>
                            </button>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="bg-gray-900/95 backdrop-blur-md border-white/10">
                            <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                    <span className="text-lg">🔗</span>
                                    <span className="text-sm text-[#FFD700] font-bold">계정 연동</span>
                                </div>
                                <span className="text-gray-300 text-xs">게스트 계정을 이메일로 연결하여<br />📋<span className="text-blue-300 font-bold">투자 성향 결과표</span>와 📦<span className="text-amber-300 font-bold">상품</span>을 받아가세요</span>
                            </div>
                        </TooltipContent>
                    </Tooltip>
                )}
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
                    <div className="hidden xl:flex justify-end gap-3 pr-2">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    className="flex items-center gap-2 px-3 py-3.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-800 hover:border-slate-300 hover:bg-slate-50 transition-all shadow-sm cursor-pointer"
                                    onClick={() => setIsEditProfileOpen(true)}
                                >
                                    <Settings size={20} />
                                    <span className="text-base font-bold">계정 설정</span>
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="bg-gray-900/95 backdrop-blur-md border-white/10">
                                <span className="text-gray-300 font-bold text-[12px]">회원정보 수정 및 계정 초기화</span>
                            </TooltipContent>
                        </Tooltip>

                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    className="flex items-center gap-2 px-3 py-3.5 rounded-lg bg-white border border-amber-300 text-amber-600 hover:text-amber-700 hover:border-amber-400 hover:bg-amber-50 transition-all shadow-sm cursor-pointer"
                                    onClick={() => window.open("https://forms.gle/uiRdEAWjzRbja9gq7", "_blank")}
                                >
                                    <MessageCircle size={20} />
                                    <span className="text-base font-bold">문의사항</span>
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="bg-gray-900/95 backdrop-blur-md border-white/10">
                                <span className="text-gray-300 font-bold text-[12px]">버그 제보 및 건의사항</span>
                            </TooltipContent>
                        </Tooltip>

                        <button
                            className="flex items-center gap-2 px-3 py-3.5 rounded-lg bg-white border border-red-200 text-red-600 hover:text-red-700 hover:border-red-300 hover:bg-red-50 transition-all shadow-sm cursor-pointer"
                            onClick={logout}
                        >
                            <ArrowLeft size={20} className="rotate-180" />
                            <span className="text-base font-bold">로그아웃</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Navigation Tabs */}
            <div className="lg:hidden flex p-2 gap-2 bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-30 shrink-0" >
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
            <div className="flex flex-col lg:flex-row gap-4 px-4 w-full max-w-[1440px] mx-auto" >

                {/* Left Column: Asset Allocation & History */}
                <div className={`flex-1 w-full min-w-0 ${activeTab !== "assets" ? "hidden lg:block" : ""}`
                }>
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
                                                                {tx.stockName || getStock(tx.stockId)?.name}
                                                            </td>
                                                            <td className="py-2 text-center">
                                                                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${tx.type === 'BUY' ? 'bg-blue-100 text-blue-700' :
                                                                    tx.type === 'REWARD' ? 'bg-purple-100 text-purple-700' :
                                                                        'bg-red-100 text-red-700'
                                                                    }`}>
                                                                    {tx.type === 'BUY' ? '매수' : tx.type === 'REWARD' ? '보상' : '매도'}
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
                </div >

                {/* Right Column: Analytics & Lottery */}
                <div className="w-full lg:w-[450px] space-y-4 flex flex-col" >

                    {/* 1. Account Analytics */}
                    <div className={`bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[315px] ${activeTab !== "analytics" ? "hidden lg:flex" : ""}`}>
                        {/* Header with Tabs */}
                        <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100 bg-slate-50" >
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
                        </div >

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
                    </div >

                    {/* 2. Lottery Center */}
                    <div className={`bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[360px] ${activeTab !== "lottery" ? "hidden lg:flex" : ""}`}>
                        {/* Tab Header */}
                        <div className="flex items-center px-4 pt-3 border-b border-slate-100 gap-4" >
                            <button
                                onClick={() => setLotteryTab('center')}
                                className={`pb-2 text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 ${lotteryTab === 'center'
                                    ? "border-amber-500 text-slate-800"
                                    : "border-transparent text-slate-400 hover:text-slate-600"
                                    }`}
                            >
                                <Coins size={16} className={lotteryTab === 'center' ? "text-amber-500" : "text-slate-400"} />
                                복권 센터
                            </button>
                            <button
                                onClick={() => setLotteryTab('history')}
                                className={`pb-2 text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 ${lotteryTab === 'history'
                                    ? "border-amber-500 text-slate-800"
                                    : "border-transparent text-slate-400 hover:text-slate-600"
                                    }`}
                            >
                                <Wallet size={16} className={lotteryTab === 'history' ? "text-amber-500" : "text-slate-400"} />
                                복권 기록
                            </button>
                        </div >

                        <div className="flex-1 min-h-0 flex flex-col p-4">
                            {/* Winnings Section (Tab: center) */}
                            {lotteryTab === 'center' && (
                                <div className="flex flex-col h-full items-center justify-center animate-in fade-in duration-300">
                                    <div className={`w-full max-w-sm rounded-xl overflow-hidden transition-all duration-300 ${localUnclaimedAmount > 0
                                        ? 'bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 shadow-[0_8px_20px_rgba(251,191,36,0.6)] border-2 border-amber-300'
                                        : 'bg-slate-100 border border-slate-200'}`}>
                                        <div className="px-6 py-6 flex flex-col gap-4">
                                            {/* Prize Label */}
                                            <div className="flex items-center justify-center gap-2">
                                                <Coins size={24} className={localUnclaimedAmount > 0 ? "text-white" : "text-slate-400"} />
                                                <span className={`text-sm font-bold uppercase tracking-wide ${localUnclaimedAmount > 0 ? 'text-white' : 'text-slate-500'}`}>
                                                    미수령 상금
                                                </span>
                                            </div>

                                            {/* Prize Amount - Centered */}
                                            <div className={`text-center text-3xl font-bold tabular-nums py-2 ${localUnclaimedAmount > 0 ? 'text-white drop-shadow-lg' : 'text-slate-600'}`}>
                                                ₩{localUnclaimedAmount.toLocaleString()}
                                            </div>

                                            {/* Claim Button */}
                                            <button
                                                disabled={localUnclaimedAmount === 0}
                                                onClick={handleClaim}
                                                className={`w-full py-3 px-4 rounded-lg font-bold text-sm uppercase tracking-wide transition-all ${localUnclaimedAmount > 0
                                                    ? 'bg-white text-amber-600 hover:bg-amber-50 shadow-md hover:shadow-xl hover:scale-105 active:scale-95 cursor-pointer'
                                                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                                    }`}
                                            >
                                                {localUnclaimedAmount > 0 ? '💰 지금 수령하기' : '수령할 상금 없음'}
                                            </button>
                                        </div>
                                    </div>
                                    {localUnclaimedAmount === 0 && (
                                        <p className="mt-4 text-xs text-slate-400">당첨된 복권이 있으면 여기에 표시됩니다.</p>
                                    )}
                                </div>
                            )}

                            {/* Ticket History Archive (Tab: history) */}
                            {lotteryTab === 'history' && (
                                <div className="flex-1 min-h-0 flex flex-col animate-in fade-in duration-300">
                                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-2">
                                        {myTickets.length === 0 ? (
                                            <div className="h-full flex items-center justify-center text-slate-400 text-sm font-medium">
                                                구매한 티켓 기록이 없습니다
                                            </div>
                                        ) : (
                                            myTickets.map((ticket) => (
                                                <div key={ticket.ticketId} className="bg-slate-50 rounded-lg p-3 border border-slate-100 flex items-center justify-between hover:border-amber-200 transition-colors">
                                                    <div className="flex flex-1 gap-1 flex-col">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs font-bold text-slate-500">
                                                                {new Date(ticket.purchaseTime).toLocaleString(undefined, {
                                                                    year: 'numeric',
                                                                    month: 'numeric',
                                                                    day: 'numeric',
                                                                    hour: '2-digit',
                                                                    minute: '2-digit',
                                                                    second: '2-digit'
                                                                })}
                                                            </span>
                                                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${ticket.rank > 0
                                                                ? "bg-amber-100 text-amber-600"
                                                                : "bg-slate-200 text-slate-500"
                                                                }`}>
                                                                {ticket.rank > 0 ? `${ticket.rank}등` : "낙첨"}
                                                            </span>
                                                        </div>
                                                        <div className="flex gap-1.5 mt-1">
                                                            {ticket.userNumbers.map((num, idx) => (
                                                                <span key={idx} className={`w-6 h-6 flex items-center justify-center rounded-full text-[11px] font-bold shadow-sm ${ticket.winningNumbers.includes(num)
                                                                    ? "bg-amber-500 text-white"
                                                                    : "bg-white border border-slate-200 text-slate-600"
                                                                    }`}>
                                                                    {num}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                    {ticket.rank > 0 && (
                                                        <div className="text-right pl-2">
                                                            <span className="block text-[10px] text-slate-400">당첨금</span>
                                                            <span className="text-sm font-bold text-amber-600">₩{ticket.prizeAmount.toLocaleString()}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div >
                </div >
            </div >









            {/* Bankruptcy Dialog */}
            < Dialog open={isBankruptcyOpen} onOpenChange={setIsBankruptcyOpen} >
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
            </Dialog >

            {/* Settings Dialog (Link Account & Edit Profile) */}
            < Dialog open={isEditProfileOpen} onOpenChange={(open) => {
                setIsEditProfileOpen(open);
                if (!open) {
                    // Reset state when dialog closes
                    setIsEditUnlocked(false);
                    setEditCurrentPassword("");
                    setEditNewPassword("");
                    setEditNewPasswordConfirm(""); // [Reset]
                    setEditNickname(user.nickname); // Reset nickname to current user nickname
                }
            }
            }>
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
                                {!isEditUnlocked ? (
                                    <>
                                        <div className="space-y-2">
                                            <Label>현재 비밀번호 (필수)</Label>
                                            <Input
                                                type="password"
                                                value={editCurrentPassword}
                                                onChange={(e) => setEditCurrentPassword(e.target.value)}
                                                placeholder="현재 비밀번호를 입력하세요"
                                                className="bg-white border-slate-300"
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleUnlockEdit();
                                                }}
                                            />
                                        </div>
                                        <Button onClick={handleUnlockEdit} className="w-full bg-slate-600 hover:bg-slate-700 text-white font-semibold">
                                            수정 잠금 해제
                                        </Button>
                                    </>
                                ) : ( // Unlocked View
                                    <>
                                        <div className="space-y-2">
                                            <Label>새 닉네임</Label>
                                            <Input
                                                value={editNickname}
                                                onChange={(e) => setEditNickname(e.target.value)}
                                                className="bg-white border-slate-300"
                                                maxLength={10} // [UI Restriction] 10 chars max
                                                placeholder="최대 10자"
                                            />
                                            <p className="text-xs text-slate-400 text-right">{editNickname.length}/10</p>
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
                                        <div className="space-y-2">
                                            <Label>새 비밀번호 확인</Label>
                                            <Input
                                                type="password"
                                                value={editNewPasswordConfirm}
                                                onChange={(e) => setEditNewPasswordConfirm(e.target.value)}
                                                className={`bg-white border-slate-300 ${editNewPassword && editNewPasswordConfirm && editNewPassword !== editNewPasswordConfirm ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                                                placeholder="새 비밀번호를 다시 입력하세요"
                                            />
                                            {editNewPassword && editNewPasswordConfirm && editNewPassword !== editNewPasswordConfirm && (
                                                <p className="text-xs text-red-500 font-bold">비밀번호가 일치하지 않습니다.</p>
                                            )}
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
                    setLinkStep("privacy");
                    setPrivacyAgreed(false);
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
                            {linkStep === "privacy" ? "1/4 단계" : linkStep === "email" ? "2/4 단계" : linkStep === "verify" ? "3/4 단계" : "4/4 단계"}
                        </DialogDescription>
                    </DialogHeader>

                    {linkStep === "privacy" && (
                        <div className="space-y-4">
                            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                                <details className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                                    <summary className="px-4 py-3 cursor-pointer hover:bg-slate-50 font-bold text-slate-900 text-center">
                                        📋 개인정보처리방침 전문 보기
                                    </summary>
                                    <div className="px-4 py-4 border-t border-slate-100 text-slate-700 leading-relaxed max-h-[400px] overflow-y-auto custom-scrollbar text-xs space-y-3">
                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제1조 (목적)</h4>
                                            <p>라고할때살걸(이하 '회사'라고 함)는 회사가 제공하고자 하는 서비스(이하 '회사 서비스')를 이용하는 개인(이하 '이용자' 또는 '개인')의 정보(이하 '개인정보')를 보호하기 위해, 개인정보보호법, 정보통신망 이용촉진 및 정보보호 등에 관한 법률(이하 '정보통신망법') 등 관련 법령을 준수하고, 서비스 이용자의 개인정보 보호 관련한 고충을 신속하고 원활하게 처리할 수 있도록 하기 위하여 다음과 같이 개인정보처리방침(이하 '본 방침')을 수립합니다.</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제2조 (개인정보 처리의 원칙)</h4>
                                            <p>개인정보 관련 법령 및 본 방침에 따라 회사는 이용자의 개인정보를 수집할 수 있으며 수집된 개인정보는 개인의 동의가 있는 경우에 한해 제3자에게 제공될 수 있습니다. 단, 법령의 규정 등에 의해 적법하게 강제되는 경우 회사는 수집한 이용자의 개인정보를 사전에 개인의 동의 없이 제3자에게 제공할 수도 있습니다.</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제3조 (본 방침의 공개)</h4>
                                            <p>1. 회사는 이용자가 언제든지 쉽게 본 방침을 확인할 수 있도록 회사 홈페이지 첫 화면 또는 첫 화면과의 연결 화면을 통해 본 방침을 공개하고 있습니다.</p>
                                            <p>2. 회사는 제1항에 따라 본 방침을 공개하는 경우 글자 크기, 색상 등을 활용하여 이용자가 본 방침을 쉽게 확인할 수 있도록 합니다.</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제4조 (본 방침의 변경)</h4>
                                            <p>1. 본 방침은 개인정보 관련 법령, 지침, 고시 또는 정부나 회사 서비스의 정책이나 내용의 변경에 따라 개정될 수 있습니다.</p>
                                            <p>2. 회사는 제1항에 따라 본 방침을 개정하는 경우 다음 각 호 하나 이상의 방법으로 공지합니다.</p>
                                            <p className="ml-4">가. 회사가 운영하는 인터넷 홈페이지의 첫 화면의 공지사항란 또는 별도의 창을 통하여 공지하는 방법</p>
                                            <p className="ml-4">나. 서면·모사전송·전자우편 또는 이와 비슷한 방법으로 이용자에게 공지하는 방법</p>
                                            <p>3. 회사는 제2항의 공지는 본 방침 개정의 시행일로부터 최소 7일 이전에 공지합니다. 다만, 이용자 권리의 중요한 변경이 있을 경우에는 최소 30일 전에 공지합니다.</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제5조 (회원가입을 위한 정보)</h4>
                                            <p>회사는 이용자의 회사 서비스에 대한 회원가입을 위하여 다음과 같은 정보를 수집합니다.</p>
                                            <p>1. 필수 수집 정보: 이메일 주소</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제6조 (개인정보 수집 방법)</h4>
                                            <p>회사는 다음과 같은 방법으로 이용자의 개인정보를 수집합니다.</p>
                                            <p>1. 이용자가 회사의 홈페이지에 자신의 개인정보를 입력하는 방식</p>
                                            <p>2. 어플리케이션 등 회사가 제공하는 홈페이지 외의 서비스를 통해 이용자가 자신의 개인정보를 입력하는 방식</p>
                                            <p>3. 이용자가 회사가 발송한 이메일을 수신받아 이메일 인증을 받는 방식</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제7조 (개인정보의 이용)</h4>
                                            <p>회사는 개인정보를 다음 각 호의 경우에 이용합니다.</p>
                                            <p>1. 공지사항의 전달 등 회사 운영에 필요한 경우</p>
                                            <p>2. 이용 문의에 대한 회신, 불만의 처리 등 이용자에 대한 서비스 개선을 위한 경우</p>
                                            <p>3. 회사의 서비스를 제공하기 위한 경우</p>
                                            <p>4. 법령 및 회사 약관을 위반하는 회원에 대한 이용 제한 조치, 부정 이용 행위를 포함하여 서비스의 원활한 운영에 지장을 주는 행위에 대한 방지 및 제재를 위한 경우</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제8조 (개인정보의 보유 및 이용 기간)</h4>
                                            <p>1. 회사는 이용자의 개인정보에 대해 개인정보의 수집·이용 목적 달성을 위한 기간 동안 개인정보를 보유 및 이용합니다.</p>
                                            <p>2. 전항에도 불구하고 회사는 내부 방침에 의해 서비스 부정 이용 기록은 부정 가입 및 이용 방지를 위하여 회원 탈퇴 시점으로부터 최대 1년간 보관합니다.</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제9조 (법령에 따른 개인정보의 보유 및 이용 기간)</h4>
                                            <p>회사는 관계 법령에 따라 다음과 같이 개인정보를 보유 및 이용합니다.</p>
                                            <p>1. 전자상거래 등에서의 소비자 보호에 관한 법률에 따른 보유정보 및 보유기간</p>
                                            <p className="ml-4">가. 계약 또는 청약철회 등에 관한 기록: 5년</p>
                                            <p className="ml-4">나. 대금 결제 및 재화 등의 공급에 관한 기록: 5년</p>
                                            <p className="ml-4">다. 소비자의 불만 또는 분쟁 처리에 관한 기록: 3년</p>
                                            <p className="ml-4">라. 표시•광고에 관한 기록: 6개월</p>
                                            <p>2. 통신비밀보호법에 따른 보유정보 및 보유기간</p>
                                            <p className="ml-4">가. 웹사이트 로그 기록 자료: 3개월</p>
                                            <p>3. 전자금융거래법에 따른 보유정보 및 보유기간</p>
                                            <p className="ml-4">가. 전자금융 거래에 관한 기록: 5년</p>
                                            <p>4. 위치정보의 보호 및 이용 등에 관한 법률</p>
                                            <p className="ml-4">가. 개인위치정보에 관한 기록: 6개월</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제10조 (개인정보의 파기 원칙)</h4>
                                            <p>회사는 원칙적으로 이용자의 개인정보 처리 목적의 달성, 보유·이용 기간의 경과 등 개인정보가 필요하지 않을 경우에는 해당 정보를 지체 없이 파기합니다.</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제11조 (개인정보 파기 절차)</h4>
                                            <p>1. 이용자가 회원가입 등을 위해 입력한 정보는 개인정보 처리 목적이 달성된 후 별도의 DB로 옮겨져(종이의 경우 별도의 서류함) 내부 방침 및 기타 관련 법령에 의한 정보보호 사유에 따라(보유 및 이용 기간 참조) 일정 기간 저장된 후 파기되어집니다.</p>
                                            <p>2. 회사는 파기 사유가 발생한 개인정보를 개인정보보호 책임자의 승인 절차를 거쳐 파기합니다.</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제12조 (개인정보 파기 방법)</h4>
                                            <p>회사는 전자적 파일 형태로 저장된 개인정보는 기록을 재생할 수 없는 기술적 방법을 사용하여 삭제하며, 종이로 출력된 개인정보는 분쇄기로 분쇄하거나 소각 등을 통하여 파기합니다.</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제13조 (광고성 정보의 전송 조치)</h4>
                                            <p>1. 회사는 전자적 전송매체를 이용하여 영리목적의 광고성 정보를 전송하는 경우 이용자의 명시적인 사전 동의를 받습니다. 다만, 다음 각 호 어느 하나에 해당하는 경우에는 사전 동의를 받지 않습니다</p>
                                            <p className="ml-4">가. 회사가 재화 등의 거래관계를 통하여 수신자로부터 직접 연락처를 수집한 경우, 거래가 종료된 날로부터 6개월 이내에 회사가 처리하고 수신자와 거래한 것과 동종의 재화 등에 대한 영리목적의 광고성 정보를 전송하려는 경우</p>
                                            <p className="ml-4">나. 「방문판매 등에 관한 법률」에 따른 전화권유판매자가 육성으로 수신자에게 개인정보의 수집출처를 고지하고 전화권유를 하는 경우</p>
                                            <p>2. 회사는 전항에도 불구하고 수신자가 수신거부의사를 표시하거나 사전 동의를 철회한 경우에는 영리목적의 광고성 정보를 전송하지 않으며 수신거부 및 수신동의 철회에 대한 처리 결과를 알립니다.</p>
                                            <p>3. 회사는 오후 9시부터 그다음 날 오전 8시까지의 시간에 전자적 전송매체를 이용하여 영리목적의 광고성 정보를 전송하는 경우에는 제1항에도 불구하고 그 수신자로부터 별도의 사전 동의를 받습니다.</p>
                                            <p>4. 회사는 전자적 전송매체를 이용하여 영리목적의 광고성 정보를 전송하는 경우 다음의 사항 등을 광고성 정보에 구체적으로 밝힙니다.</p>
                                            <p className="ml-4">가. 회사명 및 연락처</p>
                                            <p className="ml-4">나. 수신거부 또는 수신동의의 철회 의사표시에 관한 사항의 표시</p>
                                            <p>5. 회사는 전자적 전송매체를 이용하여 영리목적의 광고성 정보를 전송하는 경우 다음 각 호의 어느 하나에 해당하는 조치를 하지 않습니다.</p>
                                            <p className="ml-4">가. 광고성 정보 수신자의 수신거부 또는 수신동의의 철회를 회피·방해하는 조치</p>
                                            <p className="ml-4">나. 숫자·부호 또는 문자를 조합하여 전화번호·전자우편주소 등 수신자의 연락처를 자동으로 만들어내는 조치</p>
                                            <p className="ml-4">다. 영리목적의 광고성 정보를 전송할 목적으로 전화번호 또는 전자우편주소를 자동으로 등록하는 조치</p>
                                            <p className="ml-4">라. 광고성 정보 전송자의 신원이나 광고 전송 출처를 감추기 위한 각종 조치</p>
                                            <p className="ml-4">마. 영리목적의 광고성 정보를 전송할 목적으로 수신자를 기망하여 회신을 유도하는 각종 조치</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제14조 (아동의 개인정보 보호)</h4>
                                            <p>1. 회사는 만 14세 미만 아동의 개인정보 보호를 위하여 만 14세 이상의 이용자에 한하여 회원가입을 허용합니다.</p>
                                            <p>2. 제1항에도 불구하고 회사는 이용자가 만 14세 미만의 아동일 경우에는, 그 아동의 법정대리인으로부터 그 아동의 개인정보 수집, 이용, 제공 등의 동의를 그 아동의 법정대리인으로부터 받습니다.</p>
                                            <p>3. 제2항의 경우 회사는 그 법정대리인의 이름, 생년월일, 성별, 중복가입 확인정보(ID), 휴대폰 번호 등을 추가로 수집합니다.</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제15조 (이용자의 의무)</h4>
                                            <p>1. 이용자는 자신의 개인정보를 최신의 상태로 유지해야 하며, 이용자의 부정확한 정보 입력으로 발생하는 문제의 책임은 이용자 자신에게 있습니다.</p>
                                            <p>2. 타인의 개인정보를 도용한 회원가입의 경우 이용자 자격을 상실하거나 관련 개인정보보호 법령에 의해 처벌받을 수 있습니다.</p>
                                            <p>3. 이용자는 전자우편주소, 비밀번호 등에 대한 보안을 유지할 책임이 있으며 제3자에게 이를 양도하거나 대여할 수 없습니다.</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제16조 (개인정보 자동 수집 장치의 설치·운영 및 거부에 관한 사항)</h4>
                                            <p>1. 회사는 이용자에게 개별적인 맞춤서비스를 제공하기 위해 이용 정보를 저장하고 수시로 불러오는 개인정보 자동 수집장치(이하 '쿠키')를 사용합니다. 쿠키는 웹사이트를 운영하는데 이용되는 서버(http)가 이용자의 웹브라우저(PC 및 모바일을 포함)에게 보내는 소량의 정보이며 이용자의 저장공간에 저장되기도 합니다.</p>
                                            <p>2. 이용자는 쿠키 설치에 대한 선택권을 가지고 있습니다. 따라서 이용자는 웹브라우저에서 옵션을 설정함으로써 모든 쿠키를 허용하거나, 쿠키가 저장될 때마다 확인을 거치거나, 아니면 모든 쿠키의 저장을 거부할 수도 있습니다.</p>
                                            <p>3. 다만, 쿠키의 저장을 거부할 경우에는 로그인이 필요한 회사의 일부 서비스는 이용에 어려움이 있을 수 있습니다.</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제17조 (쿠키 설치 허용 지정 방법)</h4>
                                            <p>웹브라우저 옵션 설정을 통해 쿠키 허용, 쿠키 차단 등의 설정을 할 수 있습니다.</p>
                                            <p>1. Edge: 웹브라우저 우측 상단의 설정 메뉴 &gt; 쿠키 및 사이트 권한 &gt; 쿠키 및 사이트 데이터 관리 및 삭제</p>
                                            <p>2. Chrome: 웹브라우저 우측 상단의 설정 메뉴 &gt; 개인정보 및 보안 &gt; 쿠키 및 기타 사이트 데이터</p>
                                            <p>3. Whale: 웹브라우저 우측 상단의 설정 메뉴 &gt; 개인정보 보호 &gt; 쿠키 및 기타 사이트 데이터</p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-2">제18조 (권익 침해에 대한 구제 방법)</h4>
                                            <p>1. 정보주체는 개인정보 침해로 인한 구제를 받기 위하여 개인정보분쟁조정위원회, 한국인터넷진흥원 개인정보침해신고센터 등에 분쟁해결이나 상담 등을 신청할 수 있습니다. 이 밖에 기타 개인정보침해의 신고, 상담에 대하여는 아래의 기관에 문의하시기 바랍니다.</p>
                                            <p className="ml-4">가. 개인정보분쟁조정위원회: (국번없이) 1833-6972 (www.kopico.go.kr)</p>
                                            <p className="ml-4">나. 개인정보침해신고센터: (국번없이) 118 (privacy.kisa.or.kr)</p>
                                            <p className="ml-4">다. 대검찰청: (국번없이) 1301 (www.spo.go.kr)</p>
                                            <p className="ml-4">라. 경찰청: (국번없이) 182 (ecrm.cyber.go.kr)</p>
                                            <p>2. 회사는 정보주체의 개인정보 자기결정권을 보장하고, 개인정보 침해로 인한 상담 및 피해 구제를 위해 노력하고 있으며, 신고나 상담이 필요한 경우 제1항의 담당부서로 연락해주시기 바랍니다.</p>
                                            <p>3. 개인정보 보호법 제35조(개인정보의 열람), 제36조(개인정보의 정정·삭제), 제37조(개인정보의 처리정지 등)의 규정에 의한 요구에 대하여 공공기관의 장이 행한 처분 또는 부작위로 인하여 권리 또는 이익의 침해를 받은 자는 행정심판법이 정하는 바에 따라 행정심판을 청구할 수 있습니다.</p>
                                            <p className="ml-4">가. 중앙행정심판위원회: (국번없이) 110 (www.simpan.go.kr)</p>
                                        </div>

                                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-4">
                                            <h4 className="font-bold text-blue-900 mb-1">부칙</h4>
                                            <p className="text-blue-800">제1조 본 방침은 2026.02.04.부터 시행됩니다</p>
                                        </div>
                                    </div>
                                </details>
                            </div>

                            <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                                <input
                                    type="checkbox"
                                    id="privacy-agree"
                                    checked={privacyAgreed}
                                    onChange={(e) => setPrivacyAgreed(e.target.checked)}
                                    className="mt-1 w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
                                />
                                <label htmlFor="privacy-agree" className="text-sm text-slate-700 cursor-pointer select-none">
                                    <span className="font-bold text-slate-900">개인정보처리방침</span>을 읽었으며, 이에 동의합니다.
                                </label>
                            </div>

                            <Button
                                onClick={handleLinkAccount}
                                disabled={!privacyAgreed}
                                className={`w-full font-semibold transition-all ${privacyAgreed
                                    ? 'bg-blue-600 hover:bg-blue-500 text-white cursor-pointer'
                                    : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                                    }`}
                            >
                                다음 단계로
                            </Button>
                        </div>
                    )}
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

        </div>
    );
}
