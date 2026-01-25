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
        if (token) {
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
        if (error.response?.status === 401) {
            // Token expired or invalid
            console.warn("Unauthorized! Redirecting to login...");
            // Optionally clear token or redirect
            // localStorage.removeItem('auth_token');
            // window.location.href = '/login'; 
        }
        return Promise.reject(error);
    }
);

export default axiosClient;
