import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  Dimensions,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

// ============ Types ============

interface Teacher {
  id: string;
  name: string;
  subject: string;
  email: string;
  phone: string;
  avatar: string;
  qualification: string;
  experience: string;
  isClassTeacher: boolean;
}

interface ClassMapping {
  classId: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  isClassTeacher: boolean;
}

interface FeedbackItem {
  id: string;
  type: 'appreciation' | 'complaint' | 'evaluation';
  from: string;
  fromRole: 'parent' | 'principal' | 'management';
  date: string;
  message: string;
  status?: 'resolved' | 'pending' | 'under_review';
}

// ============ Seed Data ============

const SUBJECT_COLORS: Record<string, string> = {
  Mathematics: '#0891b2',
  English: '#be185d',
  Science: '#059669',
  'Social Studies': '#f59e0b',
  Hindi: '#ef4444',
  'Computer Science': '#6366f1',
};

const SEED_DETAILS: Record<string, { joiningDate: string; employeeId: string }> = {
  'teacher-1': { joiningDate: '2011-06-15', employeeId: 'EMP-2011-001' },
  'teacher-2': { joiningDate: '2016-04-01', employeeId: 'EMP-2016-002' },
  'teacher-3': { joiningDate: '2014-07-20', employeeId: 'EMP-2014-003' },
  'teacher-4': { joiningDate: '2018-01-10', employeeId: 'EMP-2018-004' },
  'teacher-5': { joiningDate: '2020-08-03', employeeId: 'EMP-2020-005' },
  'teacher-6': { joiningDate: '2021-03-22', employeeId: 'EMP-2021-006' },
};

const SEED_ACTIVITY: Record<string, { assignments: number; exams: number; attendanceSessions: number }> = {
  'teacher-1': { assignments: 15, exams: 5, attendanceSessions: 85 },
  'teacher-2': { assignments: 12, exams: 4, attendanceSessions: 78 },
  'teacher-3': { assignments: 18, exams: 6, attendanceSessions: 92 },
  'teacher-4': { assignments: 10, exams: 3, attendanceSessions: 65 },
  'teacher-5': { assignments: 8, exams: 3, attendanceSessions: 70 },
  'teacher-6': { assignments: 14, exams: 4, attendanceSessions: 72 },
};

