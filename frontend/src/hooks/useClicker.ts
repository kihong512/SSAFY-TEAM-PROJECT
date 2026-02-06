import { useState, useEffect } from 'react';
import axios from 'axios';
import { useUser } from '../context/UserContext';
import { toast } from 'sonner';

interface ClickerSyncResponse {
    addedMoney: number;
    totalMoney: number;
    currentLevel: number;
    totalClicks: number;
    nextLevelThreshold: number;
    userBalance: number;
}

export const useClicker = () => {
    const { user, updateBalance } = useUser();

    // Server state
    // const [level, setLevel] = useState(1);
    const [serverTotalClicks, setServerTotalClicks] = useState(0);
    // Remove duplicate nextThreshold state since we calculate it optimistically now
    // const [nextThreshold, setNextThreshold] = useState(100);

    // Local state
    const [pendingClicks, setPendingClicks] = useState(0);
    const [isSyncing, setIsSyncing] = useState(false);
    const [sessionMoney, setSessionMoney] = useState(0);

    // Initial load from local storage or default? 
    // Ideally we should fetch initial state, but for now we rely on first sync or defaults.

    const handleClick = () => {
        if (!user.emailVerified) {
            toast.error("이메일 인증이 필요한 기능입니다!");
            return;
        }

        setPendingClicks(prev => prev + 1);
        // Optimistic money add (based on current optimistic level)
        // Note: This might slightly differ from server if level up happens mid-batch, but acceptable for game feel.
        const currentOptimisticLevel = Math.min(50, Math.floor((serverTotalClicks + pendingClicks) / 100000) + 1);
        setSessionMoney(prev => prev + getMoneyPerClick(currentOptimisticLevel));
    };

    const getMoneyPerClick = (lvl: number) => Math.min(lvl, 50); // [Balance] Max 50 won

    const syncWithServer = async () => {
        // [Verified Check]
        // Prevent 400 Bad Request by checking email verification status
        if (!user || user.emailVerified !== true) return;

        // Even if pendingClicks is 0, we might want to sync once to get initial state?
        // But to avoid spam, we only sync if we have clicks OR if we haven't synced yet (level 1 default).
        if (pendingClicks === 0 && serverTotalClicks > 0) return;
        if (isSyncing) return;

        setIsSyncing(true);
        const clicksToSync = pendingClicks;

        try {
            // Optimistic reset
            setPendingClicks(prev => prev - clicksToSync);

            const res = await axios.post<ClickerSyncResponse>('/api/clicker/sync', {
                clickCount: clicksToSync,
                timestamp: Date.now()
            });

            const data = res.data;
            // setLevel(data.currentLevel);
            setServerTotalClicks(data.totalClicks);
            // setNextThreshold(data.nextLevelThreshold); // Calculated on client now

            // We update our sessionMoney to match server's pending amount.
            // This handles page refresh persistence.
            if (data.totalMoney > 0) {
                setSessionMoney(data.totalMoney);
            }

            // [Glitch Fix] Update actual user balance from server source of truth
            if (data.userBalance) {
                updateBalance(data.userBalance);
            }

        } catch (error) {
            console.error("Clicker sync failed", error);
            // Restore clicks
            setPendingClicks(prev => prev + clicksToSync);

            // Handle rate limit specific error
            if (axios.isAxiosError(error) && error.response?.status === 500) {
                // Might be rate limit or other error, ignore for now
            }
        } finally {
            setIsSyncing(false);
        }
    };

    // Auto-sync
    useEffect(() => {
        // Do not start timer if user is not verified
        if (!user.emailVerified) return;

        const interval = setInterval(() => {
            syncWithServer();
        }, 5000);
        return () => clearInterval(interval);
    }, [pendingClicks, isSyncing, serverTotalClicks, user.emailVerified]); // Added user.emailVerified

    // Initial Fetch (One time)
    useEffect(() => {
        if (user.emailVerified) {
            syncWithServer();
        }
    }, [user.emailVerified]); // Added dep to ensure it runs when user status updates

    // [Optimistic Logic]
    // New Progressive Difficulty: Arithmetic Progression
    // Gap increases by 10,000 each level.
    // L1 -> L2: 10,000 clicks (Total 10,000)
    // L2 -> L3: 20,000 clicks (Total 30,000)
    // L3 -> L4: 30,000 clicks (Total 60,000)
    // Formula: Total = 5000 * L * (L + 1) where L is completed levels

    const BASE_CLICKS = 10000;
    const MAX_LEVEL = 50;

    const currentTotal = serverTotalClicks + pendingClicks;

    // Inverse formula to find completed levels (x) from total (T):
    // 5000x^2 + 5000x - T = 0
    // x = (-5000 + sqrt(5000^2 - 4*5000*(-T))) / 10000
    // Simplified: x = (-1 + sqrt(1 + 4 * (T / 5000))) / 2
    // using constant C = BASE_CLICKS / 2 = 5000
    const C = BASE_CLICKS / 2;
    const completedLevels = Math.floor((-1 + Math.sqrt(1 + 4 * (currentTotal / BASE_CLICKS * 2))) / 2);

    let optimisticLevel = completedLevels + 1;
    if (optimisticLevel > MAX_LEVEL) optimisticLevel = MAX_LEVEL;

    // Calculate Thresholds
    // Amount needed to COMPLETE current level (reach next)
    // Total needed for Level L+1 = C * L * (L+1)
    const nextLevel = optimisticLevel; // Target level
    const nextThreshold = C * nextLevel * (nextLevel + 1);

    // Previous threshold (already achieved)
    const prevThreshold = C * (nextLevel - 1) * nextLevel;

    const levelRange = nextThreshold - prevThreshold;
    const currentProgressInLevel = Math.max(0, currentTotal - prevThreshold);
    const clicksRemaining = Math.max(0, nextThreshold - currentTotal);

    // 0.0 ~ 1.0
    const progress = optimisticLevel >= MAX_LEVEL ? 1 : Math.min(1, Math.max(0, currentProgressInLevel / levelRange));

    // Use optimisticLevel for UI
    const displayedLevel = optimisticLevel;

    // Use optimisticLevel for click effect value (Visual only)
    const currentMoneyPerClick = getMoneyPerClick(displayedLevel);

    return {
        level: displayedLevel,
        handleClick,
        sessionMoney,
        moneyPerClick: currentMoneyPerClick,
        progress,
        currentTotal,
        nextThreshold,
        clicksRemaining, // [New]
        levelRange // [New]
    };
};
