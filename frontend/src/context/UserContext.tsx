import { createContext, useContext, useState, type ReactNode } from 'react';
import { CURRENT_USER, STOCKS } from '../data/mockData';
import type { User } from '../data/mockData';

interface UserContextType {
    user: User;
    isLoggedIn: boolean;
    login: (nickname: string) => void;
    trade: (stockId: string, quantity: number, isBuy: boolean, price: number) => void;
    bankruptcy: () => void;
    buyLottery: (count: number, price: number) => boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User>(CURRENT_USER);
    const [isLoggedIn, setIsLoggedIn] = useState(false);

    const login = (nickname: string) => {
        setUser(prev => ({ ...prev, nickname }));
        setIsLoggedIn(true);
    };

    const bankruptcy = () => {
        setUser(prev => ({
            ...prev,
            balance: 10000000,
            portfolio: [],
            roi: 0,
            bankruptcyCount: (prev.bankruptcyCount || 0) + 1
        }));
    };

    const trade = (stockId: string, quantity: number, isBuy: boolean, price: number) => {
        setUser(prev => {
            let newBalance = prev.balance;
            let newPortfolio = [...(prev.portfolio || [])];
            let newTransactions = [...(prev.transactions || [])];
            const totalCost = price * quantity;
            const stockName = STOCKS.find(s => s.id === stockId)?.name || stockId;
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
                    // Insufficient funds logic handled in UI, but safe guard here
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
                    // Insufficient shares
                    return prev;
                }
            }
            return { ...prev, balance: newBalance, portfolio: newPortfolio, transactions: newTransactions };
        });
    };

    const buyLottery = (count: number, price: number): boolean => {
        const totalCost = count * price;
        if (user.balance >= totalCost) {
            setUser(prev => ({
                ...prev,
                balance: prev.balance - totalCost
            }));
            return true;
        }
        return false;
    };

    return (
        <UserContext.Provider value={{ user, isLoggedIn, login, trade, bankruptcy, buyLottery }}>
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
