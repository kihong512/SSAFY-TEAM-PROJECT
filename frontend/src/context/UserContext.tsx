import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from 'react';
import type { User, NewsItem } from '../types';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { guestLogin, getMyInfo, updateProfile, withdrawUser } from '../api/userApi';
import { sendVerificationCode, verifyEmail, upgradeAccount, login as loginWithCredentials } from '../api/authApi';
import { buyStock, sellStock, fetchTradeHistory } from '../api/tradeApi';
import { fetchMyHoldings } from '../api/holdingApi';
import { fetchRecentNews } from '../api/newsApi';
import { lotteryApi } from '../api/lotteryApi';
import { toast } from 'sonner';

// Default User for fallback
const GUEST_USER: User = {
    id: 0,
    nickname: "Guest",
    role: "GUEST",
    totalBalance: 10000000,
    balance: 10000000,
    initialBalance: 10000000, // 기본 초기 자금
    rank: 0,
    class: 'BRONZE',
    level: 1,
    xp: 0,
    maxXp: 100,
    lotteryWinnings: 0,
    totalWinningsReceived: 0,
    roi: 0,
    portfolio: [],
    transactions: [],
    bankruptcyCount: 0
};

interface UserContextType {
    user: User;
    isLoggedIn: boolean;
    login: (nickname: string) => Promise<void>;
    loginWithEmail: (loginId: string, password: string) => Promise<boolean>;
    linkAccount: (data: { loginId: string; password: string; nickname: string }) => Promise<boolean>;
    updateUserInfo: (data: { nickname?: string; password?: string }) => Promise<boolean>;
    sendVerificationCode: (email: string) => Promise<boolean>;
    verifyEmail: (email: string, code: string) => Promise<boolean>;
    trade: (stockId: string, stockName: string, quantity: number, isBuy: boolean, price: number) => Promise<void>;
    bankruptcy: () => void;
    buyLottery: (count: number, price: number) => Promise<boolean>;
    claimPrize: () => void;
    news: NewsItem[];
    stompClient: Client | null;
    isWsConnected: boolean;
    refreshUser: () => Promise<void>;
    logout: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
    console.log("🎯 UserProvider 초기화 시작");

    const [user, setUser] = useState<User>(() => {
        const saved = localStorage.getItem('user_local');
        return saved ? JSON.parse(saved) : GUEST_USER;
    });
    const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
        // 토큰 유효성 검사 및 정리
        const token = localStorage.getItem('auth_token');
        const legacyToken = localStorage.getItem('token');

        // Legacy token 정리
        if (legacyToken) {
            localStorage.removeItem('token');
        }

        // 토큰이 없으면 로그아웃 상태
        if (!token) {
            localStorage.removeItem('user_local');
            return false;
        }

