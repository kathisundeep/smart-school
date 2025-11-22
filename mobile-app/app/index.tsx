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
    return <Redirect href="/login" />;
  }

  // Redirect to role-specific dashboard
  const dashboardRoute = user?.role === 'super_admin' 
    ? '/super-admin/dashboard'
    : `/${user?.role}/dashboard`;
    
  return <Redirect href={dashboardRoute} />;
}