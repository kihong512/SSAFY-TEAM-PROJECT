export interface User {
    id: number; // Backend uses Long
    nickname: string;
    role: string;
    totalBalance: number; // From Backend
    balance: number; // Frontend alias (mapped from totalBalance)
    initialBalance?: number; // 유저별 초기 자금 (백엔드에서 전달)
    token?: string; // JWT Token
    email?: string; // Email for account linking

    // Frontend fields (Required because we provide defaults in userApi/context)
    rank: number;
    class: string;
    level: number;
    xp: number;
    maxXp: number;
    lotteryWinnings: number;
    totalWinningsReceived: number;
    roi: number;
    portfolio: PortfolioItem[];
    transactions: Transaction[];
    bankruptcyCount: number;
    isStreaming?: boolean;
    emailVerified?: boolean;
    canStream?: boolean;
}

export interface PortfolioItem {
    stockId: string;
    quantity: number;
    averagePrice: number;
}

export interface Transaction {
    id: string;
    stockId: string;
    stockName: string;
    type: 'BUY' | 'SELL' | 'REWARD';
    quantity: number;
    price: number;
    timestamp: string;
}

export interface ChatMessage {
    id: string;
    sender: string; // nickname
    content: string;
    timestamp: string;
    assetId: number;
    rank?: number; // Optional visual flair
    level?: number; // Optional visual flair
}

export interface NewsItem {
    id: string;
    headline: string;
    timestamp: string;
    isNew: boolean;
    receivedAt?: number;
    assetId?: number;
    sector?: string;
}

export interface Stock {
    id: string;
    name: string;
    logo: string;
    price: number;
    change: number;
    roi: number;
    trend?: 'up' | 'down' | 'neutral';
}
