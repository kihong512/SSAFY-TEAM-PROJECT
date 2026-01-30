import axiosClient from './axiosConfig';

export interface Stock {
    id: string;
    name: string;
    logo: string;
    price: number;
    change: number;
    roi: number;
    isNew?: boolean;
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

// Helper to map stock names to logo files
export const getStockLogo = (name: string): string => {
    // Handle specific file extensions or overrides
    if (name === "두산에너빌리티") return "/logos/두산에너빌리티.jpg";

    // Default to .png for others
    return `/logos/${name}.png`;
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
            logo: getStockLogo(asset.name), // Use the helper to get logo path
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
