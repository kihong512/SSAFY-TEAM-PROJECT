import axiosClient from './axiosConfig';
import type { User } from '../types';

interface UserResponse {
    id: number;
    nickname: string;
    role: string;
    totalBalance: number;
    initialBalance?: number; // 유저별 초기 자금
    token?: string;
    emailVerified?: boolean;
    canStream?: boolean;
    isStreaming?: boolean;
}

export const guestLogin = async (): Promise<User> => {
    const response = await axiosClient.post<UserResponse>('/users/guest', {}, {
        headers: {
            Authorization: ''
        }
    });
    return mapUserResponse(response.data);
};

export const getMyInfo = async (token?: string): Promise<User> => {
    const response = await axiosClient.get<UserResponse>('/users/me');
    // Ensure token is preserved if not returned
    const user = mapUserResponse(response.data);
    if (token) {
        user.token = token;
    }
    return user;
};

export interface UpdateProfileRequest {
    nickname?: string;
    currentPassword?: string;
    newPassword?: string;
}

/**
 * 프로필 업데이트 (닉네임, 비밀번호 변경)
 */
export const updateProfile = async (data: UpdateProfileRequest): Promise<User> => {
    const response = await axiosClient.put<UserResponse>('/users/me', data);
    return mapUserResponse(response.data);
};

/**
 * 회원 탈퇴 (파산 선언 - Hard Delete)
 */
export const withdrawUser = async (): Promise<void> => {
    await axiosClient.delete('/users/me');
};

/**
 * 비밀번호 검증
 */
export const checkPassword = async (password: string): Promise<boolean> => {
    const response = await axiosClient.post<boolean>('/users/check-password', { password });
    return response.data;
};

// Map backend response to Frontend User type
// Note: Backend might return fewer fields than our detailed specific User type (which has portfolio, etc).
// We might need to fetch portfolio separately or simple default initialization.
const mapUserResponse = (data: UserResponse & { roi?: number; rank?: number; isStreaming?: boolean; }): User => {
    return {
        id: data.id,
        nickname: data.nickname,
        role: data.role,
        totalBalance: data.totalBalance, // Backend balance
        balance: data.totalBalance, // Map to frontend 'balance'
        initialBalance: data.initialBalance, // 유저별 초기 자금 (백엔드에서 전달)
        token: data.token,
        // Defaults for frontend exclusive fields
        rank: data.rank || 0,
        class: 'BRONZE',
        level: 1,
        xp: 0,
        maxXp: 100,
        lotteryWinnings: 0,
        totalWinningsReceived: 0,
        roi: data.roi || 0,
        portfolio: [],
        transactions: [],
        bankruptcyCount: 0,
        isStreaming: data.isStreaming,
        emailVerified: data.emailVerified,
        canStream: data.canStream
    };
};