const SEED_FEEDBACK: Record<string, FeedbackItem[]> = {
  'teacher-1': [
    { id: 'f1', type: 'appreciation', from: 'Mrs. Sharma', fromRole: 'parent', date: '2026-03-28', message: 'Excellent teaching methods. My child has improved significantly in Mathematics.' },
    { id: 'f2', type: 'appreciation', from: 'Mr. Patel', fromRole: 'parent', date: '2026-03-22', message: 'Very patient and encouraging with students who struggle.' },
    { id: 'f3', type: 'appreciation', from: 'Mrs. Gupta', fromRole: 'parent', date: '2026-03-15', message: 'Great communication with parents about student progress.' },
    { id: 'f4', type: 'complaint', from: 'Mr. Singh', fromRole: 'parent', date: '2026-03-10', message: 'Homework volume is too high for Class 10 students.', status: 'resolved' },
    { id: 'f5', type: 'evaluation', from: 'Principal', fromRole: 'principal', date: '2026-03-05', message: 'Outstanding performance in the inter-school math olympiad coaching. Strong classroom management skills.' },
  ],
  'teacher-2': [
    { id: 'f6', type: 'appreciation', from: 'Mrs. Reddy', fromRole: 'parent', date: '2026-03-25', message: 'My daughter loves the creative writing workshops.' },
    { id: 'f7', type: 'appreciation', from: 'Mr. Joshi', fromRole: 'parent', date: '2026-03-18', message: 'English fluency has noticeably improved since the start of the term.' },
    { id: 'f8', type: 'complaint', from: 'Mrs. Kumar', fromRole: 'parent', date: '2026-03-12', message: 'Response time for parent queries could be improved.', status: 'pending' },
  ],
  'teacher-3': [
    { id: 'f9', type: 'appreciation', from: 'Mrs. Verma', fromRole: 'parent', date: '2026-03-27', message: 'Science experiments make learning fun and engaging for my son.' },
    { id: 'f10', type: 'appreciation', from: 'Mr. Das', fromRole: 'parent', date: '2026-03-22', message: 'Excellent lab sessions with good safety protocols.' },
    { id: 'f11', type: 'appreciation', from: 'Mrs. Iyer', fromRole: 'parent', date: '2026-03-14', message: 'My daughter is now interested in pursuing science thanks to these classes.' },
    { id: 'f12', type: 'appreciation', from: 'Mr. Mehta', fromRole: 'parent', date: '2026-03-08', message: 'Well-organized science exhibition this year. Kids loved it.' },
  ],
  'teacher-4': [
    { id: 'f13', type: 'appreciation', from: 'Mrs. Sharma', fromRole: 'parent', date: '2026-03-26', message: 'Very engaging teaching style for Social Studies.' },
    { id: 'f14', type: 'appreciation', from: 'Mr. Rao', fromRole: 'parent', date: '2026-03-19', message: 'The heritage walk field trip was a wonderful learning experience.' },
    { id: 'f15', type: 'complaint', from: 'Mrs. Kumar', fromRole: 'parent', date: '2026-03-11', message: 'Study material distribution was delayed for the mid-term.', status: 'resolved' },
    { id: 'f16', type: 'complaint', from: 'Mr. Patel', fromRole: 'parent', date: '2026-03-06', message: 'Map work assignments need clearer instructions.', status: 'under_review' },
  ],
  'teacher-5': [
    { id: 'f17', type: 'appreciation', from: 'Mrs. Verma', fromRole: 'parent', date: '2026-03-24', message: 'Hindi classes are very interactive and enjoyable.' },
    { id: 'f18', type: 'complaint', from: 'Mr. Das', fromRole: 'parent', date: '2026-03-13', message: 'More practice worksheets needed for grammar section.', status: 'resolved' },
  ],
  'teacher-6': [
    { id: 'f19', type: 'appreciation', from: 'Mrs. Iyer', fromRole: 'parent', date: '2026-03-29', message: 'My son is now passionate about coding thanks to these classes.' },
    { id: 'f20', type: 'appreciation', from: 'Mr. Rao', fromRole: 'parent', date: '2026-03-21', message: 'Great initiative on integrating AI tools into teaching.' },
    { id: 'f21', type: 'appreciation', from: 'Mrs. Reddy', fromRole: 'parent', date: '2026-03-16', message: 'Robotics club is the highlight of my child\'s week.' },
  ],
};

const ALLOWED_ROLES = ['admin', 'super_admin', 'management', 'principal', 'parent'];

const FILTER_SUBJECTS = ['All', 'Class Teachers', 'Mathematics', 'Science', 'English', 'Social Studies', 'Hindi', 'Computer Science'];

type DetailTab = 'overview' | 'activity' | 'feedback';

// ============ Component ============

