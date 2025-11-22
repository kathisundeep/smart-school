import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { getApiConfig, ApiConfig } from './config';

export interface ApiResponse<T = any> {
  data: T;
  message?: string;
  success: boolean;
}

export interface ApiError {
  message: string;
  code?: string;
  statusCode?: number;
}

class ApiClient {
  private client: AxiosInstance;
  private tokenGetter?: () => string | null;
  private tokenSetter?: (token: string | null) => void;

  constructor(config?: Partial<ApiConfig>) {
    const defaultConfig = getApiConfig();
    this.client = axios.create({
      ...defaultConfig,
      ...config,
    });

    this.setupInterceptors();
  }

  setTokenHandlers(
    getter: () => string | null,
    setter: (token: string | null) => void
  ) {
    this.tokenGetter = getter;
    this.tokenSetter = setter;
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // Add auth token if available
        if (this.tokenGetter) {
          const token = this.tokenGetter();
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response: AxiosResponse<ApiResponse>) => {
        return response;
      },
      async (error) => {
        const originalRequest = error.config;

        // Handle 401 Unauthorized
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          
          // Clear token
          if (this.tokenSetter) {
            this.tokenSetter(null);
          }

          // Redirect to login (platform-specific)
          if (typeof window !== 'undefined') {
            if (window.location) {
              window.location.href = '/login';
            }
          }
        }

        // Format error response
        const apiError: ApiError = {
          message: error.response?.data?.message || error.message || 'Network error',
          code: error.code,
          statusCode: error.response?.status,
        };

        return Promise.reject(apiError);
      }
    );
  }

  // HTTP methods
  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get<ApiResponse<T>>(url, config);
    return response.data.data;
  }

  async post<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await this.client.post<ApiResponse<T>>(url, data, config);
    return response.data.data;
  }

  async put<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await this.client.put<ApiResponse<T>>(url, data, config);
    return response.data.data;
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete<ApiResponse<T>>(url, config);
    return response.data.data;
  }

  async patch<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await this.client.patch<ApiResponse<T>>(url, data, config);
    return response.data.data;
  }

  // File upload
  async uploadFile<T = any>(
    url: string,
    file: File | Blob,
    fieldName: string = 'file',
    additionalData?: Record<string, any>
  ): Promise<T> {
    const formData = new FormData();
    formData.append(fieldName, file);
    
    if (additionalData) {
      Object.entries(additionalData).forEach(([key, value]) => {
        formData.append(key, value);
      });
    }

    const response = await this.client.post<ApiResponse<T>>(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response.data.data;
  }
}

// Create singleton instance
const apiClient = new ApiClient();

export { apiClient, ApiClient };