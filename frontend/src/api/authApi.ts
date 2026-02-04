import axiosClient from './axiosConfig';

// 로그인
export const login = async (loginId: string, password: string) => {
    const response = await axiosClient.post('/auth/login', { loginId, password });
    return response.data;
};

// 이메일 인증 코드 전송
export const sendVerificationCode = async (email: string) => {
    // Corrected path to match AuthController
    const response = await axiosClient.post('/auth/send-verification', { email });
    return response.status === 200;
};

// 이메일 인증 확인
export const verifyEmail = async (email: string, authCode: string) => {
    // Backend expects 'code', not 'authCode', and path is /verify-email
    const response = await axiosClient.post('/auth/verify-email', { email, code: authCode });
    return response.status === 200;
};

// 계정 업그레이드 (게스트 -> 정회원)
export const upgradeAccount = async (loginId: string, password: string, nickname: string) => {
    const response = await axiosClient.post('/auth/upgrade', { loginId, password, nickname });
    return response.data;
};

// 로그아웃 (쿠키 삭제 요청)
export const logout = async () => {
    await axiosClient.post('/auth/logout');
};
