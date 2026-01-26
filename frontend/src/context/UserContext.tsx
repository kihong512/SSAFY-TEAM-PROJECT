import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from 'react';
import type { User, NewsItem } from '../types';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { guestLogin, getMyInfo } from '../api/userApi';
import { linkAccount as linkAccountApi, login as apiLogin, updateProfile } from '../api/authApi';
import { buyStock, sellStock } from '../api/tradeApi';
import { fetchMyHoldings } from '../api/holdingApi';
import { fetchRecentNews } from '../api/newsApi';
import { toast } from 'sonner';

// Default User for fallback
const GUEST_USER: User = {
    id: 0,
    nickname: "Guest",
    role: "GUEST",
    totalBalance: 10000000,
    balance: 10000000,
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
    loginWithEmail: (email: string, password: string) => Promise<boolean>;
    linkAccount: (data: any) => Promise<boolean>;
    updateUserInfo: (data: any) => Promise<boolean>;
    trade: (stockId: string, stockName: string, quantity: number, isBuy: boolean, price: number) => Promise<void>;
    bankruptcy: () => void;
    buyLottery: (count: number, price: number) => boolean;
    claimPrize: () => void;
    news: NewsItem[];
    stompClient: Client | null;
    refreshUser: () => Promise<void>;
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
                    token: token
                }));

                // Fetch holdings
                const holdings = await fetchMyHoldings();
                setUser(prev => ({
                    ...prev,
                    portfolio: holdings.holdings.map(h => ({
                        stockId: h.assetId.toString(),
                        quantity: h.quantity,
                        averagePrice: h.averagePrice
                    }))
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
        if (!isLoggedIn) {
            console.log("⚠️ 로그인 안됨, WebSocket 연결 스킵");
            return;
        }

        console.log("✅ WebSocket 연결 시도 중...");
        const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:8080/ws/ragohaltte';
        console.log("🌐 WebSocket URL:", WS_URL);
        const socketFactory = () => new SockJS(WS_URL);

        const client = new Client({
            webSocketFactory: socketFactory,
            reconnectDelay: 5000,
            onConnect: () => {
                console.log("✅ WebSocket Connected!");

                // Subscribe to News
                client.subscribe('/topic/news', (message) => {
                    try {
                        console.log("📰 뉴스 원본 수신:", message.body);

                        const newsData = JSON.parse(message.body);
                        console.log("📰 파싱된 뉴스:", newsData);

                        const newItem: NewsItem = {
                            id: newsData.newsId?.toString() || newsData.id?.toString() || Date.now().toString(),
                            headline: newsData.title || newsData.headline || newsData.content || "Breaking News",
                            timestamp: newsData.marketDate || "Just now",
                            isNew: true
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
            if (client) {
                console.log("Disconnecting WebSocket...");
                client.deactivate();
            }
        };
    }, [isLoggedIn]);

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
                totalBalance: fetchedUser.totalBalance || 10000000,
                balance: fetchedUser.totalBalance || 10000000,
                token: fetchedUser.token
            }));
            setIsLoggedIn(true);
        } catch (e) {
            console.error("Login failed", e);
            toast.error("Login failed");
        }
    };

    const loginWithEmail = async (email: string, password: string): Promise<boolean> => {
        try {
            const fetchedUser = await apiLogin({ email, password });
            if (fetchedUser.token) {
                localStorage.setItem('auth_token', fetchedUser.token);
            }
            setUser(prev => ({
                ...prev,
                id: fetchedUser.id,
                nickname: fetchedUser.nickname,
                role: fetchedUser.role,
                totalBalance: fetchedUser.totalBalance,
                balance: fetchedUser.totalBalance,
                token: fetchedUser.token,
                portfolio: [],
                transactions: [],
                rank: fetchedUser.rank || 0,
                class: fetchedUser.class || 'BRONZE',
                lotteryWinnings: fetchedUser.lotteryWinnings || 0
            }));
            setIsLoggedIn(true);
            return true;
        } catch (e) {
            console.error("Email login failed", e);
            toast.error("Invalid email or password");
            return false;
        }
    };

    const linkAccount = async (data: any): Promise<boolean> => {
        try {
            const updatedUser = await linkAccountApi(data);
            setUser(prev => ({
                ...prev,
                nickname: updatedUser.nickname,
                role: updatedUser.role,
            }));
            toast.success("Account linked successfully!");
            return true;
        } catch (e) {
            console.error("Link account failed", e);
            toast.error("Failed to link account");
            return false;
        }
    };

    const updateUserInfo = async (data: any): Promise<boolean> => {
        try {
            const updatedUser = await updateProfile(data);
            setUser(prev => ({
                ...prev,
                nickname: updatedUser.nickname,
            }));
            toast.success("Profile updated!");
            return true;
        } catch (e) {
            console.error("Update profile failed", e);
            toast.error("Failed to update profile");
            return false;
        }
    };

    const bankruptcy = () => {
        setUser(prev => ({
            ...prev,
            balance: 10000000,
            portfolio: [],
            roi: 0,
            bankruptcyCount: (prev.bankruptcyCount || 0) + 1,
        }));
    };

    const claimPrize = () => {
        setUser(prev => {
            if ((prev.lotteryWinnings || 0) <= 0) return prev;

            return {
                ...prev,
                balance: (prev.balance || 0) + (prev.lotteryWinnings || 0),
                totalWinningsReceived: (prev.totalWinningsReceived || 0) + (prev.lotteryWinnings || 0),
                lotteryWinnings: 0
            };
        });
    };

    const trade = async (stockId: string, stockName: string, quantity: number, isBuy: boolean, price: number) => {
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

            // Add to local transactions for display
            const timestamp = new Date().toLocaleString();
            setUser(prev => ({
                ...prev,
                transactions: [
                    {
                        id: `tx-${Date.now()}`,
                        stockId,
                        stockName,
                        type: (isBuy ? 'buy' : 'sell') as 'buy' | 'sell',
                        quantity,
                        price,
                        timestamp
                    },
                    ...(prev.transactions || [])
                ].slice(0, 100) // Keep last 100 transactions
            }));

        } catch (error: any) {
            console.error("Trade failed", error);
            toast.error(error.message || '거래에 실패했습니다');
            throw error;
        }
    };

    const buyLottery = (count: number, price: number): boolean => {
        const totalCost = count * price;
        if ((user.balance || 0) >= totalCost) {
            setUser(prev => ({
                ...prev,
                balance: (prev.balance || 0) - totalCost
            }));
            return true;
        }
        return false;
    };

    return (
        <UserContext.Provider value={{
            user, isLoggedIn, login, loginWithEmail,
            linkAccount, updateUserInfo,
            trade, bankruptcy, buyLottery, claimPrize, news,
            stompClient: stompClientRef.current, refreshUser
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
