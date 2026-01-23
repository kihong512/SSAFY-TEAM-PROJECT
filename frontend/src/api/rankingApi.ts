// Ranking API Service
const API_BASE_URL = 'http://localhost:8080/api';

export interface RankingEntry {
    rank: number;
    nickname: string;
    roi: number;
    totalBalance: number;
    isLive: boolean;
}

/**
 * 전체 랭킹 조회
 * GET /api/rankings
 * 
 * @returns RankingEntry[] ROI 기준 정렬된 사용자 랭킹 목록
 */
export const fetchRankings = async (): Promise<RankingEntry[]> => {
    try {
        const response = await fetch(`${API_BASE_URL}/rankings`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
        }

        const data: RankingEntry[] = await response.json();
        return data;
    } catch (error) {
        console.error('❌ 랭킹 조회 API 호출 실패:', error);
        throw error;
    }
};
