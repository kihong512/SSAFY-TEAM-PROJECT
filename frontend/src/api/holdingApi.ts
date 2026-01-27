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
        const rawData = response.data;
        // Backend returns List<HoldingResponse> directly, so rawData should be the array.
        // We also check rawData.data just in case it gets wrapped later.
        const holdingsList: Holding[] = Array.isArray(rawData) ? rawData : (rawData?.data || rawData?.holdings || []);

        let totalInvestment = 0;
        let totalValue = 0;

        const calculatedHoldings = holdingsList.map(h => {
            const currentPrice = h.currentPrice || h.averagePrice; // Fallback
            const valuation = h.quantity * currentPrice;
            const invest = h.quantity * h.averagePrice;

            totalInvestment += invest;
            totalValue += valuation;

            return {
                ...h,
                currentPrice,
                totalValue: valuation, // Ensure calculated
                profitLoss: valuation - invest,
                profitLossRate: invest > 0 ? ((valuation - invest) / invest) * 100 : 0
            };
        });

        const totalProfitLoss = totalValue - totalInvestment;

        return {
            holdings: calculatedHoldings,
            totalInvestment,
            totalValue,
            totalProfitLoss
        };
    } catch (error) {
        console.error('❌ Failed to fetch holdings:', error);
        return { holdings: [], totalInvestment: 0, totalValue: 0, totalProfitLoss: 0 };
    }
};
