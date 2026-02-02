import axiosClient from './axiosConfig';

export interface Stock {
    id: string;
    name: string;
    logo: string;
    price: number;
    change: number;
    roi: number;
    isNew?: boolean;
    isActive?: boolean;
}

export interface AssetResponse {
    assetId: number;
    name: string;
    code: string;
    currentPrice: number;
    changeRate: number;
    isNew?: boolean;
    sector?: string; // 섹터 정보 추가
}

export interface StockDetail {
    stockInfo: {
        assetId: number;
        name: string;
        code: string;
        currentPrice: number;
        changeRate: number;
    };
    chartData: Array<{
        marketDate: string; // LocalDate from backend
        price: number;      // BigDecimal from backend
    }>;
    latestNews: Array<{
        newsId: number;
        title: string;
        fluctuationRate: number;
        marketDate: string;
    }>;
}

// Helper to map sector or stock names to industry emojis
// 우선순위: Sector 기반 매핑 → Name 기반 매핑 (Fallback)
export const getStockEmojiByNameAndSector = (name: string, sector?: string): string => {
    // 1. Sector 기반 매핑 (우선순위)
    if (sector) {
        const sectorLower = sector.toLowerCase();
        if (sectorLower.includes('반도체') || sectorLower.includes('semiconductor')) return '💾';
        if (sectorLower.includes('자동차') || sectorLower.includes('automotive')) return '🚗';
        if (sectorLower.includes('it') || sectorLower.includes('인터넷')) return '🖥️';
        if (sectorLower.includes('제약') || sectorLower.includes('바이오') || sectorLower.includes('medicine')) return '💊';
        if (sectorLower.includes('에너지') || sectorLower.includes('energy')) return '⚡';
        if (sectorLower.includes('금융') || sectorLower.includes('은행') || sectorLower.includes('bank')) return '🏦';
        if (sectorLower.includes('건설') || sectorLower.includes('construction')) return '🏗️';
        if (sectorLower.includes('디스플레이') || sectorLower.includes('display')) return '📺';
        if (sectorLower.includes('게임') || sectorLower.includes('game')) return '🎮';
        if (sectorLower.includes('화학') || sectorLower.includes('chemical')) return '🧪';
        if (sectorLower.includes('보험') || sectorLower.includes('insurance')) return '🛡️';
        if (sectorLower.includes('통신') || sectorLower.includes('mobile') || sectorLower.includes('telecom')) return '📱';
        if (sectorLower.includes('식품') || sectorLower.includes('food')) return '🍜';
        if (sectorLower.includes('항공') || sectorLower.includes('airline')) return '✈️';
        if (sectorLower.includes('조선') || sectorLower.includes('shipment')) return '🚢';
        if (sectorLower.includes('방산') || sectorLower.includes('defense')) return '💣';
        if (sectorLower.includes('철강') || sectorLower.includes('iron') || sectorLower.includes('steel')) return '⛓️';
        if (sectorLower.includes('카드') || sectorLower.includes('card')) return '💳';
        if (sectorLower.includes('전기') || sectorLower.includes('electric')) return '🔌';
        if (sectorLower.includes('금') || sectorLower.includes('gold')) return '💰';
    }

    // 2. Name 기반 매핑 (Fallback - 기존 로직)
    if (name.includes('삼성전자')) return '💾';
    if (name.includes('현대차')) return '🚗';
    if (name.includes('네이버')) return '🖥️';
    if (name.includes('셀트리온')) return '💊';
    if (name.includes('두산에너빌리티')) return '⚡';
    if (name.includes('신한금융지주')) return '🏦';
    if (name.includes('현대건설')) return '🏗️';
    if (name.includes('LG디스플레이')) return '📺';
    if (name.includes('엔씨소프트')) return '🎮';
    if (name.includes('LG화학')) return '🧪';
    if (name.includes('삼성화재')) return '🛡️';
    if (name.includes('SK텔레콤')) return '📱';
    if (name.includes('농심')) return '🍜';
    if (name.includes('대한항공')) return '✈️';
    if (name.includes('삼성중공업')) return '🚢';
    if (name.includes('한화에어로스페이스')) return '💣';
    if (name.includes('현대제철')) return '⛓️';
    if (name.includes('삼성카드')) return '💳';
    if (name.includes('HD현대일렉트릭')) return '🔌';
    if (name.includes('금')) return '💰';

    return ''; // Default
};

// 기존 호환성을 위한 함수 (deprecated)
export const getStockEmoji = (name: string): string => {
    return getStockEmojiByNameAndSector(name);
};

/**
 * Fetch all stocks
 * GET /api/stocks
 */
export const fetchStocks = async (): Promise<Stock[]> => {
    try {
        const response = await axiosClient.get<{ success: boolean; data: { stocks: AssetResponse[] } }>('/stocks');

        if (!response.data.success || !response.data.data.stocks) {
            return [];
        }

        // Map backend response to frontend Stock interface
        return response.data.data.stocks.map(asset => ({
            id: asset.assetId.toString(),
            name: asset.name,
            logo: getStockEmojiByNameAndSector(asset.name, asset.sector), // sector 기반 로고 매핑
            price: asset.currentPrice,
            change: asset.changeRate,
            roi: 0, // Backend might not send ROI per stock in the list, defaulting to 0
            isNew: asset.isNew
        }));
    } catch (error) {
        console.error('❌ Failed to fetch stocks:', error);
        return [];
    }
};

/**
 * Fetch stock detail with chart data
 * GET /api/stocks/{id}
 */
export const fetchStockDetail = async (assetId: number, chartInterval: string = '1d', chartLimit: number = 100): Promise<StockDetail | null> => {
    try {
        const response = await axiosClient.get<{ success: boolean; data: StockDetail }>(`/stocks/${assetId}`, {
            params: { chartInterval, chartLimit }
        });

        if (!response.data.success) {
            return null;
        }

        return response.data.data;
    } catch (error) {
        console.error('❌ Failed to fetch stock detail:', error);
        return null;
    }
};
