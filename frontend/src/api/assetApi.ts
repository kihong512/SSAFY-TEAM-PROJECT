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

// Helper to map stock names to industry emojis
export const getStockEmoji = (name: string): string => {
    if (name.includes("삼성전자")) return "💾"; // Semiconductor
    if (name.includes("현대차")) return "🚗"; // Automotive
    if (name.includes("네이버")) return "🖥️"; // IT
    if (name.includes("셀트리온")) return "💊"; // Medicine
    if (name.includes("두산에너빌리티")) return "⚡"; // Energy
    if (name.includes("신한금융지주")) return "🏦"; // Bank
    if (name.includes("현대건설")) return "🏗️"; // Construction :building_construction:
    if (name.includes("LG디스플레이")) return "📺"; // TV
    if (name.includes("엔씨소프트")) return "🎮"; // Game
    if (name.includes("LG화학")) return "🧪"; // Chemical
    if (name.includes("삼성화재")) return "🛡️"; // Insurance
    if (name.includes("SK텔레콤")) return "📱"; // Mobile
    if (name.includes("농심")) return "🍜"; // Food
    if (name.includes("대한항공")) return "✈️"; // Airline
    if (name.includes("삼성중공업")) return "🚢"; // Shipment
    if (name.includes("한화에어로스페이스")) return "💣"; // Self-Propelled Artillery
    if (name.includes("현대제철")) return "⛓️"; // Iron
    if (name.includes("삼성카드")) return "💳";
    if (name.includes("HD현대일렉트릭")) return "🔌";
    if (name.includes("금")) return "💰"; // Gold
    return ""; // Default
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
            logo: getStockEmoji(asset.name), // Use emoji helper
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
