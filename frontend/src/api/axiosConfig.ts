import axios from 'axios';

const apiBaseUrl = '/api';

const axiosClient = axios.create({
    baseURL: apiBaseUrl,
    timeout: 30000,
    withCredentials: true, // [HttpOnly Cookie Migration] 쿠키 자동 전송 활성화
    headers: {
        'Content-Type': 'application/json',
    }
});

// Request Interceptor: Add Token (REMOVED - Use Cookie)
axiosClient.interceptors.request.use(
    (config) => {
        // [HttpOnly Cookie Migration]
        // localStorage에서 토큰을 꺼내 헤더에 넣는 로직 삭제
        // 브라우저가 자동으로 쿠키를 전송함.
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response Interceptor: Handle Errors (Optional)
axiosClient.interceptors.response.use(
    (response) => response,
    (error) => {
        // [Fix] 403 Forbidden means "Insufficient Permission", NOT "Invalid Token".
        // Only clear token on 401 Unauthorized (Expired/Invalid).
        if (error.response?.status === 401) {
            // Token expired or invalid
            console.warn("⚠️ Unauthorized (401)! Session might be expired.");

            // [HttpOnly Cookie Migration]
            // 로컬스토리지 삭제 불필요 (쿠키는 서버가 만료시킴)
            // 필요한 경우 로그인 페이지로 리다이렉트
            // window.location.href = '/'; 
        }
        return Promise.reject(error);
    }
);

export default axiosClient;
