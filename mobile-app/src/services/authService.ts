// Using expo-secure-store for storage
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { User } from '@/types/config';

interface LoginRequest {
  email: string;
  password: string;
  schoolCode?: string;
}

interface LoginResponse {
  user: User;
  token: string;
  refreshToken: string;
}

class AuthService {
  private baseUrl = 'http://localhost:4000/api'; // This should come from config
  private tokenKey = 'auth_token';
  private refreshTokenKey = 'refresh_token';

  /**
   * Login with email and password
   */
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Login failed');
      }

      const data = await response.json();
      
      // Store tokens securely
      await this.storeTokens(data.token, data.refreshToken);
      
      return data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  /**
   * Login with biometric authentication
   */
  async loginWithBiometrics(email: string): Promise<LoginResponse> {
    try {
      // Check if biometric authentication is available
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      
      if (!hasHardware || !isEnrolled) {
        throw new Error('Biometric authentication not available');
      }

      // Get stored biometric token
      const biometricToken = await SecureStore.getItemAsync(`biometric_${email}`);
      if (!biometricToken) {
        throw new Error('No biometric credentials stored');
      }

      // Authenticate with biometrics
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to access your account',
        fallbackLabel: 'Use Password',
        cancelLabel: 'Cancel'
      });

      if (!result.success) {
        throw new Error('Biometric authentication failed');
      }

      // Use stored token for authentication
      const response = await fetch(`${this.baseUrl}/auth/biometric-login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${biometricToken}`
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Biometric login failed');
      }

      const data = await response.json();
      await this.storeTokens(data.token, data.refreshToken);
      
      return data;
    } catch (error) {
      console.error('Biometric login error:', error);
      throw error;
    }
  }

  /**
   * Setup biometric authentication
   */
  async setupBiometrics(email: string, password: string): Promise<void> {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      
      if (!hasHardware || !isEnrolled) {
        throw new Error('Biometric authentication not available');
      }

      // First authenticate with password to get biometric token
      const response = await fetch(`${this.baseUrl}/auth/setup-biometric`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to setup biometrics');
      }

      const { biometricToken } = await response.json();
      
      // Store biometric token securely
      await SecureStore.setItemAsync(`biometric_${email}`, biometricToken);
      
      // Mark biometrics as enabled
      await SecureStore.setItemAsync(`biometric_enabled_${email}`, 'true');
      
    } catch (error) {
      console.error('Setup biometrics error:', error);
      throw error;
    }
  }

  /**
   * Check if biometrics is enabled for user
   */
  async isBiometricsEnabled(email: string): Promise<boolean> {
    const enabled = await SecureStore.getItemAsync(`biometric_enabled_${email}`);
    const hasToken = await SecureStore.getItemAsync(`biometric_${email}`);
    return enabled === 'true' && !!hasToken;
  }

  /**
   * Logout user
   */
  async logout(): Promise<void> {
    try {
      const token = await this.getToken();
      
      if (token) {
        await fetch(`${this.baseUrl}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear stored tokens
      await this.clearTokens();
    }
  }

  /**
   * Get current user information
   */
  async getCurrentUser(): Promise<User> {
    const token = await this.getToken();
    
    if (!token) {
      throw new Error('No authentication token');
    }

    try {
      const response = await fetch(`${this.baseUrl}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          // Try to refresh token
          const newToken = await this.refreshAccessToken();
          if (newToken) {
            return this.getCurrentUser();
          }
        }
        throw new Error('Failed to get user information');
      }

      return await response.json();
    } catch (error) {
      console.error('Get current user error:', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(): Promise<string | null> {
    try {
      const refreshToken = await SecureStore.getItemAsync(this.refreshTokenKey);
      
      if (!refreshToken) {
        throw new Error('No refresh token');
      }

      const response = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        await this.clearTokens();
        throw new Error('Failed to refresh token');
      }

      const { token, refreshToken: newRefreshToken } = await response.json();
      
      await this.storeTokens(token, newRefreshToken);
      
      return token;
    } catch (error) {
      console.error('Refresh token error:', error);
      await this.clearTokens();
      return null;
    }
  }

  /**
   * Get stored authentication token
   */
  async getToken(): Promise<string | null> {
    return await SecureStore.getItemAsync(this.tokenKey);
  }

  /**
   * Store authentication tokens
   */
  private async storeTokens(token: string, refreshToken: string): Promise<void> {
    await Promise.all([
      SecureStore.setItemAsync(this.tokenKey, token),
      SecureStore.setItemAsync(this.refreshTokenKey, refreshToken),
    ]);
  }

  /**
   * Clear stored tokens
   */
  private async clearTokens(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(this.tokenKey).catch(() => {}),
      SecureStore.deleteItemAsync(this.refreshTokenKey).catch(() => {}),
    ]);
  }

  /**
   * Check if tokens are available
   */
  async hasValidSession(): Promise<boolean> {
    const token = await this.getToken();
    if (!token) return false;

    try {
      await this.getCurrentUser();
      return true;
    } catch {
      return false;
    }
  }
}

export const authService = new AuthService();