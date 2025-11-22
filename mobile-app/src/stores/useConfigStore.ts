import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { SchoolConfig, ModuleItem, UserRole } from '@/types/config';
import { configManager } from '@/config/ConfigManager';
import { webStorage } from '@/utils/storage.web';

interface ConfigState {
  config: SchoolConfig | null;
  currentLanguage: string;
  isDarkMode: boolean;
  isLoading: boolean;
  modules: ModuleItem[];
}

interface ConfigActions {
  loadSchoolConfig: (schoolCode: string) => Promise<void>;
  setLanguage: (language: string) => void;
  toggleTheme: () => void;
  setDarkMode: (isDark: boolean) => void;
  getLabel: (key: string) => string;
  updateModulesForRole: (role: UserRole) => void;
  hasPermission: (permission: string, userRole: UserRole) => boolean;
}

export const useConfigStore = create<ConfigState & ConfigActions>()(
  persist(
    (set, get) => ({
      // State
      config: null,
      currentLanguage: 'en',
      isDarkMode: false,
      isLoading: false,
      modules: [],

      // Actions
      loadSchoolConfig: async (schoolCode: string) => {
        set({ isLoading: true });
        
        try {
          await configManager.loadSchoolConfig(schoolCode);
          const config = configManager.getConfig();
          
          set({
            config,
            isLoading: false
          });
        } catch (error) {
          console.error('Failed to load school config:', error);
          set({ isLoading: false });
        }
      },

      setLanguage: (language: string) => {
        set({ currentLanguage: language });
      },

      toggleTheme: () => {
        set(state => ({ isDarkMode: !state.isDarkMode }));
      },

      setDarkMode: (isDark: boolean) => {
        set({ isDarkMode: isDark });
      },

      getLabel: (key: string) => {
        const { currentLanguage } = get();
        return configManager.getLabel(key, currentLanguage);
      },

      updateModulesForRole: (role: UserRole) => {
        const { currentLanguage } = get();
        const modules = configManager.getModulesForRole(role, currentLanguage);
        set({ modules });
      },

      hasPermission: (permission: string, userRole: UserRole) => {
        return configManager.hasPermission(userRole, permission);
      }
    }),
    {
      name: 'config-storage',
      storage: createJSONStorage(() => webStorage),
      partialize: (state) => ({ 
        currentLanguage: state.currentLanguage,
        isDarkMode: state.isDarkMode 
      }),
    }
  )
);