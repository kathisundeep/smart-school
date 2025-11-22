import { Text } from 'react-native';
import { Tabs } from 'expo-router';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';

export default function TabLayout() {
  const user = useAuthStore(state => state.user);
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  if (!user) return null;

  // Role-specific tab configuration
  const getTabsForRole = () => {
    switch (user.role) {
      case 'student':
        return [
          { name: 'dashboard', title: getLabel('dashboard'), icon: '📊' },
          { name: 'attendance', title: getLabel('attendance'), icon: '📋' },
          { name: 'assignments', title: getLabel('assignments'), icon: '📝' },
          { name: 'timetable', title: getLabel('timetable'), icon: '🕐' },
          { name: 'profile', title: getLabel('profile'), icon: '👤' },
        ];
      case 'parent':
        return [
          { name: 'dashboard', title: getLabel('dashboard'), icon: '📊' },
          { name: 'attendance', title: getLabel('attendance'), icon: '📋' },
          { name: 'fees', title: getLabel('fees'), icon: '💰' },
          { name: 'notifications', title: getLabel('notifications'), icon: '🔔' },
          { name: 'profile', title: getLabel('profile'), icon: '👤' },
        ];
      case 'teacher':
        return [
          { name: 'dashboard', title: getLabel('dashboard'), icon: '📊' },
          { name: 'attendance', title: getLabel('attendance'), icon: '📋' },
          { name: 'assignments', title: getLabel('assignments'), icon: '📝' },
          { name: 'classes', title: 'Classes', icon: '🏫' },
          { name: 'profile', title: getLabel('profile'), icon: '👤' },
        ];
      case 'management':
      case 'admin':
        return [
          { name: 'dashboard', title: getLabel('dashboard'), icon: '📊' },
          { name: 'students', title: 'Students', icon: '👥' },
          { name: 'staff', title: 'Staff', icon: '👨‍🏫' },
          { name: 'reports', title: 'Reports', icon: '📈' },
          { name: 'settings', title: getLabel('settings'), icon: '⚙️' },
        ];
      default:
        return [
          { name: 'dashboard', title: getLabel('dashboard'), icon: '📊' },
          { name: 'profile', title: getLabel('profile'), icon: '👤' },
        ];
    }
  };

  const tabs = getTabsForRole();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          paddingTop: 8,
          paddingBottom: 8,
          height: 70,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
          marginBottom: 4,
        },
      }}
    >
      {tabs.map(tab => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, focused }) => (
              <Text style={{ 
                fontSize: focused ? 24 : 20, 
                opacity: focused ? 1 : 0.7 
              }}>
                {tab.icon}
              </Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}