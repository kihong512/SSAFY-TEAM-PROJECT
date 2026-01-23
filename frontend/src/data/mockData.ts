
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

export interface LeaderboardEntry {
  rank: number;
  nickname: string;
  roi: number;
  isUser?: boolean;
}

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

export const NEWS_FEED: NewsItem[] = [
  { id: "n1", headline: "비트코인, 심리적 지지선 붕괴 위기?", timestamp: "방금 전", isNew: true },
  { id: "n2", headline: "삼성전자, 8만전자 안착 성공할까", timestamp: "2분 전", isNew: false },
  { id: "n3", headline: "개미 투자자들 '영끌' 매수세 지속", timestamp: "15분 전", isNew: false },
  { id: "n4", headline: "주식 고수들의 비밀 단톡방 유출?!", timestamp: "1시간 전", isNew: false },
  { id: "n5", headline: "코스피, 외국인 매도세에 하락 마감", timestamp: "2시간 전", isNew: false },
];

export const STOCKS: Stock[] = [
  { id: "s1", name: "삼성전자", logo: "📱", price: 82000, change: 1.2, roi: 5.4 },
  { id: "s2", name: "SK하이닉스", logo: "💾", price: 145300, change: -2.1, roi: -3.6 },
  { id: "s3", name: "NAVER", logo: "🟩", price: 210500, change: 0.5, roi: 1.2 },
  { id: "s4", name: "카카오", logo: "🟡", price: 54200, change: 0.8, roi: -5.1 },
  { id: "s5", name: "현대차", logo: "🚗", price: 250000, change: 3.3, roi: 12.8 },
  { id: "s6", name: "LG에너지솔루션", logo: "🔋", price: 395000, change: -0.5, roi: -1.2 },
  { id: "s7", name: "POSCO홀딩스", logo: "🏭", price: 420000, change: 2.1, roi: 8.7 },
  { id: "s8", name: "하이브", logo: "🎵", price: 210000, change: -4.2, roi: -8.9 },
  { id: "s9", name: "기아", logo: "🚙", price: 98000, change: 2.5, roi: 6.3 },
  { id: "s10", name: "KB금융", logo: "🏦", price: 68500, change: 1.1, roi: 3.8 },
  { id: "s11", name: "셀트리온", logo: "💊", price: 187000, change: -1.3, roi: -2.4 },
  { id: "s12", name: "삼성바이오로직스", logo: "🧬", price: 890000, change: 0.9, roi: 4.2 },
];

export const LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, nickname: "한강뷰가즈아", roi: 450.2 },
  { rank: 2, nickname: "워렌버핏조카", roi: 320.5 },
  { rank: 3, nickname: "단타의신", roi: 280.9 },
  { rank: 4, nickname: "영차영차", roi: 210.4 },
  { rank: 5, nickname: "성투하세요", roi: 190.2 },
  { rank: 6, nickname: "주식초보", roi: 175.6 },
  { rank: 7, nickname: "떡상기원", roi: 160.8 },
  { rank: 8, nickname: "가즈아아", roi: 145.2 },
  { rank: 9, nickname: "존버맨", roi: 132.1 },
  { rank: 10, nickname: "손절금지", roi: 121.5 },
  { rank: 11, nickname: "익절하자", roi: 110.8 },
  { rank: 12, nickname: "차트분석왕", roi: 105.3 },
  { rank: 13, nickname: "매수타이밍", roi: 98.4 },
  { rank: 14, nickname: "붉은개미", roi: 87.6 },
  { rank: 15, nickname: "푸른계좌", roi: 76.5 },
  { rank: 16, nickname: "대박인생", roi: 65.4 },
  { rank: 17, nickname: "소확행", roi: 54.3 },
  { rank: 18, nickname: "치킨값벌기", roi: 43.2 },
  { rank: 19, nickname: "커피값벌기", roi: 32.1 },
  { rank: 20, nickname: "마지막희망", roi: 21.0 },
];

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

