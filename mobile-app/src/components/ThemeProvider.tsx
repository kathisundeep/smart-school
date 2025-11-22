import React, { createContext, useContext, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { useConfigStore } from '@/stores/useConfigStore';

interface Theme {
  background: string;
  surface: string;
  card: string;
  text: string;
  textSecondary: string;
  primary: string;
  secondary: string;
  accent: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  info: string;
}

const lightTheme: Theme = {
  background: '#f8fafc',
  surface: '#ffffff',
  card: '#ffffff',
  text: '#1f2937',
  textSecondary: '#6b7280',
  primary: '#2563eb',
  secondary: '#dc2626',
  accent: '#10b981',
  border: '#e5e7eb',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
};

const darkTheme: Theme = {
  background: '#111827',
  surface: '#1f2937',
  card: '#1f2937',
  text: '#f9fafb',
  textSecondary: '#9ca3af',
  primary: '#3b82f6',
  secondary: '#ef4444',
  accent: '#10b981',
  border: '#374151',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
};

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const { isDarkMode, setDarkMode, toggleTheme, config } = useConfigStore();

  useEffect(() => {
    // Auto-detect system theme if not manually set
    if (systemColorScheme && !isDarkMode) {
      setDarkMode(systemColorScheme === 'dark');
    }
  }, [systemColorScheme]);

  // Merge school branding colors with theme
  const getTheme = (): Theme => {
    const baseTheme = isDarkMode ? darkTheme : lightTheme;
    
    if (config?.branding) {
      return {
        ...baseTheme,
        primary: config.branding.primaryColor,
        secondary: config.branding.secondaryColor,
        accent: config.branding.accentColor,
        background: config.branding.backgroundColor || baseTheme.background,
        card: config.branding.cardColor || baseTheme.card,
        text: config.branding.textColor || baseTheme.text,
      };
    }
    
    return baseTheme;
  };

  const value: ThemeContextType = {
    theme: getTheme(),
    isDark: isDarkMode,
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}