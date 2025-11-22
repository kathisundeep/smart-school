import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { ModuleGrid } from '@/components/ModuleGrid';

export default function Dashboard() {
  const { user } = useAuthStore();
  const { config, getLabel, updateModulesForRole, modules } = useConfigStore();
  const { theme, isDark } = useTheme();
  const [refreshing, setRefreshing] = React.useState(false);
  
  const headerScale = useSharedValue(1);
  const contentOpacity = useSharedValue(0);

  useEffect(() => {
    if (user) {
      updateModulesForRole(user.role);
      contentOpacity.value = withSpring(1, { duration: 800 });
    }
  }, [user]);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    
    // Trigger haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    // Animate header
    headerScale.value = withSpring(0.95, { duration: 300 }, () => {
      headerScale.value = withSpring(1, { duration: 300 });
    });
    
    // Simulate refresh
    setTimeout(() => {
      setRefreshing(false);
      if (user) {
        updateModulesForRole(user.role);
      }
    }, 1500);
  }, [user]);

  const headerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: headerScale.value }],
  }));

  const contentAnimatedStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
  }));

  if (!user || !config) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.text }]}>
            Loading...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getRoleDisplayName = () => {
    switch (user.role) {
      case 'student': return 'Student';
      case 'parent': return 'Parent';
      case 'teacher': return 'Teacher';
      case 'management': return 'Management';
      case 'admin': return 'Administrator';
      case 'super_admin': return 'Super Admin';
      default: return 'User';
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <Animated.View style={[headerAnimatedStyle]}>
          <View style={[styles.headerGradient, { backgroundColor: theme.primary + '10' }]}>
            <BlurView intensity={20} style={styles.headerBlur}>
              <View style={styles.header}>
                <View style={styles.schoolBranding}>
                  {config.branding.logo ? (
                    <Image 
                      source={{ uri: config.branding.logo }}
                      style={styles.schoolLogo}
                    />
                  ) : (
                    <View style={[styles.logoPlaceholder, { backgroundColor: theme.primary }]}>
                      <Text style={styles.logoText}>📚</Text>
                    </View>
                  )}
                  <Text style={[styles.schoolName, { color: theme.text }]}>
                    {config.branding.schoolName}
                  </Text>
                </View>
                
                <TouchableOpacity 
                  style={[styles.profileButton, { backgroundColor: theme.card }]}
                  onPress={() => {/* Navigate to profile */}}
                >
                  <Text style={styles.profileInitial}>
                    {user.name.charAt(0).toUpperCase()}
                  </Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.welcomeSection}>
                <Text style={[styles.greeting, { color: theme.textSecondary }]}>
                  {getGreeting()}, {user.name}
                </Text>
                <Text style={[styles.roleText, { color: theme.text }]}>
                  {getRoleDisplayName()} {getLabel('dashboard')}
                </Text>
              </View>
            </BlurView>
          </View>
        </Animated.View>

        {/* Quick Stats */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.statNumber, { color: theme.primary }]}>85%</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              {getLabel('attendance')}
            </Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.statNumber, { color: theme.accent }]}>12</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              Pending Tasks
            </Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.statNumber, { color: theme.warning }]}>3</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              {getLabel('notifications')}
            </Text>
          </View>
        </View>

        {/* Modules Grid */}
        <Animated.View style={[contentAnimatedStyle]}>
          <View style={styles.modulesSection}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Quick Access
            </Text>
            <ModuleGrid modules={modules} />
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '500',
  },
  headerGradient: {
    paddingTop: 20,
  },
  headerBlur: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  schoolBranding: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  schoolLogo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    marginRight: 12,
  },
  logoPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  logoText: {
    fontSize: 20,
  },
  schoolName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileInitial: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2563eb',
  },
  welcomeSection: {
    marginBottom: 10,
  },
  greeting: {
    fontSize: 14,
    marginBottom: 4,
  },
  roleText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  modulesSection: {
    paddingTop: 10,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
});