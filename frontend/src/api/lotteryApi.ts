import axiosClient from './axiosConfig';

const BASE_PATH = '/lottery';

export interface LotteryBuyResponse {
    ticketId: number;
    userNumbers: number[];
    winningNumbers: number[];
    rank: number;
    prizeAmount: number;
    cost: number;
    balanceAfterPurchase: number;
    purchasedAt: string;
}

export interface LotteryMyTicket {
    ticketId: number;
    userNumbers: number[];
    winningNumbers: number[];
    rank: number;
    prizeAmount: number;
    isClaimed: boolean;
    purchaseTime: string;
}

export interface LotteryMyTicketsResponse {
    tickets: LotteryMyTicket[];
}

export interface LotteryClaimResponse {
    claimedCount: number;
    totalPrize: number;
    currentBalance: number;
}

export const lotteryApi = {
    // Buy 5/30 lottery ticket (with specific numbers)
    buyTicket: async (numbers: number[]) => {
        const response = await axiosClient.post<LotteryBuyResponse>(`${BASE_PATH}/buy`, { numbers });
        return response.data;
    },

    // 내 티켓 조회
    getMyTickets: async () => {
        const response = await axiosClient.get<LotteryMyTicketsResponse>(`${BASE_PATH}/my-tickets`);
        return response.data;
    },

    // 당첨금 수령
    claimPrizes: async () => {
        const response = await axiosClient.post<LotteryClaimResponse>(`${BASE_PATH}/claim`);
        return response.data;
    },

    // 현재 가격 조회
    getTicketPrice: async () => {
        const response = await axiosClient.get<number>(`${BASE_PATH}/price`);
        return response.data;
    },

    // 가격 변경 (Admin)
    updateTicketPrice: async (price: number) => {
        await axiosClient.post(`${BASE_PATH}/admin/price`, { price });
    }
};
