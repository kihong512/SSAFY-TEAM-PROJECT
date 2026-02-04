import axiosClient from './axiosConfig';

const BASE_PATH = '/lottery';

export interface LotteryBuyResponse {
    ticketCount: number;
    totalCost: number;
    balance: number;
    currentRound: {
        roundNumber: number;
        soldTickets: number;
        totalTickets: number;
        ticketsRemaining: number;
        currentPool: number;
        prizeAmount: number;
    };
    purchasedTickets: Array<{
        ticketId: number;
        roundNumber: number;
        ticketNumber: number;
    }>;
    drawingTriggered: boolean;
    drawingResult?: {
        winningTicketNumber: number;
        winnerNickname: string;
        isMyWin: boolean;
    };
}

export interface LotteryCurrentResponse {
    roundNumber: number;
    soldTickets: number;
    totalTickets: number;
    ticketsRemaining: number;
    currentPool: number;
    prizeAmount: number;
    ticketPrice: number;
}

export interface LotteryParticipant {
    userId: number;
    nickname: string;
    ticketCount: number;
    roi: number;
    participatedAt: string;
    isWinner: boolean;
}

export interface LotteryWinner {
    roundNumber: number;
    userId: number;
    nickname: string;
    winningTicketNumber: number;
    prizeAmount: number;
    drawTime: string;
}

export interface LotteryMyTicket {
    ticketId: number;
    roundNumber: number;
    ticketNumber: number;
    purchasePrice: number;
    purchaseTime: string;
    isWinner: boolean;
}

export const lotteryApi = {
    // Buy lottery ticket (with specific numbers)
    buyTicket: async (numbers: number[]) => {
        const response = await axiosClient.post<LotteryBuyResponse>('/lottery/buy', { numbers });
        return response.data;
    },

    // 현재 라운드 정보
    getCurrentRound: async () => {
        const response = await axiosClient.get<LotteryCurrentResponse>(`${BASE_PATH}/current`);
        return response.data;
    },

    // 내 티켓 조회
    getMyTickets: async () => {
        const response = await axiosClient.get<{ myTicketCount: number; tickets: LotteryMyTicket[] }>(`${BASE_PATH}/my-tickets`);
        return response.data;
    },

    // 참가자 목록
    getParticipants: async () => {
        const response = await axiosClient.get<{ totalParticipants: number; participants: LotteryParticipant[] }>(`${BASE_PATH}/participants`);
        return response.data;
    },

    // 최근 당첨자
    getRecentWinners: async (limit: number = 10) => {
        const response = await axiosClient.get<{ winners: LotteryWinner[] }>(`${BASE_PATH}/winners`, { params: { limit } });
        return response.data;
    },

    // 미수령 당첨금 조회
    getUnclaimedPrizes: async () => {
        const response = await axiosClient.get<{ unclaimedCount: number; totalUnclaimedAmount: number; prizes: any[] }>(`${BASE_PATH}/unclaimed-prizes`);
        return response.data;
    },

    // 당첨금 수령
    claimPrizes: async () => {
        const response = await axiosClient.post<{ claimedCount: number; totalClaimedAmount: number; newBalance: number }>(`${BASE_PATH}/claim`);
        return response.data;
    }
};