// Stock-specific chat messages
export const STOCK_CHATS: Record<string, ChatMessage[]> = {
  s1: [ // 삼성전자
    { id: "s1c1", rank: 1, level: 99, nickname: "한강뷰가즈아", message: "삼성 8만전자 드디어 돌파! 🚀", timestamp: "방금" },
    { id: "s1c2", level: 45, nickname: "반도체왕", message: "D램 가격 상승 반영 시작됐다", timestamp: "1분 전" },
    { id: "s1c3", rank: 2, level: 85, nickname: "워렌버핏조카", message: "장기 보유 추천. 배당도 쏠쏠", timestamp: "2분 전" },
    { id: "s1c4", level: 12, nickname: "주린이살려", message: "지금 사도 될까요? 너무 늦은 건 아니죠?", timestamp: "3분 전" },
    { id: "s1c5", level: 67, nickname: "테크분석러", message: "이평선 정배열 완성. 목표가 9만", timestamp: "5분 전" },
  ],
  s2: [ // SK하이닉스
    { id: "s2c1", level: 34, nickname: "메모리투자자", message: "HBM 수요 폭발적이라던데", timestamp: "방금" },
    { id: "s2c2", rank: 3, level: 78, nickname: "단타의신", message: "AI 반도체 테마 계속 간다", timestamp: "1분 전" },
    { id: "s2c3", level: 23, nickname: "손절못하는개미", message: "15만원에 물려있는데 희망있나요ㅠ", timestamp: "2분 전" },
    { id: "s2c4", rank: 1, level: 99, nickname: "한강뷰가즈아", message: "엔비디아 실적 보고 판단해라", timestamp: "4분 전" },
    { id: "s2c5", level: 56, nickname: "차트마법사", message: "저항선 돌파 못하면 조정 올 듯", timestamp: "6분 전" },
  ],
  s3: [ // NAVER
    { id: "s3c1", level: 41, nickname: "IT전문가", message: "네이버 AI 사업 진짜 기대됨", timestamp: "방금" },
    { id: "s3c2", rank: 2, level: 85, nickname: "워렌버핏조카", message: "라인 매각설 루머 주의", timestamp: "1분 전" },
    { id: "s3c3", level: 19, nickname: "쇼핑왕루피", message: "네이버페이 쓰는 사람 많아짐", timestamp: "3분 전" },
    { id: "s3c4", level: 72, nickname: "플랫폼러버", message: "웹툰 사업부 분할 이슈 체크", timestamp: "5분 전" },
    { id: "s3c5", rank: 3, level: 78, nickname: "단타의신", message: "21만원 지지 확인하고 매수", timestamp: "7분 전" },
  ],
  s4: [ // 카카오
    { id: "s4c1", level: 28, nickname: "톡투자자", message: "카톡 없으면 못사는데 왜 떨어짐?", timestamp: "방금" },
    { id: "s4c2", rank: 1, level: 99, nickname: "한강뷰가즈아", message: "카뱅 분할 이후가 진짜 게임", timestamp: "1분 전" },
    { id: "s4c3", level: 15, nickname: "주린이살려", message: "5만원대면 저점 아닌가요?", timestamp: "2분 전" },
    { id: "s4c4", level: 63, nickname: "가치투자왕", message: "카카오페이 상장 기다리는 중", timestamp: "4분 전" },
    { id: "s4c5", level: 38, nickname: "뉴스분석러", message: "SM 인수 결과 지켜봐야 함", timestamp: "6분 전" },
  ],
  s5: [ // 현대차
    { id: "s5c1", rank: 2, level: 85, nickname: "워렌버핏조카", message: "전기차 시장 점유율 상승 중", timestamp: "방금" },
    { id: "s5c2", level: 52, nickname: "자동차매니아", message: "아이오닉 판매량 미쳤다 ㄷㄷ", timestamp: "1분 전" },
    { id: "s5c3", rank: 3, level: 78, nickname: "단타의신", message: "25만원 돌파하면 30만 간다", timestamp: "2분 전" },
    { id: "s5c4", level: 29, nickname: "배당투자자", message: "배당수익률도 괜찮은 편", timestamp: "4분 전" },
    { id: "s5c5", level: 44, nickname: "글로벌시장러", message: "미국 시장 진출 성공 중", timestamp: "5분 전" },
  ],
  s6: [ // LG에너지솔루션
    { id: "s6c1", level: 61, nickname: "배터리왕", message: "GM 계약 연장 소식 좋음", timestamp: "방금" },
    { id: "s6c2", rank: 1, level: 99, nickname: "한강뷰가즈아", message: "2차전지는 미래 산업이다", timestamp: "1분 전" },
    { id: "s6c3", level: 33, nickname: "ESG투자자", message: "친환경 테마 계속 주목받을 듯", timestamp: "3분 전" },
    { id: "s6c4", level: 48, nickname: "실적분석러", message: "다음 분기 실적 기대해봄", timestamp: "5분 전" },
    { id: "s6c5", rank: 2, level: 85, nickname: "워렌버핏조카", message: "40만원 아래는 매수 타이밍", timestamp: "7분 전" },
  ],
  s7: [ // POSCO홀딩스
    { id: "s7c1", level: 54, nickname: "철강대장", message: "철광석 가격 추이 주목", timestamp: "방금" },
    { id: "s7c2", level: 39, nickname: "배당헌터", message: "배당왕 포스코 믿고 간다", timestamp: "2분 전" },
    { id: "s7c3", rank: 3, level: 78, nickname: "단타의신", message: "인프라 투자 수혜 기대", timestamp: "3분 전" },
    { id: "s7c4", level: 26, nickname: "경기민감주", message: "경기 회복되면 더 오른다", timestamp: "5분 전" },
    { id: "s7c5", rank: 1, level: 99, nickname: "한강뷰가즈아", message: "리튬 사업 주목하라", timestamp: "6분 전" },
  ],
  s8: [ // 하이브
    { id: "s8c1", level: 21, nickname: "아미덕후", message: "BTS 컴백하면 폭등 ㄱㄱ", timestamp: "방금" },
    { id: "s8c2", level: 47, nickname: "엔터투자자", message: "민희진 사태 영향 아직 있음", timestamp: "1분 전" },
    { id: "s8c3", rank: 2, level: 85, nickname: "워렌버핏조카", message: "단기 변동성 큰 종목 주의", timestamp: "3분 전" },
    { id: "s8c4", level: 35, nickname: "케이팝러버", message: "신인 그룹들 대박 나면...", timestamp: "4분 전" },
    { id: "s8c5", level: 58, nickname: "IP사업러", message: "콘텐츠 사업 확장 중", timestamp: "6분 전" },
  ],
  s9: [ // 기아
    { id: "s9c1", level: 43, nickname: "차량덕후", message: "EV6 디자인 진짜 예쁨", timestamp: "방금" },
    { id: "s9c2", rank: 3, level: 78, nickname: "단타의신", message: "현대차보다 상승률 좋음", timestamp: "1분 전" },
    { id: "s9c3", level: 31, nickname: "글로벌러", message: "유럽 판매 호조 계속됨", timestamp: "2분 전" },
    { id: "s9c4", rank: 1, level: 99, nickname: "한강뷰가즈아", message: "10만원 돌파 목전", timestamp: "4분 전" },
    { id: "s9c5", level: 50, nickname: "자동차분석", message: "SUV 라인업 강세", timestamp: "6분 전" },
  ],
  s10: [ // KB금융
    { id: "s10c1", level: 64, nickname: "금융러", message: "금리 인상기에 은행주 강세", timestamp: "방금" },
    { id: "s10c2", rank: 2, level: 85, nickname: "워렌버핏조카", message: "안정적 배당 받으려면 은행", timestamp: "1분 전" },
    { id: "s10c3", level: 37, nickname: "보수투자자", message: "리스크 낮아서 좋음", timestamp: "3분 전" },
    { id: "s10c4", level: 42, nickname: "실적중심", message: "분기 실적 꾸준히 좋음", timestamp: "5분 전" },
    { id: "s10c5", rank: 3, level: 78, nickname: "단타의신", message: "7만원 돌파 시 추격 매수", timestamp: "7분 전" },
  ],
  s11: [ // 셀트리온
    { id: "s11c1", level: 55, nickname: "바이오러", message: "램시마 매출 계속 늘어남", timestamp: "방금" },
    { id: "s11c2", rank: 1, level: 99, nickname: "한강뷰가즈아", message: "바이오시밀러 시장 확대 중", timestamp: "1분 전" },
    { id: "s11c3", level: 27, nickname: "제약투자", message: "신약 파이프라인 체크 필요", timestamp: "2분 전" },
    { id: "s11c4", level: 49, nickname: "헬스케어", message: "미국 FDA 승인 기대감", timestamp: "4분 전" },
    { id: "s11c5", rank: 2, level: 85, nickname: "워렌버핏조카", message: "장기 보유 유망주", timestamp: "6분 전" },
  ],
  s12: [ // 삼성바이오로직스
    { id: "s12c1", level: 68, nickname: "바이오킹", message: "CMO 수주 계속 늘어남", timestamp: "방금" },
    { id: "s12c2", rank: 3, level: 78, nickname: "단타의신", message: "90만원 넘으면 100만 간다", timestamp: "1분 전" },
    { id: "s12c3", level: 46, nickname: "대장주러", message: "바이오 대장주는 역시", timestamp: "2분 전" },
    { id: "s12c4", rank: 1, level: 99, nickname: "한강뷰가즈아", message: "글로벌 제약사 계약 기대", timestamp: "4분 전" },
    { id: "s12c5", level: 59, nickname: "성장주투자", message: "매출 성장률 지켜봐야 함", timestamp: "5분 전" },
  ],
};
