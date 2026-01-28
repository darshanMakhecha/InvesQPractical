import axios from 'axios/dist/axios';
import {API_BASE_URL, DEFAULT_HEADERS} from '../constants/api';
import {storage} from '../utils/storage';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: DEFAULT_HEADERS,
  timeout: 30000,
});

apiClient.interceptors.request.use(
  async config => {
    const token = await storage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  },
);

apiClient.interceptors.response.use(
  response => {
    return response.data;
  },
  error => {
    if (error.response) {
      const {status, data} = error.response;
      
      if (status === 401) {
        storage.clearAll();
      }
      
      return Promise.reject({
        status,
        message: data?.message || 'An error occurred',
        errors: data?.errors || {},
      });
    } else if (error.request) {
      return Promise.reject({
        message: 'Network error. Please check your connection.',
      });
    } else {
      return Promise.reject({
        message: error.message || 'An unexpected error occurred',
      });
    }
  },
);

export default apiClient;
