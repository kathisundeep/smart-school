import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';

export default function Index() {
  const { isAuthenticated, isLoading, user } = useAuthStore();
  const { isDarkMode } = useConfigStore();

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <View 
        style={{ 
          flex: 1, 
          justifyContent: 'center', 
          alignItems: 'center',
          backgroundColor: isDarkMode ? '#111827' : '#ffffff'
        }}
      >
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  // Redirect based on authentication status
  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  // Redirect to main dashboard (role-based content is handled within the dashboard)
  return <Redirect href="/(tabs)/dashboard" />;
}