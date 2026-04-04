import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MOCK_SCHOOLS } from '@/services/mockAuthService';
import { ModuleGrid } from '@/components/ModuleGrid';
import { useQuickAccessStore } from '@/stores/useQuickAccessStore';

const { width } = Dimensions.get('window');

// Route mapping for all modules - ensures navigation always uses latest routes
const MODULE_ROUTES: Record<string, string> = {
  dashboard: '/(tabs)/dashboard',
  attendance: '/(tabs)/attendance',
  classwork: '/(tabs)/attendance',
  absenteeism: '/(tabs)/attendance',
  fees: '/(tabs)/fees',
  notifications: '/(tabs)/notifications',
  circular: '/(tabs)/announcements',
  announcements: '/(tabs)/announcements',
  assignments: '/(tabs)/assignments',
  homework: '/(tabs)/assignments',
  profile: '/(tabs)/profile',
  settings: '/(tabs)/profile',
  support: '/(tabs)/support',
  appointments: '/(tabs)/appointments',
  events: '/(tabs)/events',
  transport: '/(tabs)/transport',
  results: '/(tabs)/results',
  progress_report: '/(tabs)/results',
  timetable: '/(tabs)/timetable',
  exams: '/(tabs)/timetable',
  exam_timetable: '/(tabs)/timetable',
  calendar: '/(tabs)/timetable',
  leave_request: '/(tabs)/leave-request',
  messages: '/(tabs)/messages',
  digital_content: '/(tabs)/digital-content',
  library: '/(tabs)/digital-content',
  online_classes: '/(tabs)/digital-content',
  hostel: '/(tabs)/hostel',
  discipline: '/(tabs)/discipline',
  teacher_hub: '/(tabs)/teacher-hub',
  salary: '/(tabs)/teacher-hub',
  payslip: '/(tabs)/teacher-hub',
  school_management: '/(tabs)/school-management',
  staff_directory: '/(tabs)/staff-directory',
};

interface DashboardStats {
  attendance: number;
  pendingHomework: number;
  unreadNotifications: number;
  upcomingEvents: number;
  totalFeesPending?: number;
  // Teacher-specific stats
  classesToday?: number;
  attendanceNotMarked?: number;
  pendingAssignmentsToGrade?: number;
  upcomingExams?: number;
}

