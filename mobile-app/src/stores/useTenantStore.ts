/**
 * TENANT MANAGEMENT STORE
 * Handles multi-tenant school configurations and data
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { apiClient } from '@/services/apiClient';
import { SecurityValidator } from '@/services/securityValidator';
import { storage } from '@/utils/storage';

interface TenantConfig {
  id: number;
  name: string;
  code: string;
  domain: string;
  logo?: string;
  primaryColor: string;
  secondaryColor: string;
  timezone: string;
  locale: string;
  currency: string;
  dateFormat: string;
  timeFormat: string;
  academicYearStart: string;
  academicYearEnd: string;
  features: {
    attendance: boolean;
    grading: boolean;
    fees: boolean;
    library: boolean;
    transport: boolean;
    hostel: boolean;
    timetable: boolean;
    messaging: boolean;
    announcements: boolean;
    reports: boolean;
  };
  settings: {
    allowParentLogin: boolean;
    requirePasswordChange: boolean;
    sessionTimeout: number;
    maxLoginAttempts: number;
    passwordPolicy: {
      minLength: number;
      requireUppercase: boolean;
      requireLowercase: boolean;
      requireNumbers: boolean;
      requireSymbols: boolean;
    };
  };
}

interface TenantState {
  currentTenant: TenantConfig | null;
  availableTenants: TenantConfig[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

interface TenantActions {
  loadTenantConfig: (tenantId: number) => Promise<void>;
  switchTenant: (tenantId: number) => Promise<void>;
  refreshTenantConfig: () => Promise<void>;
  getAvailableTenants: () => Promise<void>;
  updateTenantSettings: (settings: Partial<TenantConfig['settings']>) => Promise<void>;
  clearError: () => void;
  getTenantByCode: (tenantCode: string) => Promise<TenantConfig | null>;
}

const validator = new SecurityValidator();

export const useTenantStore = create<TenantState & TenantActions>()(
  persist(
    (set, get) => ({
      // State
      currentTenant: null,
      availableTenants: [],
      isLoading: false,
      error: null,
      lastUpdated: null,

      // Actions
      loadTenantConfig: async (tenantId: number) => {
        set({ isLoading: true, error: null });

        try {
          if (!tenantId || tenantId <= 0) {
            throw new Error('Invalid tenant ID');
          }

          const [configResponse, tenantResponse] = await Promise.all([
            apiClient.getTenantConfiguration(tenantId),
            apiClient.getTenant(tenantId)
          ]);

          if (!configResponse.success) {
            throw new Error(configResponse.error || 'Failed to load tenant configuration');
          }

          if (!tenantResponse.success) {
            throw new Error(tenantResponse.error || 'Failed to load tenant details');
          }

          const tenantData = tenantResponse.data;
          const configData = configResponse.data;

          const tenantConfig: TenantConfig = {
            id: tenantData.id,
            name: tenantData.name,
            code: tenantData.code,
            domain: tenantData.domain,
            logo: tenantData.logo,
            primaryColor: configData.branding?.primaryColor || '#007AFF',
            secondaryColor: configData.branding?.secondaryColor || '#5856D6',
            timezone: configData.regional?.timezone || 'UTC',
            locale: configData.regional?.locale || 'en-US',
            currency: configData.regional?.currency || 'USD',
            dateFormat: configData.regional?.dateFormat || 'DD/MM/YYYY',
            timeFormat: configData.regional?.timeFormat || '24',
            academicYearStart: configData.academic?.yearStart || '04-01',
            academicYearEnd: configData.academic?.yearEnd || '03-31',
            features: {
              attendance: configData.modules?.attendance || true,
              grading: configData.modules?.grading || true,
              fees: configData.modules?.fees || true,
              library: configData.modules?.library || false,
              transport: configData.modules?.transport || false,
              hostel: configData.modules?.hostel || false,
              timetable: configData.modules?.timetable || true,
              messaging: configData.modules?.messaging || true,
              announcements: configData.modules?.announcements || true,
              reports: configData.modules?.reports || true,
            },
            settings: {
              allowParentLogin: configData.security?.allowParentLogin || true,
              requirePasswordChange: configData.security?.requirePasswordChange || false,
              sessionTimeout: configData.security?.sessionTimeout || 3600,
              maxLoginAttempts: configData.security?.maxLoginAttempts || 5,
              passwordPolicy: {
                minLength: configData.security?.passwordPolicy?.minLength || 8,
                requireUppercase: configData.security?.passwordPolicy?.requireUppercase || true,
                requireLowercase: configData.security?.passwordPolicy?.requireLowercase || true,
                requireNumbers: configData.security?.passwordPolicy?.requireNumbers || true,
                requireSymbols: configData.security?.passwordPolicy?.requireSymbols || true,
              },
            },
          };

          set({
            currentTenant: tenantConfig,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

        } catch (error: any) {
          console.error('Failed to load tenant config:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to load tenant configuration'
          });
          throw error;
        }
      },

      switchTenant: async (tenantId: number) => {
        const { loadTenantConfig } = get();
        
        try {
          await loadTenantConfig(tenantId);
          
          // Update available tenants list if this tenant isn't already in it
          const { availableTenants, currentTenant } = get();
          if (currentTenant && !availableTenants.find(t => t.id === tenantId)) {
            set({
              availableTenants: [...availableTenants, currentTenant]
            });
          }

        } catch (error) {
          console.error('Failed to switch tenant:', error);
          throw error;
        }
      },

      refreshTenantConfig: async () => {
        const { currentTenant } = get();
        if (!currentTenant) {
          throw new Error('No current tenant to refresh');
        }

        await get().loadTenantConfig(currentTenant.id);
      },

      getAvailableTenants: async () => {
        set({ isLoading: true, error: null });

        try {
          const response = await apiClient.getTenants();

          if (!response.success) {
            throw new Error(response.error || 'Failed to load available tenants');
          }

          const tenants: TenantConfig[] = response.data.map((tenant: any) => ({
            id: tenant.id,
            name: tenant.name,
            code: tenant.code,
            domain: tenant.domain,
            logo: tenant.logo,
            primaryColor: '#007AFF',
            secondaryColor: '#5856D6',
            timezone: 'UTC',
            locale: 'en-US',
            currency: 'USD',
            dateFormat: 'DD/MM/YYYY',
            timeFormat: '24',
            academicYearStart: '04-01',
            academicYearEnd: '03-31',
            features: {
              attendance: true,
              grading: true,
              fees: true,
              library: false,
              transport: false,
              hostel: false,
              timetable: true,
              messaging: true,
              announcements: true,
              reports: true,
            },
            settings: {
              allowParentLogin: true,
              requirePasswordChange: false,
              sessionTimeout: 3600,
              maxLoginAttempts: 5,
              passwordPolicy: {
                minLength: 8,
                requireUppercase: true,
                requireLowercase: true,
                requireNumbers: true,
                requireSymbols: true,
              },
            },
          }));

          set({
            availableTenants: tenants,
            isLoading: false,
            error: null
          });

        } catch (error: any) {
          console.error('Failed to load available tenants:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to load available tenants'
          });
          throw error;
        }
      },

      updateTenantSettings: async (settings: Partial<TenantConfig['settings']>) => {
        const { currentTenant } = get();
        if (!currentTenant) {
          throw new Error('No current tenant to update');
        }

        set({ isLoading: true, error: null });

        try {
          // Validate settings
          if (settings.sessionTimeout && (settings.sessionTimeout < 300 || settings.sessionTimeout > 86400)) {
            throw new Error('Session timeout must be between 5 minutes and 24 hours');
          }

          if (settings.maxLoginAttempts && (settings.maxLoginAttempts < 3 || settings.maxLoginAttempts > 10)) {
            throw new Error('Max login attempts must be between 3 and 10');
          }

          // This would need an API endpoint for updating tenant settings
          // For now, we'll update locally
          const updatedTenant = {
            ...currentTenant,
            settings: {
              ...currentTenant.settings,
              ...settings
            }
          };

          set({
            currentTenant: updatedTenant,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

        } catch (error: any) {
          console.error('Failed to update tenant settings:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to update tenant settings'
          });
          throw error;
        }
      },

      clearError: () => {
        set({ error: null });
      },

      getTenantByCode: async (tenantCode: string): Promise<TenantConfig | null> => {
        try {
          if (!tenantCode || !validator.validateInput(tenantCode)) {
            throw new Error('Invalid tenant code');
          }

          const sanitizedCode = validator.sanitizeInput(tenantCode);
          
          // First check if we have it in available tenants
          const { availableTenants } = get();
          const existingTenant = availableTenants.find(t => t.code.toLowerCase() === sanitizedCode.toLowerCase());
          if (existingTenant) {
            return existingTenant;
          }

          // If not found locally, try to fetch all tenants
          await get().getAvailableTenants();
          const { availableTenants: updatedTenants } = get();
          
          return updatedTenants.find(t => t.code.toLowerCase() === sanitizedCode.toLowerCase()) || null;

        } catch (error) {
          console.error('Failed to get tenant by code:', error);
          return null;
        }
      },
    }),
    {
      name: 'tenant-storage',
      storage: createJSONStorage(() => storage),
      partialize: (state) => ({
        currentTenant: state.currentTenant,
        availableTenants: state.availableTenants,
        lastUpdated: state.lastUpdated
      }),
    }
  )
);

export default useTenantStore;