import axiosClient from './axiosConfig';
import type { User } from '../types';

interface LoginRequest {
    email: string;
    password: string;
}

interface LinkAccountRequest {
    email: string;
    code: string;
    nickname: string;
    password: string;
}

interface AuthResponse {
    token: string;
    user: User;
}

// Login with email and password
export const login = async (credentials: LoginRequest): Promise<User> => {
    // TODO: Replace with actual endpoint
    const response = await axiosClient.post<AuthResponse>('/auth/login', credentials);
    if (response.data.token) {
        axiosClient.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
    }
    return response.data.user;
};

// Send verification code to email
export const sendVerificationEmail = async (email: string): Promise<void> => {
    await axiosClient.post('/auth/verify-email', { email });
};

// Verify the code
export const verifyCode = async (email: string, code: string): Promise<boolean> => {
    const response = await axiosClient.post<{ valid: boolean }>('/auth/verify-code', { email, code });
    return response.data.valid;
};

// Link guest account to real account
export const linkAccount = async (data: LinkAccountRequest): Promise<User> => {
    const response = await axiosClient.post<AuthResponse>('/users/link-account', data);
    return response.data.user;
};

// Update profile (secure)
export const updateProfile = async (data: any): Promise<User> => {
    const response = await axiosClient.put<User>('/users/me', data);
    return response.data;
};
