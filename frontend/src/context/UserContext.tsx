import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from 'react';
import type { User, NewsItem, Transaction, PortfolioItem } from '../types';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { guestLogin, getMyInfo } from '../api/userApi';
import { buyStock, sellStock } from '../api/tradeApi';
import { fetchMyHoldings } from '../api/holdingApi';
<<<<<<< Updated upstream
=======
import { fetchRecentNews } from '../api/newsApi';
import { lotteryApi } from '../api/lotteryApi';
>>>>>>> Stashed changes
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
    trade: (stockId: string, stockName: string, quantity: number, isBuy: boolean, price: number) => Promise<void>;
    bankruptcy: () => void;
    buyLottery: (count: number, price: number) => Promise<boolean>;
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
    const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('auth_token'));

    console.log("🎯 UserProvider 상태:", { isLoggedIn, nickname: user.nickname });

    // News State (WebSocket)
    const [news, setNews] = useState<NewsItem[]>([]);
    const stompClientRef = useRef<Client | null>(null);

    // Persist local changes
    useEffect(() => {
        localStorage.setItem('user_local', JSON.stringify(user));
    }, [user]);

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
            } catch (err) {
                console.error("Failed to refresh user info", err);
            }
        }
    };

    // Initial Fetch (if token exists)
    useEffect(() => {
        if (isLoggedIn) {
            refreshUser();
        }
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

                        setNews(prev => [newItem, ...prev].slice(0, 50));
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

    const buyLottery = async (count: number, price: number): Promise<boolean> => {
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

    return (
        <UserContext.Provider value={{ user, isLoggedIn, login, trade, bankruptcy, buyLottery, claimPrize, news, stompClient: stompClientRef.current, refreshUser }}>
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