export default function Dashboard() {
  const { user, logout } = useAuthStore();
  const { config, getLabel, updateModulesForRole, modules } = useConfigStore();
  const { theme, isDark } = useTheme();
  const { customModules, isCustomized } = useQuickAccessStore();
  const [refreshing, setRefreshing] = React.useState(false);
  const [showSideMenu, setShowSideMenu] = React.useState(false);
  const [studentDetails, setStudentDetails] = React.useState<any[]>([]);
  const [dashboardStats, setDashboardStats] = React.useState<DashboardStats>({
    attendance: 0,
    pendingHomework: 0,
    unreadNotifications: 0,
    upcomingEvents: 0,
    totalFeesPending: 0,
  });
  const [isLoadingStats, setIsLoadingStats] = React.useState(true);

  // Get display modules - use custom if available, otherwise use default
  const displayModules = useMemo(() => {
    if (isCustomized && customModules.length > 0) {
      // Filter to only enabled modules and sort by order
      // IMPORTANT: Always use MODULE_ROUTES to get the latest routes
      // This ensures navigation works even if stored routes are stale
      return customModules
        .filter(mod => mod.enabled)
        .sort((a, b) => a.order - b.order)
        .map(mod => ({
          id: mod.id,
          labelKey: mod.labelKey,
          icon: mod.icon,
          // Use MODULE_ROUTES for current route, fallback to stored route, then dashboard
          route: MODULE_ROUTES[mod.id] || mod.route || '/(tabs)/dashboard',
          enabled: mod.enabled,
          order: mod.order,
        }));
    }
    return modules;
  }, [isCustomized, customModules, modules]);

  const headerScale = useSharedValue(1);
  const contentOpacity = useSharedValue(0);
  const sideMenuTranslateX = useSharedValue(-width);

  const loadDashboardData = async () => {
    if (!user) return;

    try {
      setIsLoadingStats(true);
      const { MockApiService } = await import('@/services/mockApiService');

      // Load dashboard stats
      const stats = await MockApiService.getDashboardStats(user.id, user.role);
      setDashboardStats(stats);

      // Load student details for parents
      if (user.role === 'parent' && user.children) {
        const students = await MockApiService.getStudentDetails(user.children);
        setStudentDetails(students);
      }

      console.log('Dashboard: Stats loaded:', stats);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoadingStats(false);
    }
  };

  useEffect(() => {
    const loadConfigAndModules = async () => {
      if (user) {
        try {
          // Always load school configuration - use schoolCode if available, otherwise default
          const { loadSchoolConfig } = useConfigStore.getState();
          const schoolCode = user.schoolCode || 'default';
          console.log('Dashboard: Loading config for school:', schoolCode);
          await loadSchoolConfig(schoolCode);

          // Then update modules for the user's role
          updateModulesForRole(user.role);

          // Load dashboard data from API
          await loadDashboardData();

          // Get fresh modules count from store
          const currentModules = useConfigStore.getState().modules;
          console.log('Dashboard: Config loaded and modules updated for role:', user.role);
          console.log('Dashboard: Number of modules:', currentModules.length);
          contentOpacity.value = withSpring(1, { duration: 800 });
        } catch (error) {
          console.error('Failed to load config and modules:', error);
          // Still show modules even if config loading fails
          updateModulesForRole(user.role);
          const currentModules = useConfigStore.getState().modules;
          console.log('Dashboard: Fallback modules loaded for role:', user.role);
          console.log('Dashboard: Number of fallback modules:', currentModules.length);
          contentOpacity.value = withSpring(1, { duration: 800 });
        }
      }
    };

    loadConfigAndModules();
  }, [user]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);

    // Trigger haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Animate header
    headerScale.value = withSpring(0.95, { duration: 300 }, () => {
      headerScale.value = withSpring(1, { duration: 300 });
    });

    // Reload data from API
    await loadDashboardData();

    setRefreshing(false);
    if (user) {
      updateModulesForRole(user.role);
    }
  }, [user]);

  const headerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: headerScale.value }],
  }));

  const contentAnimatedStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
  }));

  const sideMenuAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sideMenuTranslateX.value }],
  }));

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getRoleDisplayName = () => {
    switch (user?.role) {
      case 'student': return 'Student';
      case 'parent': return 'Parent';
      case 'teacher': return 'Teacher';
      case 'management': return 'Management';
      case 'admin': return 'Administrator';
      case 'super_admin': return 'Super Admin';
      case 'principal': return 'Principal';
      case 'vendor': return 'Vendor';
      case 'transport': return 'Transport';
      case 'super_admin': return 'Super Admin';
      default: return 'User';
    }
  };

  const toggleSideMenu = () => {
    setShowSideMenu(!showSideMenu);
    sideMenuTranslateX.value = withSpring(showSideMenu ? -width : 0, {
      duration: 300,
    });
  };

  const renderStudentCard = (student: any) => (
    <View key={student.id} style={[styles.studentCard, { backgroundColor: theme.card }]}>
      <Image
        source={{ uri: student.profilePicture }}
        style={styles.studentAvatar}
      />
      <View style={styles.studentInfo}>
        <Text style={[styles.studentName, { color: theme.text }]}>{student.name}</Text>
        <Text style={[styles.studentDetails, { color: theme.textSecondary }]}>
          ID: {student.studentId} | Roll: {student.rollNumber}
        </Text>
        <Text style={[styles.studentGrade, { color: theme.primary }]}>
          {student.grade} - Section {student.section}
        </Text>
      </View>
    </View>
  );

  const renderDashboardCard = (title: string, value: string, subtitle: string, icon: string, color: string, route?: string) => (
    <TouchableOpacity
      style={[styles.dashboardCard, { backgroundColor: theme.card }]}
      onPress={() => route && router.push(route as any)}
      activeOpacity={route ? 0.7 : 1}
    >
      <View style={[styles.cardIcon, { backgroundColor: color + '20' }]}>
        <Text style={styles.cardIconText}>{icon}</Text>
      </View>
      <View style={styles.cardContent}>
        <Text style={[styles.cardValue, { color }]}>{value}</Text>
        <Text style={[styles.cardTitle, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.cardSubtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
      </View>
    </TouchableOpacity>
  );

  // Loading state - shown when user or config is not available
  if (!user || !config) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.text }]}>
            Loading...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header with Hamburger Menu */}
      <View style={[styles.headerBar, { backgroundColor: theme.card }]}>
        <TouchableOpacity onPress={toggleSideMenu} style={styles.hamburgerButton}>
          <Text style={[styles.hamburgerIcon, { color: theme.text }]}>☰</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Dashboard</Text>
        <TouchableOpacity style={styles.notificationButton}>
          <Text style={[styles.notificationIcon, { color: theme.primary }]}>🔔</Text>
        </TouchableOpacity>
      </View>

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
        style={styles.scrollView}
      >
        {/* Student Cards for Parents */}
        {user?.role === 'parent' && studentDetails.length > 0 && (
          <View style={styles.studentsSection}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              My Children
            </Text>
            {studentDetails.map(renderStudentCard)}
          </View>
        )}

        {/* Greeting Section */}
        <View style={styles.greetingSection}>
          <Text style={[styles.greeting, { color: theme.text }]}>
            {getGreeting()}, {user?.name.split(' ')[0]}! 👋
          </Text>
          <Text style={[styles.roleText, { color: theme.textSecondary }]}>
            Welcome to your {getRoleDisplayName().toLowerCase()} portal
          </Text>
        </View>

        {/* Dashboard Cards */}
        {user?.role === 'super_admin' ? (
          /* Super Admin View */
          <View style={styles.cardsContainer}>
            {(() => {
              const totalSchools = MOCK_SCHOOLS.length;
              const totalStudents = MOCK_SCHOOLS.reduce((s, sc) => s + sc.studentsCount, 0);
              const activeSchools = MOCK_SCHOOLS.filter(s => s.status === 'active');
              const expiredSchools = MOCK_SCHOOLS.filter(s => s.status === 'expired');
              const trialSchools = MOCK_SCHOOLS.filter(s => s.status === 'trial');
              const monthlyRevenue = activeSchools.reduce((s, sc) => s + sc.monthlyFee, 0);
              return (<>
                <View style={styles.cardRow}>
                  {renderDashboardCard(
                    "Total Schools",
                    String(totalSchools),
                    "Registered",
                    "🏫",
                    theme.primary,
                    '/(tabs)/school-management?filter=all'
                  )}
                  {renderDashboardCard(
                    "Total Students",
                    totalStudents.toLocaleString(),
                    "Across All Schools",
                    "🎓",
                    theme.success || '#10b981',
                    '/(tabs)/school-management?filter=all'
                  )}
                </View>
                <View style={styles.cardRow}>
                  {renderDashboardCard(
                    "Active",
                    String(activeSchools.length),
                    "Schools",
                    "✅",
                    '#22c55e',
                    '/(tabs)/school-management?filter=active'
                  )}
                  {renderDashboardCard(
                    "Revenue",
                    `₹${monthlyRevenue.toLocaleString()}`,
                    "Monthly",
                    "💰",
                    theme.warning || '#f59e0b',
                    '/(tabs)/school-management?filter=active'
                  )}
                </View>
                <View style={styles.cardRow}>
                  {renderDashboardCard(
                    "Expired",
                    String(expiredSchools.length),
                    "Schools",
                    "⚠️",
                    theme.error || '#ef4444',
                    '/(tabs)/school-management?filter=expired'
                  )}
                  {renderDashboardCard(
                    "On Trial",
                    String(trialSchools.length),
                    "Schools",
                    "🔄",
                    theme.accent || '#8b5cf6',
                    '/(tabs)/school-management?filter=trial'
                  )}
                </View>
              </>);
            })()}

            {/* Quick Actions */}
            <View style={styles.quickActionsSection}>
              <Text style={[styles.quickActionsTitle, { color: theme.text }]}>Quick Actions</Text>
              <View style={styles.quickActionsRow}>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.primary }]}
                  onPress={() => router.push('/(tabs)/school-management')}
                >
                  <Text style={styles.quickActionIcon}>🏫</Text>
                  <Text style={styles.quickActionText}>Manage Schools</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.success || '#10b981' }]}
                  onPress={() => router.push('/(tabs)/school-management?action=add')}
                >
                  <Text style={styles.quickActionIcon}>➕</Text>
                  <Text style={styles.quickActionText}>Add School</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.quickActionsRow}>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.accent || '#8b5cf6' }]}
                  onPress={() => router.push('/(tabs)/school-management?action=plans')}
                >
                  <Text style={styles.quickActionIcon}>📋</Text>
                  <Text style={styles.quickActionText}>Manage Plans</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.warning || '#f59e0b' }]}
                  onPress={() => router.push('/(tabs)/school-management?action=notify')}
                >
                  <Text style={styles.quickActionIcon}>📢</Text>
                  <Text style={styles.quickActionText}>Send Notification</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : user?.role === 'teacher' ? (
          <View style={styles.cardsContainer}>
            <View style={styles.cardRow}>
              {renderDashboardCard(
                "Today's Classes",
                isLoadingStats ? "..." : String(dashboardStats.classesToday || 4),
                "Scheduled",
                "📚",
                theme.primary,
                '/(tabs)/timetable'
              )}
              {renderDashboardCard(
                "Attendance",
                isLoadingStats ? "..." : String(dashboardStats.attendanceNotMarked || 2),
                "Not Marked",
                "✅",
                dashboardStats.attendanceNotMarked && dashboardStats.attendanceNotMarked > 0 ? (theme.error || '#ef4444') : theme.success,
                '/(tabs)/attendance'
              )}
            </View>
            <View style={styles.cardRow}>
              {renderDashboardCard(
                "To Grade",
                isLoadingStats ? "..." : String(dashboardStats.pendingAssignmentsToGrade || 8),
                "Assignments",
                "📝",
                theme.warning,
                '/(tabs)/assignments'
              )}
              {renderDashboardCard(
                "Exams",
                isLoadingStats ? "..." : String(dashboardStats.upcomingExams || 3),
                "This Week",
                "📋",
                theme.accent,
                '/(tabs)/timetable'
              )}
            </View>
            <View style={styles.cardRow}>
              {renderDashboardCard(
                "Notifications",
                isLoadingStats ? "..." : String(dashboardStats.unreadNotifications),
                "Unread",
                "🔔",
                theme.primary,
                '/(tabs)/notifications'
              )}
              {renderDashboardCard(
                "Events",
                isLoadingStats ? "..." : String(dashboardStats.upcomingEvents),
                "Upcoming",
                "📅",
                theme.accent,
                '/(tabs)/events'
              )}
            </View>

            {/* Teacher Quick Actions */}
            <View style={styles.quickActionsSection}>
              <Text style={[styles.quickActionsTitle, { color: theme.text }]}>Quick Actions</Text>
              <View style={styles.quickActionsRow}>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.primary }]}
                  onPress={() => router.push('/(tabs)/attendance')}
                >
                  <Text style={styles.quickActionIcon}>✅</Text>
                  <Text style={styles.quickActionText}>Mark Attendance</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.success }]}
                  onPress={() => router.push('/(tabs)/assignments')}
                >
                  <Text style={styles.quickActionIcon}>📝</Text>
                  <Text style={styles.quickActionText}>Create Assignment</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.quickActionsRow}>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.warning }]}
                  onPress={() => router.push('/(tabs)/results')}
                >
                  <Text style={styles.quickActionIcon}>📊</Text>
                  <Text style={styles.quickActionText}>Enter Marks</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.accent }]}
                  onPress={() => router.push('/(tabs)/announcements')}
                >
                  <Text style={styles.quickActionIcon}>📢</Text>
                  <Text style={styles.quickActionText}>Announcement</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (user?.role === 'principal' || user?.role === 'admin' || user?.role === 'management') ? (
          /* Dashboard Cards - Principal View */
          <View style={styles.cardsContainer}>
            <View style={styles.cardRow}>
              {renderDashboardCard(
                "Total Students",
                isLoadingStats ? "..." : "1,245",
                "Enrolled",
                "🎓",
                theme.primary,
                '/(tabs)/attendance'
              )}
              {renderDashboardCard(
                "Total Teachers",
                isLoadingStats ? "..." : "68",
                "Staff Members",
                "👨‍🏫",
                theme.success,
                '/(tabs)/staff-directory'
              )}
            </View>
            <View style={styles.cardRow}>
              {renderDashboardCard(
                "Fee Collection",
                isLoadingStats ? "..." : "78%",
                "This Quarter",
                "💰",
                theme.warning,
                '/(tabs)/fees'
              )}
              {renderDashboardCard(
                "Attendance",
                isLoadingStats ? "..." : `${dashboardStats.attendance || 94}%`,
                "School Average",
                "📊",
                theme.success,
                '/(tabs)/attendance'
              )}
            </View>
            <View style={styles.cardRow}>
              {renderDashboardCard(
                "Notifications",
                isLoadingStats ? "..." : String(dashboardStats.unreadNotifications),
                "Unread",
                "🔔",
                theme.primary,
                '/(tabs)/notifications'
              )}
              {renderDashboardCard(
                "Events",
                isLoadingStats ? "..." : String(dashboardStats.upcomingEvents),
                "Upcoming",
                "📅",
                theme.accent,
                '/(tabs)/events'
              )}
            </View>

            {/* Principal Quick Actions */}
            <View style={styles.quickActionsSection}>
              <Text style={[styles.quickActionsTitle, { color: theme.text }]}>Quick Actions</Text>
              <View style={styles.quickActionsRow}>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.primary }]}
                  onPress={() => router.push('/(tabs)/attendance')}
                >
                  <Text style={styles.quickActionIcon}>📋</Text>
                  <Text style={styles.quickActionText}>View Attendance</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.success }]}
                  onPress={() => router.push('/(tabs)/fees')}
                >
                  <Text style={styles.quickActionIcon}>💰</Text>
                  <Text style={styles.quickActionText}>Fee Reports</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.quickActionsRow}>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.warning }]}
                  onPress={() => router.push('/(tabs)/results')}
                >
                  <Text style={styles.quickActionIcon}>📊</Text>
                  <Text style={styles.quickActionText}>Exam Results</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.quickActionButton, { backgroundColor: theme.accent }]}
                  onPress={() => router.push('/(tabs)/announcements')}
                >
                  <Text style={styles.quickActionIcon}>📢</Text>
                  <Text style={styles.quickActionText}>Announcement</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : user?.role === 'vendor' ? (
          /* Dashboard Cards - Vendor View */
          <View style={styles.cardsContainer}>
            <View style={styles.cardRow}>
              {renderDashboardCard(
                "Invoices Pending",
                isLoadingStats ? "..." : "5",
                "Awaiting Payment",
                "📄",
                theme.warning,
                '/(tabs)/fees'
              )}
              {renderDashboardCard(
                "Amount Due",
                isLoadingStats ? "..." : "₹1,25,000",
                "Outstanding",
                "💰",
                theme.error || '#ef4444',
                '/(tabs)/fees'
              )}
            </View>
            <View style={styles.cardRow}>
              {renderDashboardCard(
                "Transport Routes",
                isLoadingStats ? "..." : "12",
                "Active",
                "🚌",
                theme.success,
                '/(tabs)/transport'
              )}
              {renderDashboardCard(
                "Payments Received",
                isLoadingStats ? "..." : "₹4,50,000",
                "This Month",
                "✅",
                theme.primary,
                '/(tabs)/fees'
              )}
            </View>
            <View style={styles.cardRow}>
              {renderDashboardCard(
                "Notifications",
                isLoadingStats ? "..." : String(dashboardStats.unreadNotifications),
                "Unread",
                "🔔",
                theme.primary,
                '/(tabs)/notifications'
              )}
              {renderDashboardCard(
                "Support Tickets",
                isLoadingStats ? "..." : "3",
                "Open",
                "🎧",
                theme.accent,
                '/(tabs)/support'
              )}
            </View>
          </View>
        ) : (
          /* Dashboard Cards - Student/Parent View */
          <View style={styles.cardsContainer}>
            <View style={styles.cardRow}>
              {renderDashboardCard(
                "Attendance",
                isLoadingStats ? "..." : `${dashboardStats.attendance}%`,
                "This Month",
                "📊",
                theme.success,
                '/(tabs)/attendance'
              )}
              {renderDashboardCard(
                "Pending Tasks",
                isLoadingStats ? "..." : String(dashboardStats.pendingHomework),
                "Due Soon",
                "📝",
                theme.warning,
                '/(tabs)/assignments'
              )}
            </View>
            <View style={styles.cardRow}>
              {renderDashboardCard(
                "Notifications",
                isLoadingStats ? "..." : String(dashboardStats.unreadNotifications),
                "Unread",
                "🔔",
                theme.primary,
                '/(tabs)/notifications'
              )}
              {renderDashboardCard(
                "Events",
                isLoadingStats ? "..." : String(dashboardStats.upcomingEvents),
                "Upcoming",
                "📅",
                theme.accent,
                '/(tabs)/events'
              )}
            </View>
            {user?.role === 'parent' && dashboardStats.totalFeesPending !== undefined && dashboardStats.totalFeesPending > 0 && (
              <View style={styles.cardRow}>
                {renderDashboardCard(
                  "Fees Due",
                  isLoadingStats ? "..." : `₹${dashboardStats.totalFeesPending.toLocaleString()}`,
                  "Pending Payment",
                  "💰",
                  theme.error || '#ef4444',
                  '/(tabs)/fees'
                )}
                <View style={{ flex: 1, marginHorizontal: 5 }} />
              </View>
            )}
          </View>
        )}

        {/* Modules Grid - hidden for super_admin */}
        {user?.role !== 'super_admin' && (
          <Animated.View style={[contentAnimatedStyle]}>
            <View style={styles.modulesSection}>
              <View style={styles.quickAccessHeader}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Quick Access
                </Text>
                <TouchableOpacity
                  style={[styles.editButton, { backgroundColor: theme.primary + '20' }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push('/(tabs)/edit-quick-access');
                  }}
                >
                  <Text style={[styles.editButtonText, { color: theme.primary }]}>Edit</Text>
                </TouchableOpacity>
              </View>
              <ModuleGrid modules={displayModules} />
            </View>
          </Animated.View>
        )}
      </ScrollView>

      {/* Side Menu */}
      <Animated.View style={[styles.sideMenu, sideMenuAnimatedStyle, { backgroundColor: theme.card }]}>
        <View style={styles.sideMenuHeader}>
          <Text style={[styles.sideMenuTitle, { color: theme.text }]}>Menu</Text>
          <TouchableOpacity onPress={toggleSideMenu}>
            <Text style={[styles.closeButton, { color: theme.text }]}>×</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.sideMenuContent}>
          {user?.role === 'super_admin' ? (
            <>
              {[
                { icon: '🏫', label: 'Manage Schools', route: '/(tabs)/school-management' },
                { icon: '➕', label: 'Add School', route: '/(tabs)/school-management?action=add' },
                { icon: '📋', label: 'Subscription Plans', route: '/(tabs)/school-management?action=plans' },
                { icon: '📢', label: 'Send Notification', route: '/(tabs)/school-management?action=notify' },
                { icon: '👤', label: 'Profile', route: '/(tabs)/profile' },
              ].map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.sideMenuItem}
                  onPress={() => {
                    setShowSideMenu(false);
                    sideMenuTranslateX.value = withSpring(-width);
                    router.push(item.route as any);
                  }}
                >
                  <Text style={styles.sideMenuIcon}>{item.icon}</Text>
                  <Text style={[styles.sideMenuText, { color: theme.text }]}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </>
          ) : (
            <>
              {modules.map((module, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.sideMenuItem}
                  onPress={() => {
                    setShowSideMenu(false);
                    sideMenuTranslateX.value = withSpring(-width);
                    if (module.route) {
                      router.push(module.route);
                    }
                  }}
                >
                  <Text style={styles.sideMenuIcon}>{module.icon}</Text>
                  <Text style={[styles.sideMenuText, { color: theme.text }]}>
                    {getLabel(module.labelKey)}
                  </Text>
                </TouchableOpacity>
              ))}

              {/* Divider */}
              <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />

              {/* Edit Quick Access */}
              <TouchableOpacity
                style={styles.sideMenuItem}
                onPress={() => {
                  setShowSideMenu(false);
                  sideMenuTranslateX.value = withSpring(-width);
                  router.push('/(tabs)/edit-quick-access');
                }}
              >
                <Text style={styles.sideMenuIcon}>✏️</Text>
                <Text style={[styles.sideMenuText, { color: theme.text }]}>
                  Edit Quick Access
                </Text>
              </TouchableOpacity>
            </>
          )}

          {/* Divider */}
          <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />

          {/* Logout */}
          <TouchableOpacity
            style={[styles.sideMenuItem, styles.logoutMenuItem]}
            onPress={async () => {
              setShowSideMenu(false);
              sideMenuTranslateX.value = withSpring(-width);
              await logout();
              router.replace('/(auth)/login');
            }}
          >
            <Text style={styles.sideMenuIcon}>🚪</Text>
            <Text style={[styles.sideMenuText, { color: theme.error }]}>
              Logout
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>

      {/* Overlay */}
      {showSideMenu && (
        <TouchableOpacity 
          style={styles.overlay} 
          onPress={toggleSideMenu}
          activeOpacity={1}
        />
      )}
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
  quickAccessHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  menuDivider: {
    height: 1,
    marginVertical: 10,
    marginHorizontal: 15,
  },
  // New styles for improved dashboard
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  hamburgerButton: {
    padding: 5,
  },
  hamburgerIcon: {
    fontSize: 24,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  notificationButton: {
    padding: 5,
  },
  notificationIcon: {
    fontSize: 20,
  },
  scrollView: {
    flex: 1,
  },
  studentsSection: {
    padding: 20,
    paddingBottom: 10,
  },
  studentCard: {
    flexDirection: 'row',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  studentAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 15,
  },
  studentInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  studentName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  studentDetails: {
    fontSize: 14,
    marginBottom: 2,
  },
  studentGrade: {
    fontSize: 16,
    fontWeight: '600',
  },
  greetingSection: {
    padding: 20,
    paddingBottom: 10,
  },
  cardsContainer: {
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  dashboardCard: {
    flex: 1,
    flexDirection: 'row',
    padding: 15,
    borderRadius: 12,
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    alignItems: 'center',
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardIconText: {
    fontSize: 18,
  },
  cardContent: {
    flex: 1,
  },
  cardValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 1,
  },
  cardSubtitle: {
    fontSize: 11,
  },
  // Quick Actions for Teachers
  quickActionsSection: {
    marginTop: 10,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  quickActionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 10,
  },
  quickActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  quickActionIcon: {
    fontSize: 16,
  },
  quickActionText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  sideMenu: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: width * 0.8,
    height: '100%',
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sideMenuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sideMenuTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    fontSize: 30,
    fontWeight: 'bold',
  },
  sideMenuContent: {
    flex: 1,
  },
  sideMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  sideMenuIcon: {
    fontSize: 20,
    marginRight: 15,
  },
  sideMenuText: {
    fontSize: 16,
  },
  logoutMenuItem: {
    marginTop: 'auto' as any,
    borderBottomWidth: 0,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: width,
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 999,
  },
});