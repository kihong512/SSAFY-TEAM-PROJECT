import axios from 'axios';

const apiBaseUrl = '/api';

const axiosClient = axios.create({
    baseURL: apiBaseUrl,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    }
});

// Request Interceptor: Add Token
axiosClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('auth_token');
        if (token && config.headers.Authorization === undefined) {
            config.headers.Authorization = `Bearer ${token}`;
        }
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
        if (error.response?.status === 401 || error.response?.status === 403) {
            // Token expired, invalid, or forbidden
            console.warn("⚠️ Unauthorized! Clearing token...");
            // Clear token
            localStorage.removeItem('auth_token');
            localStorage.removeItem('token'); // Legacy key

            // Do NOT force reload. React keys/state will handle UI updates.
            // window.location.href = '/'; 
        }
        return Promise.reject(error);
    }
);

export default axiosClient;
