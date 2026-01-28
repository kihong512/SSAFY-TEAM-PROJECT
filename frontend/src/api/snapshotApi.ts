import axiosClient from './axiosConfig';

export interface Snapshot {
    month: string;          // "2023-05"
    cashBalance: number;
    stockValue: number;
    totalAssets: number;
    profitRate: number;     // ROI %
    rank: number;
}

export interface SnapshotResponse {
    success: boolean;
    data: {
        snapshots: Snapshot[];
    };
}

/**
 * Fetch my snapshots (monthly ROI/Rank history)
 * GET /api/snapshots/me
 */
export const fetchMySnapshots = async (): Promise<Snapshot[]> => {
    try {
        const response = await axiosClient.get<SnapshotResponse>('/snapshots/me');

        if (!response.data.success || !response.data.data.snapshots) {
            return [];
        }

        return response.data.data.snapshots;
    } catch (error) {
        console.error('❌ Failed to fetch snapshots:', error);
        return [];
    }
};
