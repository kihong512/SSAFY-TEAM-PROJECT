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
