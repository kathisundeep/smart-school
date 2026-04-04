import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { User } from '@/types/config';
import { SecurityValidator } from '@/services/securityValidator';
import { mockAuthService } from '@/services/mockAuthService';
import { storage } from '@/utils/storage';
import { Platform } from 'react-native';

// Backend API URL — use 10.0.2.2 for Android emulator, localhost for iOS
const API_URL = Platform.OS === 'android'
  ? 'http://10.0.2.2:4000/api'
  : 'http://localhost:4000/api';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  requiresTwoFactor: boolean;
  tenantId: number | null;
  sessionId: string | null;
  lastActivity: Date | null;
  usingMock: boolean;
}

interface AuthActions {
  login: (email: string, password: string, tenantCode: string, totpCode?: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  updateProfile: (updates: Partial<User>) => void;
  checkAuthStatus: () => Promise<void>;
  refreshTokens: () => Promise<void>;
  verifyTwoFactor: (totpCode?: string, backupCode?: string) => Promise<void>;
  getCurrentUser: () => Promise<User | null>;
}

const validator = new SecurityValidator();

/**
 * Try real backend API login. Returns null if backend is unreachable.
 */
async function tryBackendLogin(email: string, password: string, tenantCode: string) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000); // 3s timeout

    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantCode, username: email, password }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const data = await res.json();

    if (!res.ok) {
      // Backend is reachable but credentials are wrong
      throw new Error(data.message || 'Invalid credentials');
    }

    return data; // { token, refreshToken, user, tenant }
  } catch (err: any) {
    if (err.name === 'AbortError' || err.message?.includes('Network request failed')) {
      // Backend not running — return null to fall back to mock
      console.log('⚠️ Backend not reachable, falling back to mock');
      return null;
    }
    throw err; // Real auth error (bad credentials etc) — don't fall back
  }
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set, get) => ({
      // State
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      requiresTwoFactor: false,
      tenantId: null,
      sessionId: null,
      lastActivity: null,
      usingMock: false,

      // Actions
      login: async (email: string, password: string, tenantCode: string, totpCode?: string) => {
        set({ isLoading: true, error: null, requiresTwoFactor: false });

        try {
          if (!validator.validateEmail(email)) {
            // Allow plain usernames too (no @ sign)
            if (email.includes('@') || email.length < 2) {
              throw new Error('Invalid email format');
            }
          }

          const sanitizedEmail = validator.sanitizeInput(email);

          // 1) Try real backend first
          const backendData = await tryBackendLogin(sanitizedEmail, password, tenantCode || 'SCH001');

          if (backendData) {
            // Real DB login succeeded
            console.log('✅ Logged in via backend DB');
            set({
              user: {
                id: backendData.user.id,
                email: backendData.user.email,
                name: backendData.user.name,
                role: backendData.user.role,
                tenantId: backendData.tenant?.id,
                schoolCode: backendData.tenant?.code,
                lastLogin: new Date().toISOString(),
              } as User,
              token: backendData.token,
              refreshToken: backendData.refreshToken,
              tenantId: backendData.tenant?.id,
              isAuthenticated: true,
              isLoading: false,
              error: null,
              usingMock: false,
              lastActivity: new Date(),
            });
            return;
          }

          // 2) Backend unreachable — fall back to mock
          console.log('🎭 Using mock auth (backend offline)');
          const mockResponse = await mockAuthService.login({
            email: sanitizedEmail,
            password,
            tenantCode: tenantCode || 'SCH001',
          });

          if (!mockResponse.success) {
            throw new Error(mockResponse.error || 'Login failed');
          }

          const userData = mockResponse.data!;
          set({
            user: {
              id: userData.user.id,
              email: userData.user.email,
              name: `${userData.user.firstName || ''} ${userData.user.lastName || ''}`.trim(),
              role: userData.user.role,
              tenantId: userData.user.tenantId,
              lastLogin: new Date().toISOString(),
            } as User,
            token: userData.accessToken,
            refreshToken: userData.refreshToken,
            tenantId: userData.user.tenantId,
            sessionId: userData.user.sessionId,
            isAuthenticated: true,
            isLoading: false,
            error: null,
            usingMock: true,
            lastActivity: new Date(),
          });
        } catch (error: any) {
          set({ isLoading: false, error: error.message || 'Login failed' });
          throw error;
        }
      },

      logout: async () => {
        try {
          const { token, usingMock } = get();
          if (!usingMock && token) {
            // Try to hit backend logout
            fetch(`${API_URL}/auth/logout`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${token}` },
            }).catch(() => {});
          }
          await mockAuthService.logout();
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          set({
            user: null,
            token: null,
            refreshToken: null,
            tenantId: null,
            sessionId: null,
            isAuthenticated: false,
            requiresTwoFactor: false,
            error: null,
            lastActivity: null,
            usingMock: false,
          });
        }
      },

      clearError: () => set({ error: null }),

      updateProfile: (updates: Partial<User>) => {
        const currentUser = get().user;
        if (currentUser) {
          set({ user: { ...currentUser, ...updates }, lastActivity: new Date() });
        }
      },

      checkAuthStatus: async () => {
        const { token, usingMock } = get();
        if (!token) {
          set({ user: null, token: null, refreshToken: null, isAuthenticated: false });
          return;
        }

        if (!usingMock) {
          // Verify token with backend
          try {
            const res = await fetch(`${API_URL}/users/me`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Session expired');
          } catch {
            set({ user: null, token: null, refreshToken: null, isAuthenticated: false });
          }
        }
      },

      refreshTokens: async () => {
        const { refreshToken: rt, usingMock } = get();
        if (usingMock || !rt) return;

        try {
          const res = await fetch(`${API_URL}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken: rt }),
          });
          if (!res.ok) throw new Error('Refresh failed');
          const data = await res.json();
          set({ token: data.token, lastActivity: new Date() });
        } catch {
          get().logout();
        }
      },

      verifyTwoFactor: async () => {
        throw new Error('Two-factor verification not yet implemented');
      },

      getCurrentUser: async () => {
        return get().user;
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => storage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        tenantId: state.tenantId,
        sessionId: state.sessionId,
        isAuthenticated: state.isAuthenticated,
        lastActivity: state.lastActivity,
        usingMock: state.usingMock,
      }),
    },
  ),
);
