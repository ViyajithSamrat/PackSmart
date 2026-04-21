import axios from 'axios';
import toast from 'react-hot-toast';

// Use environment variable or fallback to localhost
const BASE_URL = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api/v1';

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: can be used to add global loading states or auth tokens
axiosInstance.interceptors.request.use(
  (config) => {
    // We could dispatch a global loading event here if using Redux/Context
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: auto-catch API errors
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // If backend provided a specific detail message, show it
    const message = error.response?.data?.detail || error.message || 'An unexpected error occurred';
    toast.error(`Error: ${message}`, {
      position: 'top-right',
      duration: 4000,
    });
    return Promise.reject(error);
  }
);

export default axiosInstance;
