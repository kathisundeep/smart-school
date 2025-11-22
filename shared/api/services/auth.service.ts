import { apiClient } from '../client';
import { API_ENDPOINTS } from '../config';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    username: string;
    role: string;
    schoolId?: number;
    firstName?: string;
    lastName?: string;
  };
}

export interface RefreshTokenResponse {
  token: string;
}

export class AuthService {
  static async login(credentials: LoginRequest): Promise<LoginResponse> {
    return apiClient.post<LoginResponse>(API_ENDPOINTS.auth.login, credentials);
  }

  static async logout(): Promise<void> {
    try {
      await apiClient.post(API_ENDPOINTS.auth.logout);
    } catch (error) {
      // Ignore logout errors
    }
  }

  static async refreshToken(): Promise<RefreshTokenResponse> {
    return apiClient.post<RefreshTokenResponse>(API_ENDPOINTS.auth.refresh);
  }
}