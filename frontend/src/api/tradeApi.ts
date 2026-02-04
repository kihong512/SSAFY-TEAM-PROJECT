import axiosClient from './axiosConfig';

export interface TradeRequest {
    assetId: number;
    quantity: number;
}

export interface TradeResponse {
    success: boolean;
    message?: string;
    data?: {
        totalBalance?: number;
        holdings?: any[];
    };
}

/**
 * Buy stock
 * POST /api/trades/buy
 */
export const buyStock = async (assetId: number, quantity: number): Promise<TradeResponse> => {
    try {
        const response = await axiosClient.post<any>('/trades/buy', {
            assetId,
            quantity
        });
        return { success: true, data: response.data };
    } catch (error: any) {
        console.error('❌ Buy failed:', error);
        throw new Error(error.response?.data?.message || '매수에 실패했습니다');
    }
};

/**
 * Sell stock
 * POST /api/trades/sell
 */
export const sellStock = async (assetId: number, quantity: number): Promise<TradeResponse> => {
    try {
        const response = await axiosClient.post<any>('/trades/sell', {
            assetId,
            quantity
        });
        return { success: true, data: response.data };
    } catch (error: any) {
        console.error('❌ Sell failed:', error);
        throw new Error(error.response?.data?.message || '매도에 실패했습니다');
    }
};

export interface TradeHistory {
    id: number;
    assetName: string;
    type: 'BUY' | 'SELL' | 'REWARD';
    price: number;
    quantity: number;
    totalAmount: number;
    balanceAfter: number;
    createdAt: string;
}

interface TradeHistoryResponse {
    success: boolean;
    data: {
        trades: TradeHistory[];
    };
}

/**
 * Fetch trade history
 * GET /api/trades/history
 */
export const fetchTradeHistory = async (limit: number = 100): Promise<TradeHistory[]> => {
    try {
        const response = await axiosClient.get<TradeHistoryResponse>(`/trades/history?limit=${limit}`);

        if (!response.data.success || !response.data.data.trades) {
            return [];
        }

        return response.data.data.trades;
    } catch (error) {
        console.error('❌ Failed to fetch trade history:', error);
        return [];
    }
};
