import axiosClient from './axiosConfig';

export interface LeaderboardEntry {
    rank: number;
    nickname: string;
    roi: number;
    totalBalance: number;
    isLive: boolean;
    isUser?: boolean; // Frontend specific field for highlighting
}

/**
 * 전체 랭킹 조회
 * GET /api/rankings
 * @returns Promise<LeaderboardEntry[]> ROI 기준 정렬된 사용자 랭킹 목록
 */
export const fetchRankings = async (): Promise<LeaderboardEntry[]> => {
    try {
        const response = await axiosClient.get<LeaderboardEntry[]>('/rankings');
        return response.data;
    } catch (error) {
        console.error('❌ 랭킹 조회 API 호출 실패:', error);
        return []; // Return empty array on error to prevent crash
    }
};