export default function StaffDirectory() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classMappings, setClassMappings] = useState<ClassMapping[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('overview');
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [feedbackType, setFeedbackType] = useState<'appreciation' | 'complaint'>('appreciation');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [localFeedback, setLocalFeedback] = useState<Record<string, FeedbackItem[]>>({});

  const fetchData = useCallback(async () => {
    try {
      const [teacherData, mappingData] = await Promise.all([
        MockApiService.getTeachers(),
        MockApiService.getClassTeacherMapping(),
      ]);
      setTeachers(teacherData);
      setClassMappings(mappingData);
    } catch {
      // silently handle
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  const getTeacherClasses = useCallback(
    (teacherId: string) => classMappings.filter((m) => m.teacherId === teacherId),
    [classMappings]
  );

  const getClassTeacherOf = useCallback(
    (teacherId: string) => {
      const entry = classMappings.find((m) => m.teacherId === teacherId && m.isClassTeacher);
      return entry ? entry.classId : null;
    },
    [classMappings]
  );

  const filteredTeachers = useMemo(() => {
    let result = teachers;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) => t.name.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q)
      );
    }

    if (activeFilter === 'Class Teachers') {
      result = result.filter((t) => t.isClassTeacher || classMappings.some((m) => m.teacherId === t.id && m.isClassTeacher));
    } else if (activeFilter !== 'All') {
      result = result.filter((t) => t.subject === activeFilter);
    }

    return result;
  }, [teachers, searchQuery, activeFilter, classMappings]);

  const getSubjectColor = (subject: string) => SUBJECT_COLORS[subject] || '#6B7280';

  const getInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // ============ Access Check ============

  if (!user || !ALLOWED_ROLES.includes(user.role)) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.restrictedContainer}>
          <Text style={styles.restrictedIcon}>🔒</Text>
          <Text style={[styles.restrictedTitle, { color: theme.text }]}>Access Restricted</Text>
          <Text style={[styles.restrictedMessage, { color: theme.textSecondary }]}>
            This screen is available to Admin, Management, Principal, and Parent roles.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ============ Loading ============

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading staff directory...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ============ Detail Modal Tabs ============

  const renderOverviewTab = (teacher: Teacher) => {
    const teacherClasses = getTeacherClasses(teacher.id);
    const classTeacherOf = getClassTeacherOf(teacher.id);
    const details = SEED_DETAILS[teacher.id] || { joiningDate: '2020-01-01', employeeId: 'EMP-0000' };

    return (
      <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Classes Taught</Text>
          {teacherClasses.length > 0 ? (
            teacherClasses.map((cls, idx) => (
              <View key={idx} style={[styles.classRow, { borderBottomColor: theme.border }]}>
                <View style={[styles.classBadge, { backgroundColor: getSubjectColor(cls.subject) + '20' }]}>
                  <Text style={[styles.classBadgeText, { color: getSubjectColor(cls.subject) }]}>
                    {cls.classId}
                  </Text>
                </View>
                <Text style={[styles.classSubject, { color: theme.textSecondary }]}>{cls.subject}</Text>
                {cls.isClassTeacher && (
                  <View style={[styles.ctBadgeSmall, { backgroundColor: theme.primary + '20' }]}>
                    <Text style={[styles.ctBadgeSmallText, { color: theme.primary }]}>CT</Text>
                  </View>
                )}
              </View>
            ))
          ) : (
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No classes assigned</Text>
          )}
        </View>

        <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Details</Text>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Subject</Text>
            <Text style={[styles.detailValue, { color: theme.text }]}>{teacher.subject}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Class Teacher Of</Text>
            <Text style={[styles.detailValue, { color: theme.text }]}>{classTeacherOf || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Joining Date</Text>
            <Text style={[styles.detailValue, { color: theme.text }]}>
              {new Date(details.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Employee ID</Text>
            <Text style={[styles.detailValue, { color: theme.text }]}>{details.employeeId}</Text>
          </View>
        </View>
      </ScrollView>
    );
  };

  const renderActivityTab = (teacher: Teacher) => {
    const activity = SEED_ACTIVITY[teacher.id] || { assignments: 0, exams: 0, attendanceSessions: 0 };

    const activityItems = [
      { icon: '📝', label: 'Assignments Created', value: activity.assignments },
      { icon: '📋', label: 'Exams Conducted', value: activity.exams },
      { icon: '✅', label: 'Attendance Sessions Marked', value: activity.attendanceSessions },
    ];

    const todaySchedule = [
      { time: '8:30 AM', className: 'Class 6A - Period 1' },
      { time: '9:30 AM', className: 'Class 8B - Period 2' },
      { time: '11:00 AM', className: 'Class 10A - Period 4' },
      { time: '1:00 PM', className: 'Class 7C - Period 6' },
    ];

    return (
      <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Teaching Activity</Text>
          {activityItems.map((item, idx) => (
            <View
              key={idx}
              style={[
                styles.activityRow,
                idx < activityItems.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
              ]}
            >
              <Text style={styles.activityIcon}>{item.icon}</Text>
              <Text style={[styles.activityLabel, { color: theme.textSecondary }]}>{item.label}</Text>
              <Text style={[styles.activityValue, { color: theme.text }]}>{item.value}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Today's Schedule</Text>
          {todaySchedule.map((item, idx) => (
            <View
              key={idx}
              style={[
                styles.scheduleRow,
                idx < todaySchedule.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
              ]}
            >
              <Text style={[styles.scheduleTime, { color: theme.primary }]}>{item.time}</Text>
              <Text style={[styles.scheduleClass, { color: theme.text }]}>{item.className}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    );
  };

  const renderFeedbackTab = (teacher: Teacher) => {
    const seedItems = SEED_FEEDBACK[teacher.id] || [];
    const localItems = localFeedback[teacher.id] || [];
    const allItems = [...localItems, ...seedItems];

    const isParent = user?.role === 'parent';
    const canAddEvaluation = ['admin', 'super_admin', 'management', 'principal'].includes(user?.role || '');

    const typeColors: Record<string, string> = {
      appreciation: '#10B981',
      complaint: '#EF4444',
      evaluation: '#3B82F6',
    };

    const statusColors: Record<string, string> = {
      resolved: '#10B981',
      pending: '#F59E0B',
      under_review: '#3B82F6',
    };

    const handleSubmitFeedback = () => {
      if (!feedbackMessage.trim()) {
        Alert.alert('Error', 'Please enter a message.');
        return;
      }

      const isEvaluation = canAddEvaluation && !isParent;
      const newItem: FeedbackItem = {
        id: `local-${Date.now()}`,
        type: isEvaluation ? 'evaluation' : feedbackType,
        from: user?.name || 'You',
        fromRole: isParent ? 'parent' : (user?.role === 'principal' ? 'principal' : 'management'),
        date: new Date().toISOString().split('T')[0],
        message: feedbackMessage.trim(),
      };

      setLocalFeedback((prev) => ({
        ...prev,
        [teacher.id]: [...(prev[teacher.id] || []), newItem],
      }));

      setShowFeedbackForm(false);
      setFeedbackMessage('');
      setFeedbackType('appreciation');

      Alert.alert('Feedback Submitted', 'Your feedback has been recorded.');
    };

    const renderFeedbackCard = (item: FeedbackItem) => {
      const borderColor = typeColors[item.type] || '#6B7280';
      return (
        <View
          key={item.id}
          style={[
            styles.feedbackCard,
            { backgroundColor: theme.card, borderColor: theme.border, borderLeftColor: borderColor, borderLeftWidth: 4 },
          ]}
        >
          <View style={styles.feedbackHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 6 }}>
              <Text style={[styles.feedbackFrom, { color: theme.text }]}>{item.from}</Text>
              <View style={[styles.roleBadge, { backgroundColor: theme.border }]}>
                <Text style={[styles.roleBadgeText, { color: theme.textSecondary }]}>
                  {item.fromRole.charAt(0).toUpperCase() + item.fromRole.slice(1)}
                </Text>
              </View>
            </View>
            <Text style={[styles.feedbackDate, { color: theme.textSecondary }]}>
              {new Date(item.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <View style={[styles.typeBadge, { backgroundColor: borderColor + '20' }]}>
              <Text style={[styles.typeBadgeText, { color: borderColor }]}>
                {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
              </Text>
            </View>
          </View>
          <Text style={[styles.feedbackMessage, { color: theme.textSecondary }]}>{item.message}</Text>
          {item.status && (
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: (statusColors[item.status] || '#9CA3AF') + '20' },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: statusColors[item.status] || '#9CA3AF' },
                ]}
              >
                {item.status === 'under_review' ? 'Under Review' : item.status.charAt(0).toUpperCase() + item.status.slice(1)}
              </Text>
            </View>
          )}
        </View>
      );
    };

    return (
      <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
        {allItems.length > 0 ? (
          allItems.map(renderFeedbackCard)
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No feedback available</Text>
          </View>
        )}

        {showFeedbackForm && (
          <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border, marginTop: 12 }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {canAddEvaluation && !isParent ? 'Add Evaluation' : 'Give Feedback'}
            </Text>

            {isParent && (
              <View style={styles.feedbackTypeRow}>
                <TouchableOpacity
                  style={[
                    styles.feedbackTypeButton,
                    {
                      backgroundColor: feedbackType === 'appreciation' ? '#10B98120' : theme.background,
                      borderColor: feedbackType === 'appreciation' ? '#10B981' : theme.border,
                    },
                  ]}
                  onPress={() => setFeedbackType('appreciation')}
                >
                  <Text style={{ color: feedbackType === 'appreciation' ? '#10B981' : theme.textSecondary, fontSize: 13, fontWeight: '600' }}>
                    Appreciation
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.feedbackTypeButton,
                    {
                      backgroundColor: feedbackType === 'complaint' ? '#EF444420' : theme.background,
                      borderColor: feedbackType === 'complaint' ? '#EF4444' : theme.border,
                    },
                  ]}
                  onPress={() => setFeedbackType('complaint')}
                >
                  <Text style={{ color: feedbackType === 'complaint' ? '#EF4444' : theme.textSecondary, fontSize: 13, fontWeight: '600' }}>
                    Complaint
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <TextInput
              style={[styles.feedbackInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }]}
              placeholder="Write your message..."
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={feedbackMessage}
              onChangeText={setFeedbackMessage}
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <TouchableOpacity
                style={[styles.formButton, { backgroundColor: theme.border }]}
                onPress={() => {
                  setShowFeedbackForm(false);
                  setFeedbackMessage('');
                }}
              >
                <Text style={[styles.formButtonText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.formButton, { backgroundColor: theme.primary, flex: 1 }]}
                onPress={handleSubmitFeedback}
              >
                <Text style={[styles.formButtonText, { color: '#FFFFFF' }]}>Submit</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {!showFeedbackForm && isParent && (
          <TouchableOpacity
            style={[styles.addFeedbackButton, { backgroundColor: theme.primary }]}
            onPress={() => setShowFeedbackForm(true)}
          >
            <Text style={styles.addFeedbackButtonText}>+ Give Feedback</Text>
          </TouchableOpacity>
        )}

        {!showFeedbackForm && canAddEvaluation && !isParent && (
          <TouchableOpacity
            style={[styles.addFeedbackButton, { backgroundColor: theme.primary }]}
            onPress={() => setShowFeedbackForm(true)}
          >
            <Text style={styles.addFeedbackButtonText}>+ Add Evaluation</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    );
  };

  // ============ Detail Modal ============

  const renderDetailModal = () => {
    if (!selectedTeacher) return null;
    const teacher = selectedTeacher;

    const isParent = user?.role === 'parent';
    const tabs: { key: DetailTab; label: string }[] = isParent
      ? [
          { key: 'overview', label: 'Overview' },
          { key: 'feedback', label: 'Feedback' },
        ]
      : [
          { key: 'overview', label: 'Overview' },
          { key: 'activity', label: 'Activity' },
          { key: 'feedback', label: 'Feedback' },
        ];

    return (
      <Modal
        visible={!!selectedTeacher}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          setSelectedTeacher(null);
          setDetailTab('overview');
          setShowFeedbackForm(false);
          setFeedbackMessage('');
        }}
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
          {/* Header */}
          <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
            <TouchableOpacity
              onPress={() => {
                setSelectedTeacher(null);
                setDetailTab('overview');
                setShowFeedbackForm(false);
                setFeedbackMessage('');
              }}
              style={styles.backButton}
            >
              <Text style={[styles.backArrow, { color: theme.primary }]}>{'\u2190'}</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: theme.text }]} numberOfLines={1}>
              {teacher.name}
            </Text>
            <View style={styles.backButton} />
          </View>

          {/* Profile Header */}
          <View style={[styles.profileHeader, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
            <View style={[styles.avatarLarge, { backgroundColor: getSubjectColor(teacher.subject) }]}>
              <Text style={styles.avatarLargeText}>{getInitials(teacher.name)}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: theme.text }]}>{teacher.name}</Text>
              <Text style={[styles.profileSubject, { color: getSubjectColor(teacher.subject) }]}>
                {teacher.subject}
              </Text>
              <Text style={[styles.profileDetail, { color: theme.textSecondary }]}>
                {teacher.qualification}
              </Text>
              <Text style={[styles.profileDetail, { color: theme.textSecondary }]}>
                {teacher.experience} experience
              </Text>
            </View>
          </View>

          {/* Contact Row */}
          <View style={[styles.contactRow, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
            <View style={styles.contactItem}>
              <Text style={[styles.contactLabel, { color: theme.textSecondary }]}>Email</Text>
              <Text style={[styles.contactValue, { color: theme.text }]} numberOfLines={1}>
                {teacher.email}
              </Text>
            </View>
            <View style={[styles.contactDivider, { backgroundColor: theme.border }]} />
            <View style={styles.contactItem}>
              <Text style={[styles.contactLabel, { color: theme.textSecondary }]}>Phone</Text>
              <Text style={[styles.contactValue, { color: theme.text }]}>{teacher.phone}</Text>
            </View>
          </View>

          {/* Tab Navigation */}
          <View style={[styles.tabBar, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.tabItem,
                  detailTab === tab.key && { borderBottomColor: theme.primary, borderBottomWidth: 2 },
                ]}
                onPress={() => setDetailTab(tab.key)}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    { color: detailTab === tab.key ? theme.primary : theme.textSecondary },
                    detailTab === tab.key && styles.tabLabelActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Tab Content */}
          {detailTab === 'overview' && renderOverviewTab(teacher)}
          {detailTab === 'activity' && renderActivityTab(teacher)}
          {detailTab === 'feedback' && renderFeedbackTab(teacher)}
        </SafeAreaView>
      </Modal>
    );
  };

  // ============ Main View ============

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Staff Directory</Text>
        <View style={[styles.countBadge, { backgroundColor: theme.primary + '20' }]}>
          <Text style={[styles.countBadgeText, { color: theme.primary }]}>{teachers.length} Teachers</Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Search by name or subject..."
          placeholderTextColor={theme.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Text style={[styles.clearButton, { color: theme.textSecondary }]}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {FILTER_SUBJECTS.map((filter) => {
          const isActive = activeFilter === filter;
          return (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterChip,
                {
                  backgroundColor: isActive ? theme.primary : theme.card,
                  borderColor: isActive ? theme.primary : theme.border,
                },
              ]}
              onPress={() => setActiveFilter(filter)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { color: isActive ? '#FFFFFF' : theme.textSecondary },
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Teacher List */}
      <ScrollView
        style={styles.listContainer}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      >
        {filteredTeachers.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>👤</Text>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No Teachers Found</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Try adjusting your search or filter criteria.
            </Text>
          </View>
        ) : (
          filteredTeachers.map((teacher) => {
            const teacherClasses = getTeacherClasses(teacher.id);
            const classTeacherOf = getClassTeacherOf(teacher.id);
            const subjectColor = getSubjectColor(teacher.subject);

            return (
              <TouchableOpacity
                key={teacher.id}
                style={[styles.teacherCard, { backgroundColor: theme.card, borderColor: theme.border }]}
                onPress={() => {
                  setDetailTab('overview');
                  setSelectedTeacher(teacher);
                }}
                activeOpacity={0.7}
              >
                <View style={[styles.avatar, { backgroundColor: subjectColor }]}>
                  <Text style={styles.avatarText}>{getInitials(teacher.name)}</Text>
                </View>

                <View style={styles.teacherInfo}>
                  <View style={styles.teacherNameRow}>
                    <Text style={[styles.teacherName, { color: theme.text }]} numberOfLines={1}>
                      {teacher.name}
                    </Text>
                    {(classTeacherOf || teacher.isClassTeacher) && (
                      <View style={[styles.ctBadge, { backgroundColor: theme.primary + '20' }]}>
                        <Text style={[styles.ctBadgeText, { color: theme.primary }]}>Class Teacher</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.teacherSubject, { color: subjectColor }]}>{teacher.subject}</Text>
                  <Text style={[styles.teacherQualification, { color: theme.textSecondary }]}>
                    {teacher.qualification}
                  </Text>
                  <View style={styles.teacherMeta}>
                    <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                      {teacher.experience}
                    </Text>
                    <View style={[styles.metaDot, { backgroundColor: theme.textSecondary }]} />
                    <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                      {teacherClasses.length} {teacherClasses.length === 1 ? 'class' : 'classes'}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.chevron, { color: theme.textSecondary }]}>{'\u203A'}</Text>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Detail Modal */}
      {renderDetailModal()}
    </SafeAreaView>
  );
}

// ============ Styles ============

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // Access Restricted
  restrictedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  restrictedIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  restrictedTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  restrictedMessage: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  countBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  countBadgeText: {
    fontSize: 13,
    fontWeight: '600',
  },

  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    height: 44,
  },
  clearButton: {
    fontSize: 16,
    padding: 4,
  },

  // Filters
  filterContainer: {
    maxHeight: 50,
    marginTop: 12,
  },
  filterContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '500',
  },

  // Teacher List
  listContainer: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },

  // Teacher Card
  teacherCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  teacherInfo: {
    flex: 1,
  },
  teacherNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  teacherName: {
    fontSize: 16,
    fontWeight: '600',
  },
  ctBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  ctBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  teacherSubject: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 2,
  },
  teacherQualification: {
    fontSize: 13,
    marginTop: 1,
  },
  teacherMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  metaText: {
    fontSize: 12,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    marginHorizontal: 6,
  },
  chevron: {
    fontSize: 24,
    fontWeight: '300',
    marginLeft: 8,
  },

  // Empty
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },

  // Modal
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backArrow: {
    fontSize: 26,
    fontWeight: '400',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },

  // Profile Header
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  avatarLarge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarLargeText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
  },
  profileSubject: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2,
  },
  profileDetail: {
    fontSize: 13,
    marginTop: 2,
  },

  // Contact Row
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  contactItem: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 11,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 13,
    fontWeight: '500',
  },
  contactDivider: {
    width: 1,
    height: 32,
    marginHorizontal: 16,
  },

  // Tab Bar
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  tabLabelActive: {
    fontWeight: '600',
  },

  // Tab Content
  tabContent: {
    flex: 1,
    padding: 16,
  },

  // Info Section
  infoSection: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },

  // Class Row
  classRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  classBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 10,
  },
  classBadgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  classSubject: {
    fontSize: 14,
    flex: 1,
  },
  ctBadgeSmall: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ctBadgeSmallText: {
    fontSize: 10,
    fontWeight: '600',
  },

  // Detail Row
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
  },
  detailLabel: {
    fontSize: 14,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },

  // Activity
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  activityIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  activityLabel: {
    fontSize: 14,
    flex: 1,
  },
  activityValue: {
    fontSize: 18,
    fontWeight: '700',
  },

  // Schedule
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  scheduleTime: {
    fontSize: 13,
    fontWeight: '600',
    minWidth: 80,
  },
  scheduleClass: {
    fontSize: 14,
    flex: 1,
  },

  // Feedback
  feedbackSection: {
    marginBottom: 16,
  },
  feedbackCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  feedbackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  feedbackFrom: {
    fontSize: 14,
    fontWeight: '600',
  },
  feedbackDate: {
    fontSize: 12,
    marginLeft: 8,
  },
  feedbackMessage: {
    fontSize: 14,
    lineHeight: 20,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '500',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // Feedback Form
  feedbackTypeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  feedbackTypeButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  feedbackInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    minHeight: 100,
  },
  formButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  formButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  addFeedbackButton: {
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 16,
  },
  addFeedbackButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
