import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from 'react';
import type { User, NewsItem } from '../types';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { guestLogin, getMyInfo, updateProfile, withdrawUser } from '../api/userApi';
import { sendVerificationCode, verifyEmail, upgradeAccount, login as loginWithCredentials, logout as logoutApi } from '../api/authApi';
import { buyStock, sellStock } from '../api/tradeApi';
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
    buyLottery: (numbers: number[], price: number) => Promise<boolean>;
    claimPrize: () => void;
    news: NewsItem[];
    stompClient: Client | null;
    isWsConnected: boolean;
    isAuthChecking: boolean; // [Added] 인증 로딩 상태
    refreshUser: () => Promise<void>;
    logout: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {


    const [user, setUser] = useState<User>(() => {
        const saved = localStorage.getItem('user_local');
        return saved ? JSON.parse(saved) : GUEST_USER;
    });
    // [HttpOnly Cookie Migration] 초기 상태는 false로 시작하고, useEffect에서 검증
    const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
    const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true); // 로딩 상태 추가

    // News State (WebSocket)
    const [news, setNews] = useState<NewsItem[]>(() => {
        // 🔄 Load from localStorage on init
        const cached = localStorage.getItem('cached_news');
        if (cached) {
            try {
                return JSON.parse(cached);
            } catch (e) {
                console.error('뉴스 캐시 파싱 실패', e);
                return [];
            }
        }
        return [];
    });
    const stompClientRef = useRef<Client | null>(null);
    const [isWsConnected, setIsWsConnected] = useState(false);
    const isLoadingNewsRef = useRef(false); // 뉴스 로딩 중복 방지

    // Lottery Participation State (Winner Notification)
    const [participatedRounds, setParticipatedRounds] = useState<Set<number>>(() => {
        const saved = localStorage.getItem('participated_rounds');
        return saved ? new Set(JSON.parse(saved)) : new Set();
    });
    const participatedRoundsRef = useRef(participatedRounds);

    // Persist participated rounds & Update Ref
    useEffect(() => {
        participatedRoundsRef.current = participatedRounds;
        localStorage.setItem('participated_rounds', JSON.stringify(Array.from(participatedRounds)));
    }, [participatedRounds]);

    // Persist local user data (UI 렌더링용, 보안정보 아님)
    useEffect(() => {
        if (isLoggedIn) {
            localStorage.setItem('user_local', JSON.stringify(user));
        }
    }, [user, isLoggedIn]);

    // Refresh user data from backend (쿠키 기반 인증)
    const refreshUser = async () => {
        try {
            // 토큰 없이 호출 (브라우저가 쿠키 자동 전송)
            const fetchedUser = await getMyInfo();

            // [Restored] 보유 주식 정보 불러오기
            const holdings = await fetchMyHoldings();

            setUser(prev => ({
                ...prev,
                id: fetchedUser.id,
                nickname: fetchedUser.nickname,
                role: fetchedUser.role,
                totalBalance: fetchedUser.totalBalance || prev.totalBalance,
                balance: fetchedUser.totalBalance || prev.balance, // totalBalance가 곧 balance
                initialBalance: fetchedUser.initialBalance ?? prev.initialBalance,
                roi: fetchedUser.roi,
                rank: fetchedUser.rank,
                isStreaming: fetchedUser.isStreaming,
                token: "", // [HttpOnly] 클라이언트는 토큰을 모름

                // [Restored] 포트폴리오 업데이트
                portfolio: holdings.holdings.map(h => ({
                    stockId: h.assetId.toString(),
                    quantity: h.quantity,
                    averagePrice: h.averagePrice
                }))
            }));
            setIsLoggedIn(true);
        } catch (err: any) {
            // 인증 실패 시 (401) 또는 API 에러
            // console.warn("유저 정보 업데이트 실패 (비로그인 상태)", err);
            setUser(GUEST_USER);
            setIsLoggedIn(false);
        } finally {
            setIsAuthChecking(false);
        }
    };

    // Initial Fetch (Mount 시 무조건 실행하여 쿠키 유효성 검사)
    useEffect(() => {
        refreshUser();
    }, []);

    // Load initial recent news
    useEffect(() => {
        const loadInitialNews = async () => {
            if (isLoadingNewsRef.current) return;

            // 📰 If cached news exists, use it (already loaded in useState)
            const cached = localStorage.getItem('cached_news');
            if (cached) return;

            isLoadingNewsRef.current = true;
            try {
                const recentNews = await fetchRecentNews(7);
                setNews(recentNews);
                localStorage.setItem('cached_news', JSON.stringify(recentNews));
            } catch (error) {
                console.error("❌ 뉴스 로드 실패:", error);
            } finally {
                isLoadingNewsRef.current = false;
            }
        };
        loadInitialNews();
    }, [isLoggedIn]); // 로그인 상태 변경 시 뉴스 다시 로드 시도

    // WebSocket Connection
    useEffect(() => {




        const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:8080/ws/ragohaltte';

        const socketFactory = () => new SockJS(WS_URL);

        const client = new Client({
            webSocketFactory: socketFactory,
            reconnectDelay: 5000,
            onConnect: () => {

                setIsWsConnected(true);

                // Subscribe to Lottery Notifications
                client.subscribe('/topic/lottery', (message) => {
                    try {
                        const data = JSON.parse(message.body);
                        console.log("Lottery Notification:", data);

                        // Check if user participated in this round
                        if (data.roundNumber && participatedRoundsRef.current.has(data.roundNumber)) {
                            // User participated in this round
                            // The actual notification is handled in Header.tsx
                            // We just refresh data here to ensure balance/winnings are up to date
                            refreshUser();
                        }
                    } catch (e) {
                        console.error("Lottery notification error", e);
                    }
                });

                // Subscribe to News (Public)
                client.subscribe('/topic/news', (message) => {
                    try {


                        const newsData = JSON.parse(message.body);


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

                                return prev;
                            }
                            const updated = [newItem, ...prev].slice(0, 50);
                            // 💾 Save to localStorage
                            localStorage.setItem('cached_news', JSON.stringify(updated));
                            return updated;
                        });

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

            client.deactivate();
            setIsWsConnected(false);
        }
    }, [isLoggedIn]);

    // Real-time ROI Updates (WebSocket)
    useEffect(() => {
        const client = stompClientRef.current;
        if (!client || !client.connected || !user.id) return;



        const subscription = client.subscribe(`/user/queue/info`, (message) => {
            try {
                const updatedUser = JSON.parse(message.body);


                setUser(prev => ({
                    ...prev,
                    balance: updatedUser.totalBalance,
                    totalBalance: updatedUser.totalBalance,
                    roi: updatedUser.roi,
                    rank: updatedUser.rank
                }));
            } catch (e) {
                console.error("ROI 업데이트 실패:", e);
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
                // [HttpOnly Cookie Migration] 로컬스토리지에 저장하지 않음 (보안)
                // localStorage.setItem('auth_token', fetchedUser.token);
            }
            setUser(prev => ({
                ...prev,
                id: fetchedUser.id,
                nickname: fetchedUser.nickname || nickname,
                role: fetchedUser.role,
                totalBalance: fetchedUser.totalBalance ?? 10000000,
                balance: fetchedUser.totalBalance ?? 10000000,
                initialBalance: fetchedUser.initialBalance ?? 10000000, // 유저별 초기 자금
                token: "", // [HttpOnly] 클라이언트는 토큰을 저장하지 않음
            }));
            setIsLoggedIn(true);
        } catch (e) {
            console.error("로그인 실패", e);
            toast.error("로그인 실패");
        }
    };

    const loginWithEmail = async (loginId: string, password: string): Promise<boolean> => {
        try {
            const response = await loginWithCredentials(loginId, password);
            if (response.token) {
                // localStorage.setItem('auth_token', response.token); // [Removed]
                setIsLoggedIn(true);
                // Refresh user data
                await refreshUser();
                toast.success("로그인 성공!");
                return true;
            }
            return false;
        } catch (e) {
            console.error("로그인 실패", e);
            toast.error("아이디 또는 비밀번호가 잘못되었습니다");
            return false;
        }
    };

    const linkAccount = async (data: { loginId: string; password: string; nickname: string }): Promise<boolean> => {
        try {
            const response = await upgradeAccount(data.loginId, data.password, data.nickname);
            if (response.token) {
                // localStorage.setItem('auth_token', response.token); // [Removed]
                // Refresh user data
                await refreshUser();
                toast.success("회원 정보 수정 완료!");
                return true;
            }
            return false;
        } catch (e: any) {
            console.error("회원 정보 수정 실패", e);
            const errorMsg = e.response?.data?.message || "회원 정보 수정 실패";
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
            console.error("프로필 업데이트 실패", e);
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
            console.error("파산 선언 실패", e);
            const errorMsg = e.response?.data?.message || "파산 선언 실패";
            toast.error(errorMsg);
        }
    };

    const claimPrize = async () => {
        try {
            await lotteryApi.claimPrizes();
            await refreshUser();
            toast.success("당첨금 수령 완료!");
        } catch (e: any) {
            console.error("당첨금 수령 실패", e);
            const errorMsg = e.response?.data?.message || "당첨금 수령 실패";
            toast.error(errorMsg);
        }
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

            // Add transaction to local state with historical stock name
            const newTransaction = {
                id: Date.now().toString(),
                stockId: stockId,
                stockName: stockName, // Store the name at time of trade
                type: isBuy ? 'buy' as const : 'sell' as const,
                quantity: quantity,
                price: price,
                timestamp: new Date().toISOString()
            };

            setUser(prev => ({
                ...prev,
                transactions: [newTransaction, ...prev.transactions]
            }));

            // Refresh user data after trade (portfolio and balance)
            await refreshUser();
        } catch (error: any) {
            console.error("거래 실패", error);
            toast.error(error.message || '거래에 실패했습니다');
            throw error;
        }
    };

    const buyLottery = async (numbers: number[], price: number): Promise<boolean> => {
        try {
            // BACKEND ALIGNMENT: Pass number array instead of quantity
            const data = await lotteryApi.buyTicket(numbers);

            // Update User Balance from response
            setUser(prev => ({
                ...prev,
                balance: data.balance
            }));

            // Track participation for notifications
            if (data.currentRound?.roundNumber) {
                setParticipatedRounds(prev => {
                    const newSet = new Set(prev);
                    newSet.add(data.currentRound.roundNumber);
                    return newSet;
                });
            }

            return true;
        } catch (error: any) {
            console.error("로또 구매 실패", error);

            let errorMsg = error.response?.data?.message || '구매에 실패했습니다.';

            // [Handle 500 / Ghost Session]
            if (error.response?.status === 500) {
                if (errorMsg.includes("User not found") || errorMsg.includes("Authentication")) {
                    errorMsg = "세션이 만료되었습니다. 새로고침 해주세요.";
                    // Optional: force logout
                    // setUser(GUEST_USER);
                    // setIsLoggedIn(false);
                } else {
                    errorMsg = "서버 오류: 잠시 후 다시 시도해주세요.";
                }
            }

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
            console.error("인증 코드 전송 실패", e);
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
            console.error("이메일 인증 실패", e);
            const errorMsg = e.response?.data?.message || "인증 코드가 올바르지 않습니다";
            toast.error(errorMsg);
            return false;
        }
    };

    const logout = async () => {
        try {
            // [HttpOnly Cookie Migration] 백엔드에 쿠키 삭제 요청
            await logoutApi();
        } catch (e) {
            console.error("로그아웃 API 호출 실패 (무시됨)", e);
        }

        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_local');
        localStorage.removeItem('cached_news');
        setUser(GUEST_USER);
        setIsLoggedIn(false);
        toast.info("로그아웃 성공");
        window.location.href = '/';
    };


    return (
        <UserContext.Provider value={{
            user, isLoggedIn, login, loginWithEmail,
            linkAccount, updateUserInfo,
            sendVerificationCode: sendVerification,
            verifyEmail: verifyEmailCode,
            trade, bankruptcy, buyLottery, claimPrize, news,
            stompClient: stompClientRef.current, isWsConnected,
            isAuthChecking, // [Exposed]
            refreshUser,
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
