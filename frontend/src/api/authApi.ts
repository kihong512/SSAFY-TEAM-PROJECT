import axiosClient from './axiosConfig';

// 로그인
export const login = async (loginId: string, password: string) => {
    const response = await axiosClient.post('/auth/login', { loginId, password });
    return response.data;
};

// 이메일 인증 코드 전송
export const sendVerificationCode = async (email: string) => {
    const response = await axiosClient.post('/auth/email/send', { email });
    return response.status === 200;
};

// 이메일 인증 확인
export const verifyEmail = async (email: string, authCode: string) => {
    const response = await axiosClient.post('/auth/email/verify', { email, authCode });
    return response.status === 200;
};

// 계정 업그레이드 (게스트 -> 정회원)
export const upgradeAccount = async (loginId: string, password: string, nickname: string) => {
    const response = await axiosClient.post('/auth/upgrade', { loginId, password, nickname });
    return response.data;
};
