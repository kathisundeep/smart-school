/**
 * ENTERPRISE API CLIENT
 * Secure API integration with comprehensive error handling and authentication
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { SecurityValidator } from './securityValidator';

interface ApiConfig {
  baseURL: string;
  timeout: number;
  maxRetries: number;
  retryDelay: number;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
  requiresAuth?: boolean;
  retries?: number;
}

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
  requestId?: string;
  timestamp: string;
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: {
    id: number;
    email: string;
    role: string;
    tenantId: number;
  };
}

interface DeviceInfo {
  deviceId: string;
  platform: string;
  version: string;
  fingerprint: string;
}

export class EnterpriseApiClient {
  private config: ApiConfig;
  private authTokens: AuthTokens | null = null;
  private deviceInfo: DeviceInfo;
  private validator: SecurityValidator;
  private requestQueue: Map<string, Promise<any>> = new Map();

  constructor() {
    this.config = {
      baseURL: this.getBaseURL(),
      timeout: 30000,
      maxRetries: 3,
      retryDelay: 1000,
    };
    this.validator = new SecurityValidator();
    this.initializeDeviceInfo();
    this.loadStoredTokens();
  }

  private getBaseURL(): string {
    if (__DEV__) {
      return Platform.OS === 'android' 
        ? 'http://10.0.2.2:8000/api/v1'
        : 'http://localhost:8000/api/v1';
    }
    return 'https://api.smartschool.com/api/v1';
  }

  private async initializeDeviceInfo(): Promise<void> {
    try {
      // Generate or retrieve device ID
      let deviceId = await AsyncStorage.getItem('device_id');
      if (!deviceId) {
        deviceId = this.generateDeviceId();
        await AsyncStorage.setItem('device_id', deviceId);
      }

      this.deviceInfo = {
        deviceId,
        platform: Platform.OS,
        version: Platform.Version.toString(),
        fingerprint: await this.generateDeviceFingerprint(),
      };
    } catch (error) {
      console.error('Failed to initialize device info:', error);
      // Fallback device info
      this.deviceInfo = {
        deviceId: this.generateDeviceId(),
        platform: Platform.OS,
        version: Platform.Version.toString(),
        fingerprint: 'fallback',
      };
    }
  }

  private generateDeviceId(): string {
    return `${Platform.OS}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async generateDeviceFingerprint(): Promise<string> {
    const components = [
      Platform.OS,
      Platform.Version,
      await AsyncStorage.getItem('app_install_time') || Date.now().toString(),
    ];
    return btoa(components.join('|'));
  }

  private async loadStoredTokens(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('auth_tokens');
      if (stored) {
        const tokens = JSON.parse(stored);
        if (tokens.expiresAt > Date.now()) {
          this.authTokens = tokens;
        } else {
          await this.refreshTokens();
        }
      }
    } catch (error) {
      console.error('Failed to load stored tokens:', error);
    }
  }

  private async storeTokens(tokens: AuthTokens): Promise<void> {
    try {
      this.authTokens = tokens;
      await AsyncStorage.setItem('auth_tokens', JSON.stringify(tokens));
    } catch (error) {
      console.error('Failed to store tokens:', error);
    }
  }

  private async clearTokens(): Promise<void> {
    try {
      this.authTokens = null;
      await AsyncStorage.removeItem('auth_tokens');
    } catch (error) {
      console.error('Failed to clear tokens:', error);
    }
  }

  /**
   * SECURE API REQUEST METHOD
   */
  public async request<T = any>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const requestId = this.generateRequestId();
    
    try {
      // Input validation
      const validationResult = await this.validator.validateRequest(endpoint, options);
      if (!validationResult.isValid) {
        throw new Error(`Request validation failed: ${validationResult.errors.join(', ')}`);
      }

      // Check authentication
      if (options.requiresAuth !== false && !this.authTokens) {
        throw new Error('Authentication required');
      }

      // Token refresh if needed
      if (this.authTokens && this.isTokenExpiring()) {
        await this.refreshTokens();
      }

      // Deduplicate identical requests
      const requestKey = this.getRequestKey(endpoint, options);
      if (this.requestQueue.has(requestKey)) {
        return await this.requestQueue.get(requestKey)!;
      }

      // Create request promise
      const requestPromise = this.executeRequest<T>(endpoint, options, requestId);
      this.requestQueue.set(requestKey, requestPromise);

      // Execute request
      const result = await requestPromise;
      
      // Clean up
      this.requestQueue.delete(requestKey);
      
      return result;

    } catch (error) {
      // Clean up on error
      const requestKey = this.getRequestKey(endpoint, options);
      this.requestQueue.delete(requestKey);
      
      return this.handleError(error, requestId);
    }
  }

  private async executeRequest<T>(
    endpoint: string,
    options: RequestOptions,
    requestId: string
  ): Promise<ApiResponse<T>> {
    const url = `${this.config.baseURL}${endpoint}`;
    
    // Prepare headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Request-ID': requestId,
      'X-Device-ID': this.deviceInfo.deviceId,
      'X-Device-Fingerprint': this.deviceInfo.fingerprint,
      'X-Client-Platform': this.deviceInfo.platform,
      'X-Client-Version': '1.0.0',
      ...options.headers,
    };

    // Add authentication header
    if (this.authTokens && options.requiresAuth !== false) {
      headers['Authorization'] = `Bearer ${this.authTokens.accessToken}`;
    }

    // Prepare request config
    const requestConfig: RequestInit = {
      method: options.method || 'GET',
      headers,
      signal: this.createTimeoutSignal(options.timeout || this.config.timeout),
    };

    // Add body for non-GET requests
    if (options.body && options.method !== 'GET') {
      requestConfig.body = JSON.stringify(options.body);
    }

    // Execute with retries
    return await this.executeWithRetries(url, requestConfig, options.retries || this.config.maxRetries);
  }

  private async executeWithRetries<T>(
    url: string,
    config: RequestInit,
    retries: number
  ): Promise<ApiResponse<T>> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await fetch(url, config);
        return await this.processResponse<T>(response);
      } catch (error) {
        lastError = error as Error;
        
        // Don't retry on certain errors
        if (this.shouldNotRetry(error as Error)) {
          break;
        }
        
        // Wait before retry (exponential backoff)
        if (attempt < retries) {
          await this.wait(this.config.retryDelay * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error('Request failed after retries');
  }

  private async processResponse<T>(response: Response): Promise<ApiResponse<T>> {
    const timestamp = new Date().toISOString();
    
    try {
      const responseData = await response.json();
      
      if (response.ok) {
        return {
          success: true,
          data: responseData.data || responseData,
          statusCode: response.status,
          requestId: responseData.requestId,
          timestamp,
        };
      } else {
        // Handle authentication errors
        if (response.status === 401) {
          await this.handleAuthenticationError();
        }
        
        return {
          success: false,
          error: responseData.message || responseData.error || 'Request failed',
          statusCode: response.status,
          requestId: responseData.requestId,
          timestamp,
        };
      }
    } catch (error) {
      return {
        success: false,
        error: 'Failed to parse response',
        statusCode: response.status,
        timestamp,
      };
    }
  }

  /**
   * AUTHENTICATION METHODS
   */
  public async login(credentials: {
    email: string;
    password: string;
    tenantCode: string;
    totpCode?: string;
  }): Promise<ApiResponse<AuthTokens>> {
    const response = await this.request<AuthTokens>('/auth/login', {
      method: 'POST',
      requiresAuth: false,
      body: {
        ...credentials,
        deviceId: this.deviceInfo.deviceId,
        deviceFingerprint: this.deviceInfo.fingerprint,
        platform: this.deviceInfo.platform,
      },
    });

    if (response.success && response.data) {
      await this.storeTokens(response.data);
    }

    return response;
  }

  public async logout(): Promise<ApiResponse<void>> {
    const response = await this.request<void>('/auth/logout', {
      method: 'POST',
    });

    await this.clearTokens();
    return response;
  }

  private async refreshTokens(): Promise<void> {
    if (!this.authTokens?.refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      const response = await this.request<AuthTokens>('/auth/refresh', {
        method: 'POST',
        requiresAuth: false,
        body: {
          refreshToken: this.authTokens.refreshToken,
          deviceId: this.deviceInfo.deviceId,
        },
      });

      if (response.success && response.data) {
        await this.storeTokens(response.data);
      } else {
        await this.clearTokens();
        throw new Error('Token refresh failed');
      }
    } catch (error) {
      await this.clearTokens();
      throw error;
    }
  }

  private async handleAuthenticationError(): Promise<void> {
    await this.clearTokens();
    // Emit event or navigate to login
    // EventEmitter.emit('AUTH_ERROR');
  }

  /**
   * TENANT MANAGEMENT
   */
  public async getTenants(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('/tenants');
  }

  public async getTenant(tenantId: number): Promise<ApiResponse<any>> {
    return this.request<any>(`/tenants/${tenantId}`);
  }

  public async getTenantConfiguration(tenantId: number): Promise<ApiResponse<any>> {
    return this.request<any>(`/tenants/${tenantId}/configuration`);
  }

  /**
   * USER MANAGEMENT
   */
  public async getCurrentUser(): Promise<ApiResponse<any>> {
    return this.request<any>('/users/me');
  }

  public async getUsers(params?: {
    page?: number;
    limit?: number;
    role?: string;
    search?: string;
  }): Promise<ApiResponse<{ users: any[]; total: number; page: number }>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    const endpoint = `/users${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.request<{ users: any[]; total: number; page: number }>(endpoint);
  }

  public async createUser(userData: any): Promise<ApiResponse<any>> {
    return this.request<any>('/users', {
      method: 'POST',
      body: userData,
    });
  }

  public async updateUser(userId: number, userData: any): Promise<ApiResponse<any>> {
    return this.request<any>(`/users/${userId}`, {
      method: 'PUT',
      body: userData,
    });
  }

  public async deleteUser(userId: number): Promise<ApiResponse<void>> {
    return this.request<void>(`/users/${userId}`, {
      method: 'DELETE',
    });
  }

  /**
   * ATTENDANCE MANAGEMENT
   */
  public async getAttendanceRecords(params: {
    studentId?: number;
    classId?: number;
    sectionId?: number;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{ records: any[]; summary: any; total: number }>> {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, value.toString());
      }
    });
    
    return this.request<{ records: any[]; summary: any; total: number }>(
      `/attendance/records?${queryParams.toString()}`
    );
  }

  public async markAttendance(attendanceData: {
    studentId: number;
    attendanceDate: string;
    status: 'present' | 'absent' | 'late' | 'excused' | 'medical';
    arrivalTime?: string;
    reason?: string;
    notes?: string;
  }): Promise<ApiResponse<any>> {
    return this.request<any>('/attendance/mark', {
      method: 'POST',
      body: attendanceData,
    });
  }

  public async getAttendanceSummary(params: {
    studentId?: number;
    classId?: number;
    academicYear?: string;
    month?: number;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, value.toString());
      }
    });
    
    return this.request<any>(`/attendance/summary?${queryParams.toString()}`);
  }

  public async getHolidays(academicYearId?: number): Promise<ApiResponse<any[]>> {
    const endpoint = academicYearId 
      ? `/attendance/holidays?academicYear=${academicYearId}`
      : '/attendance/holidays';
    return this.request<any[]>(endpoint);
  }

  public async getExams(params?: {
    classId?: number;
    sectionId?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse<any[]>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    const endpoint = `/attendance/exams${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.request<any[]>(endpoint);
  }

  /**
   * ACADEMIC MANAGEMENT
   */
  public async getAcademicYears(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('/academic/years');
  }

  public async getClasses(): Promise<ApiResponse<any[]>> {
    return this.request<any[]>('/academic/classes');
  }

  public async getSections(classId?: number): Promise<ApiResponse<any[]>> {
    const endpoint = classId ? `/academic/sections?classId=${classId}` : '/academic/sections';
    return this.request<any[]>(endpoint);
  }

  public async getSubjects(classId?: number): Promise<ApiResponse<any[]>> {
    const endpoint = classId ? `/academic/subjects?classId=${classId}` : '/academic/subjects';
    return this.request<any[]>(endpoint);
  }

  /**
   * STUDENT MANAGEMENT
   */
  public async getStudents(params?: {
    classId?: number;
    sectionId?: number;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{ students: any[]; total: number }>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    const endpoint = `/students${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.request<{ students: any[]; total: number }>(endpoint);
  }

  public async getStudent(studentId: number): Promise<ApiResponse<any>> {
    return this.request<any>(`/students/${studentId}`);
  }

  public async createStudent(studentData: any): Promise<ApiResponse<any>> {
    return this.request<any>('/students', {
      method: 'POST',
      body: studentData,
    });
  }

  /**
   * NOTIFICATION MANAGEMENT
   */
  public async getNotifications(params?: {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
  }): Promise<ApiResponse<{ notifications: any[]; total: number; unreadCount: number }>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    const endpoint = `/notifications${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.request<{ notifications: any[]; total: number; unreadCount: number }>(endpoint);
  }

  public async markNotificationAsRead(notificationId: number): Promise<ApiResponse<void>> {
    return this.request<void>(`/notifications/${notificationId}/read`, {
      method: 'POST',
    });
  }

  public async createNotification(notificationData: any): Promise<ApiResponse<any>> {
    return this.request<any>('/notifications', {
      method: 'POST',
      body: notificationData,
    });
  }

  /**
   * FILE UPLOAD
   */
  public async uploadFile(file: {
    uri: string;
    type: string;
    name: string;
    category: string;
  }): Promise<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      type: file.type,
      name: file.name,
    } as any);
    formData.append('category', file.category);

    return this.request<any>('/files/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      body: formData,
    });
  }

  /**
   * UTILITY METHODS
   */
  private createTimeoutSignal(timeout: number): AbortSignal {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), timeout);
    return controller.signal;
  }

  private generateRequestId(): string {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getRequestKey(endpoint: string, options: RequestOptions): string {
    return `${options.method || 'GET'}:${endpoint}:${JSON.stringify(options.body || {})}`;
  }

  private isTokenExpiring(): boolean {
    if (!this.authTokens) return false;
    const expiryBuffer = 5 * 60 * 1000; // 5 minutes
    return this.authTokens.expiresAt - Date.now() < expiryBuffer;
  }

  private shouldNotRetry(error: Error): boolean {
    const noRetryErrors = [
      'Authentication required',
      'Request validation failed',
      'AbortError',
    ];
    return noRetryErrors.some(msg => error.message.includes(msg));
  }

  private async wait(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private handleError<T>(error: any, requestId: string): ApiResponse<T> {
    console.error('API Client Error:', error);
    
    return {
      success: false,
      error: error.message || 'Unknown error occurred',
      statusCode: 0,
      requestId,
      timestamp: new Date().toISOString(),
    };
  }

  public isAuthenticated(): boolean {
    return !!this.authTokens && this.authTokens.expiresAt > Date.now();
  }

  public getCurrentUser(): any {
    return this.authTokens?.user || null;
  }

  public getTenantId(): number | null {
    return this.authTokens?.user?.tenantId || null;
  }
}

// Export singleton instance
export const apiClient = new EnterpriseApiClient();
export default apiClient;