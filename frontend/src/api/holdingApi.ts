import axiosClient from './axiosConfig';

export interface Holding {
    assetId: number;
    assetName: string;
    quantity: number;
    averagePrice: number;
    currentPrice: number;
    totalValue: number;
    profitLoss: number;
    profitLossRate: number;
}

export interface HoldingsResponse {
    holdings: Holding[];
    totalInvestment: number;
    totalValue: number;
    totalProfitLoss: number;
}

/**
 * Get my holdings
 * GET /api/holdings/me
 */
export const fetchMyHoldings = async (): Promise<HoldingsResponse> => {
    try {
        const response = await axiosClient.get<any>('/holdings/me');
        return response.data.data || { holdings: [], totalInvestment: 0, totalValue: 0, totalProfitLoss: 0 };
    } catch (error) {
        console.error('❌ Failed to fetch holdings:', error);
        return { holdings: [], totalInvestment: 0, totalValue: 0, totalProfitLoss: 0 };
    }
};