        return true;
    });

    console.log("🎯 UserProvider 상태:", { isLoggedIn, nickname: user.nickname });

    // News State (WebSocket)
    const [news, setNews] = useState<NewsItem[]>(() => {
        // 🔄 Load from localStorage on init
        const cached = localStorage.getItem('cached_news');
        if (cached) {
            try {
                return JSON.parse(cached);
            } catch (e) {
                console.error('Failed to parse cached news', e);
                return [];
            }
        }
        return [];
    });
    const stompClientRef = useRef<Client | null>(null);
    const [isWsConnected, setIsWsConnected] = useState(false);
    const isLoadingNewsRef = useRef(false); // 뉴스 로딩 중복 방지

    // Persist local changes
    useEffect(() => {
        if (isLoggedIn) {
            localStorage.setItem('user_local', JSON.stringify(user));
        }
    }, [user, isLoggedIn]);

    // Refresh user data from backend
    const refreshUser = async () => {
        const token = localStorage.getItem('auth_token');
        if (token) {
            try {
                const fetchedUser = await getMyInfo(token);
                setUser(prev => ({
                    ...prev,
                    id: fetchedUser.id,
                    nickname: fetchedUser.nickname,
                    role: fetchedUser.role,
                    totalBalance: fetchedUser.totalBalance || prev.totalBalance,
                    balance: fetchedUser.totalBalance || prev.balance,
                    initialBalance: fetchedUser.initialBalance ?? prev.initialBalance, // 유저별 초기 자금 유지
                    roi: fetchedUser.roi,
                    rank: fetchedUser.rank,
                    isStreaming: fetchedUser.isStreaming,
                    token: token
                }));

                // Fetch holdings
                const holdings = await fetchMyHoldings();

                // Fetch trade history
                const trades = await fetchTradeHistory();
                const transactions = trades.map(t => ({
                    id: t.id.toString(),
                    stockId: '', // Backend history doesn't provide assetId currently, but we show stockName
                    stockName: t.assetName,
                    type: t.type.toLowerCase() as 'buy' | 'sell',
                    quantity: t.quantity,
                    price: t.price,
                    timestamp: t.createdAt
                })).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

                setUser(prev => ({
                    ...prev,
                    portfolio: holdings.holdings.map(h => ({
                        stockId: h.assetId.toString(),
                        quantity: h.quantity,
                        averagePrice: h.averagePrice
                    })),
                    transactions: transactions
                }));
            } catch (err: any) {
                console.error("Failed to refresh user info", err);

                // ✅ Auto-logout on invalid token (401/403)
                if (err.response && (err.response.status === 401 || err.response.status === 403)) {
                    console.warn('⚠️ Invalid token detected, clearing...');
                    localStorage.removeItem('auth_token');
                    setUser(GUEST_USER);
                    setIsLoggedIn(false);
                }
            }
        }
    };

    // Initial Fetch (if token exists)
    useEffect(() => {
        if (isLoggedIn) {
            refreshUser();
        }

        // Load initial recent news (for both logged in and guest users)
        const loadInitialNews = async () => {
            if (isLoadingNewsRef.current) {
                console.log("⚠️ 이미 뉴스 로딩 중, 스킵");
                return;
            }

            // 📰 If cached news exists, use it (already loaded in useState)
            const cached = localStorage.getItem('cached_news');
            if (cached) {
                console.log("📰 Using cached news");
                return;
            }

            isLoadingNewsRef.current = true;
            console.log("📰 Loading initial news from REST API...");

            try {
                const recentNews = await fetchRecentNews(7);
                console.log("✅ Loaded", recentNews.length, "news items");
                setNews(recentNews);
                // 💾 Save to localStorage
                localStorage.setItem('cached_news', JSON.stringify(recentNews));
            } catch (error) {
                console.error("❌ Failed to load news:", error);
            } finally {
                isLoadingNewsRef.current = false;
            }
        };
        loadInitialNews();
    }, [isLoggedIn]);

    // WebSocket Connection
    useEffect(() => {
        console.log("🔌 WebSocket useEffect 실행됨, isLoggedIn:", isLoggedIn);


        console.log("✅ WebSocket 연결 시도 중...");
        const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:8080/ws/ragohaltte';
        console.log("🌐 WebSocket URL:", WS_URL);
        const socketFactory = () => new SockJS(WS_URL);

        const client = new Client({
            webSocketFactory: socketFactory,
            reconnectDelay: 5000,
            onConnect: () => {
                console.log("✅ WebSocket Connected!");
                setIsWsConnected(true);

                // Subscribe to News (Public)
                client.subscribe('/topic/news', (message) => {
                    try {
                        console.log("📰 뉴스 원본 수신:", message.body);

                        const newsData = JSON.parse(message.body);
                        console.log("📰 파싱된 뉴스:", newsData);

                        const newItem: NewsItem = {
                            id: newsData.newsId?.toString() || newsData.id?.toString() || Date.now().toString(),
                            headline: newsData.title || newsData.headline || newsData.content || "Breaking News",
                            timestamp: newsData.marketDate || "Just now",
                            isNew: true,
                            receivedAt: Date.now(),
                            assetId: newsData.assetId,
                            sector: newsData.sector
                        };

                        // 중복 체크 (같은 ID가 이미 있으면 추가하지 않음)
                        setNews(prev => {
                            const exists = prev.some(item => item.id === newItem.id);
                            if (exists) {
                                console.log("⚠️ 중복 뉴스 스킵:", newItem.id);
                                return prev;
                            }
                            const updated = [newItem, ...prev].slice(0, 50);
                            // 💾 Save to localStorage
                            localStorage.setItem('cached_news', JSON.stringify(updated));
                            return updated;
                        });
                        console.log("✅ 뉴스 추가됨:", newItem);
                    } catch (e) {
                        console.error("❌ 뉴스 파싱 실패:", e, message.body);
                    }
                });
            },
            onStompError: (frame) => {
                console.error('Broker reported error: ' + frame.headers['message']);
            },
        });

        client.activate();
        stompClientRef.current = client;

        return () => {
            console.log("Disconnecting WebSocket...");
            client.deactivate();
            setIsWsConnected(false);
        }
    }, [isLoggedIn]);

    // Real-time ROI Updates (WebSocket)
    useEffect(() => {
        const client = stompClientRef.current;
        if (!client || !client.connected || !user.id) return;

        console.log("💰 Subscribing to real-time ROI updates for user:", user.id);

        const subscription = client.subscribe(`/user/queue/info`, (message) => {
            try {
                const updatedUser = JSON.parse(message.body);
                console.log("🔄 Real-time ROI update received:", updatedUser);

                setUser(prev => ({
                    ...prev,
                    balance: updatedUser.totalBalance,
                    totalBalance: updatedUser.totalBalance,
                    roi: updatedUser.roi,
                    rank: updatedUser.rank
                }));
            } catch (e) {
                console.error("Failed to parse ROI update:", e);
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, [user.id, stompClientRef.current?.connected, isLoggedIn]);

    const login = async (nickname: string) => {
        try {
            const fetchedUser = await guestLogin();
            if (fetchedUser.token) {
                localStorage.setItem('auth_token', fetchedUser.token);
            }
            setUser(prev => ({
                ...prev,
                id: fetchedUser.id,
                nickname: fetchedUser.nickname || nickname,
                role: fetchedUser.role,
                totalBalance: fetchedUser.totalBalance ?? 10000000,
                balance: fetchedUser.totalBalance ?? 10000000,
                initialBalance: fetchedUser.initialBalance ?? 10000000, // 유저별 초기 자금
                token: fetchedUser.token
            }));
            setIsLoggedIn(true);
        } catch (e) {
            console.error("Login failed", e);
            toast.error("Login failed");
        }
    };

    const loginWithEmail = async (loginId: string, password: string): Promise<boolean> => {
        try {
            const response = await loginWithCredentials(loginId, password);
            if (response.token) {
                localStorage.setItem('auth_token', response.token);
                setIsLoggedIn(true);
                // Refresh user data
                await refreshUser();
                toast.success("로그인 성공!");
                return true;
            }
            return false;
        } catch (e) {
            console.error("Login failed", e);
            toast.error("아이디 또는 비밀번호가 잘못되었습니다");
            return false;
        }
    };

    const linkAccount = async (data: { loginId: string; password: string; nickname: string }): Promise<boolean> => {
        try {
            const response = await upgradeAccount(data.loginId, data.password, data.nickname);
            if (response.token) {
                localStorage.setItem('auth_token', response.token);
                // Refresh user data
                await refreshUser();
                toast.success("계정 업그레이드 완료!");
                return true;
            }
            return false;
        } catch (e: any) {
            console.error("Account upgrade failed", e);
            const errorMsg = e.response?.data?.message || "계정 업그레이드 실패";
            toast.error(errorMsg);
            return false;
        }
    };

    const updateUserInfo = async (data: { nickname?: string; password?: string }): Promise<boolean> => {
        try {
            const updatedUser = await updateProfile({
                nickname: data.nickname,
                newPassword: data.password
            });

            // Update local user state
            setUser(prev => ({
                ...prev,
                nickname: updatedUser.nickname
            }));

            toast.success("프로필이 업데이트되었습니다");
            return true;
        } catch (e: any) {
            console.error("Update profile failed", e);
            const errorMsg = e.response?.data?.message || "프로필 업데이트 실패";
            toast.error(errorMsg);
            return false;
        }
    };

    const bankruptcy = async () => {
        try {
            // Call API to hard delete user
            await withdrawUser();
            toast.success("파산 선언이 완료되었습니다. 안녕히 가세요.");

            // Logout
            logout();
        } catch (e: any) {
            console.error("Bankruptcy failed", e);
            const errorMsg = e.response?.data?.message || "파산 처리 중 오류가 발생했습니다.";
            toast.error(errorMsg);
        }
    };

    const claimPrize = async () => {
        try {
            await lotteryApi.claimPrizes();
            await refreshUser();
            toast.success("Current winnings claimed successfully!");
        } catch (e: any) {
            console.error("Claim prize failed", e);
            const errorMsg = e.response?.data?.message || "당첨금 수령 실패";
            toast.error(errorMsg);
        }
    };

    const trade = async (stockId: string, stockName: string, quantity: number, isBuy: boolean) => {
        try {
            const assetId = parseInt(stockId);

            if (isBuy) {
                await buyStock(assetId, quantity);
                toast.success(`${stockName} ${quantity}주 매수 완료`);
            } else {
                await sellStock(assetId, quantity);
                toast.success(`${stockName} ${quantity}주 매도 완료`);
            }

            // Refresh user data after trade
            await refreshUser();

            // Refresh user data after trade
            await refreshUser();
        } catch (error: any) {
            console.error("Trade failed", error);
            toast.error(error.message || '거래에 실패했습니다');
            throw error;
        }
    };

    const buyLottery = async (count: number): Promise<boolean> => {
        try {
            const data = await lotteryApi.buyTickets(count);
            // Update User Balance from response
            setUser(prev => ({
                ...prev,
                balance: data.balance
            }));

            // Optional: Show more detailed success message handled by caller or here
            return true;
        } catch (error: any) {
            console.error("Lottery purchase failed", error);
            const errorMsg = error.response?.data?.message || '구매에 실패했습니다.';
            toast.error(errorMsg);
            return false;
        }
    };

    const sendVerification = async (email: string): Promise<boolean> => {
        try {
            await sendVerificationCode(email);
            toast.success("인증 코드가 전송되었습니다");
            return true;
        } catch (e: any) {
            console.error("Send verification failed", e);
            const errorMsg = e.response?.data?.message || "인증 코드 전송 실패";
            toast.error(errorMsg);
            return false;
        }

    };

    const verifyEmailCode = async (email: string, code: string): Promise<boolean> => {
        try {
            await verifyEmail(email, code);
            toast.success("이메일 인증 완료!");
            return true;
        } catch (e: any) {
            console.error("Email verification failed", e);
            const errorMsg = e.response?.data?.message || "인증 코드가 올바르지 않습니다";
            toast.error(errorMsg);
            return false;
        }
    };

    const logout = () => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_local');
        localStorage.removeItem('cached_news');
        setUser(GUEST_USER);
        setIsLoggedIn(false);
        toast.info("Logged out successfully");
        window.location.href = '/';
    };


    return (
        <UserContext.Provider value={{
            user, isLoggedIn, login, loginWithEmail,
            linkAccount, updateUserInfo,
            sendVerificationCode: sendVerification,
            verifyEmail: verifyEmailCode,
            trade, bankruptcy, buyLottery, claimPrize, news,
            stompClient: stompClientRef.current, isWsConnected, refreshUser,
            logout
        }}>
            {children}
        </UserContext.Provider>
    );
}

export function useUser() {
    const context = useContext(UserContext);
    if (context === undefined) {
        throw new Error('useUser must be used within a UserProvider');
    }
    return context;
}
