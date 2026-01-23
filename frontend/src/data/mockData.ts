
export interface User {
  id: string;
  nickname: string;
  rank: number;
  class: string; // e.g. 'Bronze', 'Silver', 'Gold', 'Diamond'
  level: number;
  xp: number;
  maxXp: number;
  balance: number;
  lotteryWinnings: number;
  totalWinningsReceived: number;
  roi: number;
  portfolio: PortfolioItem[];
  transactions: Transaction[];
  bankruptcyCount: number;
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
  type: 'buy' | 'sell';
  quantity: number;
  price: number;
  timestamp: string;
}

export interface NewsItem {
  id: string;
  headline: string;
  timestamp: string;
  isNew: boolean;
}

export interface Stock {
  id: string;
  name: string;
  logo: string; // Simplified 8-bit style logo or emoji
  price: number;
  change: number;
  roi: number;
}

// LeaderboardEntry type removed - defined in rankingApi.ts


// Mock data removed. Types should be moved to types.ts eventually.

export const CURRENT_USER: User = {
  id: "u1",
  nickname: "존버는승리한다_99",
  rank: 42,
  class: "DIAMOND",
  level: 15,
  xp: 750,
  maxXp: 1000,
  balance: 10000000,
  lotteryWinnings: 15400000,
  totalWinningsReceived: 0,
  roi: -125.5,
  portfolio: [
    { stockId: "s1", quantity: 10, averagePrice: 80000 },
    { stockId: "s5", quantity: 5, averagePrice: 240000 }
  ],
  transactions: [
    { id: "t1", stockId: "s1", stockName: "삼성전자", type: 'buy', quantity: 10, price: 80000, timestamp: "2024-05-20 10:30" },
    { id: "t2", stockId: "s5", stockName: "현대차", type: 'buy', quantity: 5, price: 240000, timestamp: "2024-05-21 14:15" },
    { id: "t3", stockId: "s3", stockName: "NAVER", type: 'sell', quantity: 2, price: 215000, timestamp: "2024-05-22 09:45" }
  ],
  bankruptcyCount: 0,
};

// LEADERBOARD data removed - fetched from API

export interface ChatMessage {
  id: string;
  rank?: number;
  level: number;
  nickname: string;
  message: string;
  timestamp: string;
}

export const CHAT_MESSAGES: ChatMessage[] = [
  { id: "c1", rank: 1, level: 99, nickname: "한강뷰가즈아", message: "이거 지금 안사면 바보 아님? ㅋㅋㅋ", timestamp: "방금" },
  { id: "c2", level: 12, nickname: "주린이살려", message: "형님들 지금 들어가도 되나요?", timestamp: "1분 전" },
  { id: "c3", rank: 2, level: 85, nickname: "워렌버핏조카", message: "매물대 뚫었습니다. 풀매수 ㄱㄱ", timestamp: "2분 전" },
  { id: "c4", level: 25, nickname: "기도매매법", message: "제발 올라라...", timestamp: "3분 전" },
  { id: "c5", level: 5, nickname: "손절장인", message: "아 또 물렸네 하", timestamp: "5분 전" },
  { id: "c6", rank: 3, level: 78, nickname: "단타의신", message: "오늘 상한가 무조건 갑니다", timestamp: "7분 전" },
];

export const STOCK_CHATS: Record<string, ChatMessage[]> = {
  // ... kept for chats mock
};
