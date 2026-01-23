import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from 'react';
import type { User, NewsItem, Transaction, PortfolioItem } from '../types';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { guestLogin, getMyInfo } from '../api/userApi';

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
    trade: (stockId: string, stockName: string, quantity: number, isBuy: boolean, price: number) => void;
    bankruptcy: () => void;
    buyLottery: (count: number, price: number) => boolean;
    claimPrize: () => void;
    news: NewsItem[];
    stompClient: Client | null;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User>(() => {
        const saved = localStorage.getItem('user_local');
        return saved ? JSON.parse(saved) : GUEST_USER;
    });
    const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('auth_token'));

    // News State (WebSocket)
    const [news, setNews] = useState<NewsItem[]>([]);
    const stompClientRef = useRef<Client | null>(null);

    // Persist local changes
    useEffect(() => {
        localStorage.setItem('user_local', JSON.stringify(user));
    }, [user]);

    // Initial Fetch (if token exists)
    useEffect(() => {
        const token = localStorage.getItem('auth_token');
        if (token) {
            getMyInfo(token).then(fetchedUser => {
                setUser(prev => ({
                    ...prev,
                    id: fetchedUser.id,
                    nickname: fetchedUser.nickname,
                    role: fetchedUser.role,
                    token: token
                }));
                setIsLoggedIn(true);
            }).catch(err => {
                console.error("Failed to fetch user info", err);
            });
        }
    }, []);

    // WebSocket Connection
    useEffect(() => {
        if (!isLoggedIn) return;

        console.log("Connecting to WebSocket...");
        const socketFactory = () => new SockJS('http://192.168.31.174:8080/ws/ragohaltte');

        const client = new Client({
            webSocketFactory: socketFactory,
            reconnectDelay: 5000,
            onConnect: () => {
                console.log("✅ WebSocket Connected!");

                // Subscribe to News
                client.subscribe('/topic/news', (message) => {
                    try {
                        const newsData = JSON.parse(message.body);
                        const newItem: NewsItem = {
                            id: newsData.id || Date.now().toString(),
                            headline: newsData.headline || newsData.content || "Breaking News",
                            timestamp: "Just now",
                            isNew: true
                        };
                        setNews(prev => [newItem, ...prev].slice(0, 50));
                    } catch (e) {
                        console.error("Failed to parse news message", e);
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
                token: fetchedUser.token
            }));
            setIsLoggedIn(true);
        } catch (e) {
            console.error("Login failed", e);
            alert("Login failed. Using offline mode.");
            setUser(prev => ({ ...prev, nickname }));
            setIsLoggedIn(true);
        }
    };

    const bankruptcy = () => {
        setUser(prev => ({
            ...prev,
            balance: 10000000,
            portfolio: [],
            roi: 0,
            bankruptcyCount: (prev.bankruptcyCount || 0) + 1,
            lotteryWinnings: 15400000,
            totalWinningsReceived: 0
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

    const trade = (stockId: string, stockName: string, quantity: number, isBuy: boolean, price: number) => {
        setUser(prev => {
            let newBalance = prev.balance || 0;
            let newPortfolio: PortfolioItem[] = [...(prev.portfolio || [])];
            let newTransactions: Transaction[] = [...(prev.transactions || [])];
            const totalCost = price * quantity;
            const timestamp = new Date().toLocaleString();

            if (isBuy) {
                if (newBalance >= totalCost) {
                    newBalance -= totalCost;
                    const existingItemIndex = newPortfolio.findIndex(p => p.stockId === stockId);
                    if (existingItemIndex >= 0) {
                        const item = newPortfolio[existingItemIndex];
                        const newQuantity = item.quantity + quantity;
                        const newAveragePrice = ((item.averagePrice * item.quantity) + totalCost) / newQuantity;
                        newPortfolio[existingItemIndex] = { ...item, quantity: newQuantity, averagePrice: newAveragePrice };
                    } else {
                        newPortfolio.push({ stockId, quantity, averagePrice: price });
                    }
                    newTransactions.push({ id: `tx-${Date.now()}`, stockId, stockName, type: 'buy', quantity, price, timestamp });
                } else {
                    return prev;
                }
            } else {
                const existingItemIndex = newPortfolio.findIndex(p => p.stockId === stockId);
                if (existingItemIndex >= 0 && newPortfolio[existingItemIndex].quantity >= quantity) {
                    newBalance += totalCost;
                    const item = newPortfolio[existingItemIndex];
                    const newQuantity = item.quantity - quantity;
                    if (newQuantity === 0) newPortfolio.splice(existingItemIndex, 1);
                    else newPortfolio[existingItemIndex] = { ...item, quantity: newQuantity };
                    newTransactions.push({ id: `tx-${Date.now()}`, stockId, stockName, type: 'sell', quantity, price, timestamp });
                } else {
                    return prev;
                }
            }
            return { ...prev, balance: newBalance, portfolio: newPortfolio, transactions: newTransactions };
        });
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
        <UserContext.Provider value={{ user, isLoggedIn, login, trade, bankruptcy, buyLottery, claimPrize, news, stompClient: stompClientRef.current }}>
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
