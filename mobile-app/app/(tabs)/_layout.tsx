import { Text } from 'react-native';
import { Tabs } from 'expo-router';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';

// All available tab screens
const ALL_SCREENS = [
  'dashboard',
  'attendance',
  'assignments',
  'fees',
  'notifications',
  'events',
  'transport',
  'results',
  'timetable',
  'leave-request',
  'messages',
  'profile',
  'edit-quick-access',
  'digital-content',
  'appointments',
  'support',
  'announcements',
  'hostel',
  'discipline',
  'teacher-hub',
  'school-management',
  'staff-directory',
];

export default function TabLayout() {
  const user = useAuthStore(state => state.user);
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  if (!user) return null;

  // Role-specific tabs to show in the tab bar
  const getVisibleTabsForRole = (): string[] => {
    switch (user.role) {
      case 'student':
        return ['dashboard', 'assignments', 'attendance', 'notifications', 'profile'];
      case 'parent':
        return ['dashboard', 'attendance', 'fees', 'notifications', 'profile'];
      case 'teacher':
        return ['dashboard', 'attendance', 'assignments', 'notifications', 'profile'];
      case 'management':
      case 'admin':
        return ['dashboard', 'attendance', 'fees', 'notifications', 'profile'];
      case 'principal':
        return ['dashboard', 'attendance', 'fees', 'notifications', 'profile'];
      case 'vendor':
        return ['dashboard', 'fees', 'notifications', 'profile'];
      case 'transport':
        return ['dashboard', 'notifications', 'profile'];
      case 'super_admin':
        return ['dashboard', 'profile'];
      default:
        return ['dashboard', 'attendance', 'profile'];
    }
  };

  const visibleTabs = getVisibleTabsForRole();

  const getTabIcon = (name: string): string => {
    switch (name) {
      case 'dashboard': return '📊';
      case 'attendance': return '📋';
      case 'assignments': return '📝';
      case 'fees': return '💰';
      case 'notifications': return '🔔';
      case 'profile': return '👤';
      default: return '📱';
    }
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopWidth: 0,
          borderTopColor: 'transparent',
          elevation: 0,
          shadowOpacity: 0,
          shadowOffset: { width: 0, height: 0 },
          shadowRadius: 0,
          paddingTop: 0,
          paddingBottom: 8,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
          marginBottom: 4,
        },
      }}
    >
      {ALL_SCREENS.map(screenName => {
        const isVisible = visibleTabs.includes(screenName);
        const isFullScreen = screenName === 'edit-quick-access';
        return (
          <Tabs.Screen
            key={screenName}
            name={screenName}
            options={{
              title: getLabel(screenName),
              href: isVisible ? undefined : null, // Hide from tab bar but keep navigable
              tabBarStyle: isFullScreen ? { display: 'none' } : undefined, // Hide tab bar for full-screen pages
              tabBarIcon: isVisible ? ({ color, focused }) => (
                <Text style={{
                  fontSize: focused ? 24 : 20,
                  opacity: focused ? 1 : 0.7
                }}>
                  {getTabIcon(screenName)}
                </Text>
              ) : undefined,
            }}
          />
        );
      })}
    </Tabs>
  );
}