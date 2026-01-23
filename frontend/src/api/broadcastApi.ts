import axiosClient from './axiosConfig';

const BASE_PATH = '/broadcast';

// --- Types ---

export interface BroadcastInfoResponse {
    isOwner: boolean;
    isLive: boolean;
    canStream: boolean;
    appId: string | null;
    channelName: string | null;
    token: string | null;
    uid: number | null;
    broadcasterNickname: string;
    broadcastTitle: string | null;
    startTime: number | null;
    streamLogId: number | null;
    viewerCount: number;
    peakViewers: number;
    boostRate: number;
    totalStreamTime: number;
}

export interface StartBroadcastRequest {
    userId: number; // Backend expects Integer
    title: string;
}

export interface StartBroadcastResponse {
    streamLogId: number;
    channelName: string;
    token: string;
    uid: number; // Agora UID
}

export interface StopBroadcastRequest {
    userId: number;
    streamLogId: number;
    totalViewers: number;
    peakViewers: number;
    totalBoostEarned?: number;
}

export interface BroadcastStatusResponse {
    isLive: boolean;
    viewerCount: number;
    title: string | null;
}

// --- API Service ---

export const broadcastApi = {
    /**
     * Get broadcast info for a specific user (broadcaster).
     * @param nickname The broadcaster's nickname
     * @param currentUserId The current user's numeric ID (optional)
     */
    getBroadcastInfo: async (nickname: string, currentUserId?: number) => {
        const response = await axiosClient.get<BroadcastInfoResponse>(`${BASE_PATH}/${nickname}/info`, {
            params: { currentUserId }
        });
        return response.data;
    },

    /**
     * Start a broadcast.
     */
    startBroadcast: async (request: StartBroadcastRequest) => {
        const response = await axiosClient.post<StartBroadcastResponse>(`${BASE_PATH}/start`, request);
        return response.data;
    },

    /**
     * Stop a broadcast.
     */
    stopBroadcast: async (request: StopBroadcastRequest) => {
        await axiosClient.post(`${BASE_PATH}/stop`, request);
    },

    /**
     * Get simple status of a broadcast.
     */
    getBroadcastStatus: async (nickname: string) => {
        const response = await axiosClient.get<BroadcastStatusResponse>(`${BASE_PATH}/${nickname}/status`);
        return response.data;
    },

    /**
     * Viewer joins the broadcast (increments viewer count).
     */
    joinViewer: async (nickname: string, viewerNickname: string) => {
        await axiosClient.post(`${BASE_PATH}/${nickname}/viewer/join`, {}, {
            params: { viewerNickname }
        });
    },

    /**
     * Viewer leaves the broadcast (decrements viewer count).
     */
    leaveViewer: async (nickname: string, viewerNickname: string) => {
        await axiosClient.post(`${BASE_PATH}/${nickname}/viewer/leave`, {}, {
            params: { viewerNickname }
        });
    },

    /**
     * Send heartbeat (Keep-Alive) for the broadcaster.
     * Should be called every 30 seconds while broadcasting.
     */
    sendHeartbeat: async (nickname: string) => {
        await axiosClient.post(`${BASE_PATH}/${nickname}/heartbeat`, {});
    }
};
