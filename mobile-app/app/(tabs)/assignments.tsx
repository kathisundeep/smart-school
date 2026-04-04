import React, { useState, useEffect, useMemo } from 'react';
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
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

// ============ INTERFACES ============

interface HomeworkItem {
  id: number;
  title: string;
  subject: string;
  details: string;
  dueDate: string;
  status: string;
  grade: string | null;
  feedback: string | null;
}

interface Assignment {
  id: number;
  title: string;
  description: string;
  subject: string;
  classId: string;
  className: string;
  dueDate: string;
  maxMarks: number;
  type: 'assignment' | 'homework';
  createdBy: string;
  createdAt: string;
  submissionCount: number;
  gradedCount: number;
}

interface Submission {
  id: number;
  assignmentId: number;
  studentId: string;
  studentName: string;
  rollNumber: string;
  submittedAt: string;
  status: 'submitted' | 'late' | 'graded';
  marks?: number;
  feedback?: string;
  gradedBy?: string;
  gradedAt?: string;
}

interface ClassInfo {
  id: string;
  name: string;
  grade: string;
  section: string;
  studentCount: number;
}

// ============ HELPERS ============

const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatDateTime = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const getDaysUntilDue = (dueDate: string): number => {
  const now = new Date();
  const due = new Date(dueDate);
  return Math.ceil((due.getTime() - now.getTime()) / 86400000);
};

const getStatusColor = (status: string): string => {
  switch (status) {
    case 'pending': return '#F59E0B';
    case 'submitted': return '#3B82F6';
    case 'graded': return '#10B981';
    case 'late': return '#EF4444';
    default: return '#6B7280';
  }
};

const SUBJECTS = ['Mathematics', 'English', 'Science', 'Hindi', 'Social Studies', 'Computer Science', 'Physics', 'Chemistry', 'Biology'];

// ============ COMPONENT ============

export default function Assignments() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const isTeacher = user?.role === 'teacher';
  const isAdmin = user?.role === 'admin' || user?.role === 'management';
  const isParent = user?.role === 'parent';

  // Common state
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Student/Parent state
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [studentFilter, setStudentFilter] = useState<'all' | 'pending' | 'submitted' | 'graded'>('all');
  const [selectedHomework, setSelectedHomework] = useState<HomeworkItem | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Teacher state
  const [teacherAssignments, setTeacherAssignments] = useState<Assignment[]>([]);
  const [teacherClasses, setTeacherClasses] = useState<ClassInfo[]>([]);
  const [teacherFilter, setTeacherFilter] = useState<'all' | 'active' | 'past'>('all');
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [showAssignmentDetail, setShowAssignmentDetail] = useState(false);

  // Teacher: Create assignment
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    subject: '',
    classId: '',
    dueDate: '',
    maxMarks: '',
    type: 'assignment' as 'assignment' | 'homework',
  });
  const [isCreating, setIsCreating] = useState(false);
  const [showSubjectPicker, setShowSubjectPicker] = useState(false);
  const [showClassPicker, setShowClassPicker] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);

  // Teacher: Submissions & grading
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(false);
  const [showSubmissionsModal, setShowSubmissionsModal] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [gradeMarks, setGradeMarks] = useState('');
  const [gradeFeedback, setGradeFeedback] = useState('');
  const [isGrading, setIsGrading] = useState(false);

  // Admin state
  const [allAssignments, setAllAssignments] = useState<Assignment[]>([]);

  // ============ DATA LOADING ============

  const loadData = async () => {
    try {
      if (isTeacher) {
        const [assignments, classes] = await Promise.all([
          MockApiService.getTeacherAssignments(user?.id?.toString() || 'teacher-1'),
          MockApiService.getTeacherClasses(user?.id?.toString() || 'teacher-1'),
        ]);
        setTeacherAssignments(assignments);
        setTeacherClasses(classes);
      } else if (isAdmin) {
        // Admin sees all assignments across all teachers
        const assignments = await MockApiService.getAssignmentsForTeacher('teacher-1');
        const allFromTeacher2 = await MockApiService.getAssignmentsForTeacher('teacher-2');
        const combined = [...assignments, ...allFromTeacher2].filter(
          (a, idx, arr) => arr.findIndex(b => b.id === a.id) === idx
        );
        setAllAssignments(combined);
      } else {
        // Student or Parent
        const classId = (user as any)?.classId || undefined;
        const data = await MockApiService.getHomework(classId);
        setHomework(data);
      }
    } catch (error) {
      console.error('Failed to load assignments:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // ============ FILTERED DATA ============

  const filteredHomework = useMemo(() => {
    if (studentFilter === 'all') return homework;
    return homework.filter(h => h.status === studentFilter);
  }, [homework, studentFilter]);

  const filteredTeacherAssignments = useMemo(() => {
    const now = new Date();
    if (teacherFilter === 'all') return teacherAssignments;
    if (teacherFilter === 'active') return teacherAssignments.filter(a => new Date(a.dueDate) >= now);
    return teacherAssignments.filter(a => new Date(a.dueDate) < now);
  }, [teacherAssignments, teacherFilter]);

  // ============ TEACHER ACTIONS ============

  const handleCreateAssignment = async () => {
    if (!createForm.title.trim()) {
      Alert.alert('Validation', 'Please enter a title.');
      return;
    }
    if (!createForm.subject) {
      Alert.alert('Validation', 'Please select a subject.');
      return;
    }
    if (!createForm.classId) {
      Alert.alert('Validation', 'Please select a class.');
      return;
    }
    if (!createForm.dueDate.trim()) {
      Alert.alert('Validation', 'Please enter a due date (YYYY-MM-DD).');
      return;
    }
    if (!createForm.maxMarks || isNaN(Number(createForm.maxMarks)) || Number(createForm.maxMarks) <= 0) {
      Alert.alert('Validation', 'Please enter valid max marks.');
      return;
    }

    setIsCreating(true);
    try {
      await MockApiService.createAssignment({
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        subject: createForm.subject,
        classId: createForm.classId,
        dueDate: new Date(createForm.dueDate).toISOString(),
        maxMarks: Number(createForm.maxMarks),
        type: createForm.type,
        createdBy: user?.id?.toString() || 'teacher-1',
      });
      Alert.alert('Success', 'Assignment created successfully!');
      setShowCreateModal(false);
      resetCreateForm();
      loadData();
    } catch (error) {
      console.error('Failed to create assignment:', error);
      Alert.alert('Error', 'Failed to create assignment. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const resetCreateForm = () => {
    setCreateForm({
      title: '',
      description: '',
      subject: '',
      classId: '',
      dueDate: '',
      maxMarks: '',
      type: 'assignment',
    });
  };

  const loadSubmissions = async (assignment: Assignment) => {
    setIsLoadingSubmissions(true);
    setSelectedAssignment(assignment);
    setShowSubmissionsModal(true);
    try {
      const data = await MockApiService.getAssignmentSubmissions(assignment.id);
      setSubmissions(data);
    } catch (error) {
      console.error('Failed to load submissions:', error);
      Alert.alert('Error', 'Failed to load submissions.');
    } finally {
      setIsLoadingSubmissions(false);
    }
  };

  const openGradeModal = (submission: Submission) => {
    setSelectedSubmission(submission);
    setGradeMarks(submission.marks?.toString() || '');
    setGradeFeedback(submission.feedback || '');
    setShowGradeModal(true);
  };

  const handleGradeSubmission = async () => {
    if (!selectedSubmission || !selectedAssignment) return;

    const marks = Number(gradeMarks);
    if (isNaN(marks) || marks < 0 || marks > selectedAssignment.maxMarks) {
      Alert.alert('Validation', `Please enter marks between 0 and ${selectedAssignment.maxMarks}.`);
      return;
    }

    setIsGrading(true);
    try {
      await MockApiService.gradeAssignment(
        selectedSubmission.id,
        marks,
        gradeFeedback.trim(),
        user?.id?.toString() || 'teacher-1'
      );
      Alert.alert('Success', 'Submission graded successfully!');
      setShowGradeModal(false);
      // Refresh submissions
      const updatedSubmissions = await MockApiService.getAssignmentSubmissions(selectedAssignment.id);
      setSubmissions(updatedSubmissions);
      loadData();
    } catch (error) {
      console.error('Failed to grade submission:', error);
      Alert.alert('Error', 'Failed to grade submission.');
    } finally {
      setIsGrading(false);
    }
  };

  // ============ STUDENT ACTIONS ============

  const handleSubmitAssignment = (item: HomeworkItem) => {
    Alert.alert(
      'Submit Assignment',
      `Are you sure you want to submit "${item.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit',
          onPress: () => {
            // Mock submission
            setHomework(prev =>
              prev.map(h => h.id === item.id ? { ...h, status: 'submitted' } : h)
            );
            Alert.alert('Success', 'Assignment submitted successfully!');
          },
        },
      ]
    );
  };

  // ============ RENDER HELPERS ============

  const renderStatusBadge = (status: string) => {
    const color = getStatusColor(status);
    return (
      <View style={[styles.statusBadge, { backgroundColor: color + '20' }]}>
        <Text style={[styles.statusBadgeText, { color }]}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </Text>
      </View>
    );
  };

  const renderDueDateTag = (dueDate: string) => {
    const days = getDaysUntilDue(dueDate);
    let color = theme.textSecondary;
    let label = `Due ${formatDate(dueDate)}`;

    if (days < 0) {
      color = '#EF4444';
      label = 'Overdue';
    } else if (days === 0) {
      color = '#EF4444';
      label = 'Due Today';
    } else if (days === 1) {
      color = '#F59E0B';
      label = 'Due Tomorrow';
    } else if (days <= 3) {
      color = '#F59E0B';
      label = `Due in ${days} days`;
    }

    return <Text style={[styles.dueDateText, { color }]}>{label}</Text>;
  };

  const renderFilterTabs = (
    tabs: { key: string; label: string }[],
    activeTab: string,
    onSelect: (key: any) => void,
  ) => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filterContainer}
    >
      {tabs.map(tab => {
        const isActive = activeTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.filterTab,
              {
                backgroundColor: isActive ? theme.primary : theme.card,
                borderColor: isActive ? theme.primary : theme.border,
              },
            ]}
            onPress={() => onSelect(tab.key)}
          >
            <Text
              style={[
                styles.filterTabText,
                { color: isActive ? '#FFFFFF' : theme.textSecondary },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );

  const renderEmptyState = (message: string) => (
    <View style={styles.emptyState}>
      <Text style={[styles.emptyIcon]}>📋</Text>
      <Text style={[styles.emptyTitle, { color: theme.text }]}>No Assignments</Text>
      <Text style={[styles.emptyMessage, { color: theme.textSecondary }]}>{message}</Text>
    </View>
  );

  // ============ STUDENT/PARENT VIEW ============

  const renderStudentView = () => {
    const studentTabs = [
      { key: 'all', label: 'All' },
      { key: 'pending', label: 'Pending' },
      { key: 'submitted', label: 'Submitted' },
      { key: 'graded', label: 'Graded' },
    ];

    return (
      <>
        {renderFilterTabs(studentTabs, studentFilter, setStudentFilter)}

        {/* Summary cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: '#F59E0B' + '15' }]}>
            <Text style={[styles.summaryCount, { color: '#F59E0B' }]}>
              {homework.filter(h => h.status === 'pending').length}
            </Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Pending</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#3B82F6' + '15' }]}>
            <Text style={[styles.summaryCount, { color: '#3B82F6' }]}>
              {homework.filter(h => h.status === 'submitted').length}
            </Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Submitted</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#10B981' + '15' }]}>
            <Text style={[styles.summaryCount, { color: '#10B981' }]}>
              {homework.filter(h => h.status === 'graded').length}
            </Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Graded</Text>
          </View>
        </View>

        {/* Assignment list */}
        {filteredHomework.length === 0 ? (
          renderEmptyState('No assignments match the selected filter.')
        ) : (
          filteredHomework.map(item => (
            <TouchableOpacity
              key={item.id}
              style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={() => {
                setSelectedHomework(item);
                setShowDetailModal(true);
              }}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <View style={[styles.subjectDot, { backgroundColor: getStatusColor(item.status) }]} />
                  <Text style={[styles.subjectTag, { color: theme.primary }]}>{item.subject}</Text>
                </View>
                {renderStatusBadge(item.status)}
              </View>

              <Text style={[styles.cardTitle, { color: theme.text }]}>{item.title}</Text>
              <Text style={[styles.cardDescription, { color: theme.textSecondary }]} numberOfLines={2}>
                {item.details}
              </Text>

              <View style={styles.cardFooter}>
                {renderDueDateTag(item.dueDate)}
                {item.grade && (
                  <View style={[styles.gradeTag, { backgroundColor: '#10B981' + '20' }]}>
                    <Text style={[styles.gradeTagText, { color: '#10B981' }]}>Grade: {item.grade}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </>
    );
  };

  // ============ TEACHER VIEW ============

  const renderTeacherView = () => {
    const teacherTabs = [
      { key: 'all', label: 'All' },
      { key: 'active', label: 'Active' },
      { key: 'past', label: 'Past Due' },
    ];

    return (
      <>
        {renderFilterTabs(teacherTabs, teacherFilter, setTeacherFilter)}

        {/* Quick stats */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: theme.primary + '15' }]}>
            <Text style={[styles.summaryCount, { color: theme.primary }]}>
              {teacherAssignments.length}
            </Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Total</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#F59E0B' + '15' }]}>
            <Text style={[styles.summaryCount, { color: '#F59E0B' }]}>
              {teacherAssignments.reduce((sum, a) => sum + (a.submissionCount - a.gradedCount), 0)}
            </Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>To Grade</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#10B981' + '15' }]}>
            <Text style={[styles.summaryCount, { color: '#10B981' }]}>
              {teacherAssignments.reduce((sum, a) => sum + a.gradedCount, 0)}
            </Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Graded</Text>
          </View>
        </View>

        {/* Create button */}
        <TouchableOpacity
          style={[styles.createButton, { backgroundColor: theme.primary }]}
          onPress={() => setShowCreateModal(true)}
        >
          <Text style={styles.createButtonText}>+ Create Assignment</Text>
        </TouchableOpacity>

        {/* Assignment list */}
        {filteredTeacherAssignments.length === 0 ? (
          renderEmptyState('No assignments match the selected filter.')
        ) : (
          filteredTeacherAssignments.map(assignment => (
            <TouchableOpacity
              key={assignment.id}
              style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={() => {
                setSelectedAssignment(assignment);
                setShowAssignmentDetail(true);
              }}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <View style={[styles.typeBadge, { backgroundColor: assignment.type === 'homework' ? '#8B5CF6' + '20' : '#3B82F6' + '20' }]}>
                    <Text style={{ color: assignment.type === 'homework' ? '#8B5CF6' : '#3B82F6', fontSize: 11, fontWeight: '600' }}>
                      {assignment.type === 'homework' ? 'HW' : 'ASSGN'}
                    </Text>
                  </View>
                  <Text style={[styles.subjectTag, { color: theme.primary }]}>{assignment.subject}</Text>
                </View>
                <Text style={[styles.classTag, { color: theme.textSecondary }]}>{assignment.className}</Text>
              </View>

              <Text style={[styles.cardTitle, { color: theme.text }]}>{assignment.title}</Text>
              <Text style={[styles.cardDescription, { color: theme.textSecondary }]} numberOfLines={2}>
                {assignment.description}
              </Text>

              <View style={styles.cardFooter}>
                {renderDueDateTag(assignment.dueDate)}
                <Text style={[styles.maxMarksText, { color: theme.textSecondary }]}>
                  Max: {assignment.maxMarks}
                </Text>
              </View>

              {/* Submission progress */}
              <View style={[styles.progressSection, { borderTopColor: theme.border }]}>
                <View style={styles.progressLabels}>
                  <Text style={[styles.progressText, { color: theme.textSecondary }]}>
                    Submissions: {assignment.submissionCount}
                  </Text>
                  <Text style={[styles.progressText, { color: theme.textSecondary }]}>
                    Graded: {assignment.gradedCount}/{assignment.submissionCount}
                  </Text>
                </View>
                <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: '#10B981',
                        width: assignment.submissionCount > 0
                          ? `${(assignment.gradedCount / assignment.submissionCount) * 100}%`
                          : '0%',
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Actions */}
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: theme.primary + '15' }]}
                  onPress={() => loadSubmissions(assignment)}
                >
                  <Text style={[styles.actionButtonText, { color: theme.primary }]}>View Submissions</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}
      </>
    );
  };

  // ============ ADMIN VIEW ============

  const renderAdminView = () => {
    const totalAssignments = allAssignments.length;
    const totalSubmissions = allAssignments.reduce((s, a) => s + a.submissionCount, 0);
    const totalGraded = allAssignments.reduce((s, a) => s + a.gradedCount, 0);

    return (
      <>
        {/* Overview stats */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: theme.primary + '15' }]}>
            <Text style={[styles.summaryCount, { color: theme.primary }]}>{totalAssignments}</Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Assignments</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#3B82F6' + '15' }]}>
            <Text style={[styles.summaryCount, { color: '#3B82F6' }]}>{totalSubmissions}</Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Submissions</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#10B981' + '15' }]}>
            <Text style={[styles.summaryCount, { color: '#10B981' }]}>{totalGraded}</Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Graded</Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>All Assignments</Text>

        {allAssignments.length === 0 ? (
          renderEmptyState('No assignments found across classes.')
        ) : (
          allAssignments.map(assignment => (
            <View
              key={assignment.id}
              style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <View style={[styles.typeBadge, { backgroundColor: assignment.type === 'homework' ? '#8B5CF6' + '20' : '#3B82F6' + '20' }]}>
                    <Text style={{ color: assignment.type === 'homework' ? '#8B5CF6' : '#3B82F6', fontSize: 11, fontWeight: '600' }}>
                      {assignment.type === 'homework' ? 'HW' : 'ASSGN'}
                    </Text>
                  </View>
                  <Text style={[styles.subjectTag, { color: theme.primary }]}>{assignment.subject}</Text>
                </View>
                <Text style={[styles.classTag, { color: theme.textSecondary }]}>{assignment.className}</Text>
              </View>

              <Text style={[styles.cardTitle, { color: theme.text }]}>{assignment.title}</Text>

              <View style={styles.cardFooter}>
                {renderDueDateTag(assignment.dueDate)}
                <Text style={[styles.maxMarksText, { color: theme.textSecondary }]}>
                  Max: {assignment.maxMarks}
                </Text>
              </View>

              <View style={[styles.progressSection, { borderTopColor: theme.border }]}>
                <View style={styles.progressLabels}>
                  <Text style={[styles.progressText, { color: theme.textSecondary }]}>
                    Submissions: {assignment.submissionCount}
                  </Text>
                  <Text style={[styles.progressText, { color: theme.textSecondary }]}>
                    Graded: {assignment.gradedCount}/{assignment.submissionCount}
                  </Text>
                </View>
                <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: '#10B981',
                        width: assignment.submissionCount > 0
                          ? `${(assignment.gradedCount / assignment.submissionCount) * 100}%`
                          : '0%',
                      },
                    ]}
                  />
                </View>
              </View>

              <Text style={[styles.adminMeta, { color: theme.textSecondary }]}>
                Created: {formatDate(assignment.createdAt)} | By: {assignment.createdBy}
              </Text>
            </View>
          ))
        )}
      </>
    );
  };

  // ============ MODALS ============

  const renderStudentDetailModal = () => (
    <Modal
      visible={showDetailModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowDetailModal(false)}
    >
      <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
        <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
          <Text style={[styles.modalTitle, { color: theme.text }]}>Assignment Details</Text>
          <TouchableOpacity onPress={() => setShowDetailModal(false)}>
            <Text style={[styles.modalClose, { color: theme.primary }]}>Close</Text>
          </TouchableOpacity>
        </View>

        {selectedHomework && (
          <ScrollView style={styles.modalBody}>
            <View style={styles.modalSection}>
              <View style={styles.modalRow}>
                <Text style={[styles.subjectTag, { color: theme.primary, fontSize: 14 }]}>
                  {selectedHomework.subject}
                </Text>
                {renderStatusBadge(selectedHomework.status)}
              </View>

              <Text style={[styles.modalItemTitle, { color: theme.text }]}>{selectedHomework.title}</Text>

              <View style={[styles.detailBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Instructions</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{selectedHomework.details}</Text>
              </View>

              <View style={[styles.detailBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Due Date</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{formatDate(selectedHomework.dueDate)}</Text>
                {renderDueDateTag(selectedHomework.dueDate)}
              </View>

              {selectedHomework.grade && (
                <View style={[styles.detailBox, { backgroundColor: '#10B981' + '10', borderColor: '#10B981' + '30' }]}>
                  <Text style={[styles.detailLabel, { color: '#10B981' }]}>Grade</Text>
                  <Text style={[styles.gradeValue]}>{selectedHomework.grade}</Text>
                </View>
              )}

              {selectedHomework.feedback && (
                <View style={[styles.detailBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Teacher Feedback</Text>
                  <Text style={[styles.detailValue, { color: theme.text, fontStyle: 'italic' }]}>
                    "{selectedHomework.feedback}"
                  </Text>
                </View>
              )}
            </View>

            {/* Action buttons for students */}
            {!isParent && selectedHomework.status === 'pending' && (
              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: theme.primary }]}
                onPress={() => {
                  setShowDetailModal(false);
                  handleSubmitAssignment(selectedHomework);
                }}
              >
                <Text style={styles.submitButtonText}>Submit Assignment</Text>
              </TouchableOpacity>
            )}

            {isParent && selectedHomework.status === 'pending' && (
              <View style={[styles.parentAlert, { backgroundColor: '#F59E0B' + '15', borderColor: '#F59E0B' + '30' }]}>
                <Text style={[styles.parentAlertText, { color: '#F59E0B' }]}>
                  This assignment is pending. Due {formatDate(selectedHomework.dueDate)}.
                </Text>
              </View>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );

  const renderTeacherAssignmentDetailModal = () => (
    <Modal
      visible={showAssignmentDetail}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowAssignmentDetail(false)}
    >
      <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
        <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
          <Text style={[styles.modalTitle, { color: theme.text }]}>Assignment Details</Text>
          <TouchableOpacity onPress={() => setShowAssignmentDetail(false)}>
            <Text style={[styles.modalClose, { color: theme.primary }]}>Close</Text>
          </TouchableOpacity>
        </View>

        {selectedAssignment && (
          <ScrollView style={styles.modalBody}>
            <View style={styles.modalSection}>
              <View style={styles.modalRow}>
                <Text style={[styles.subjectTag, { color: theme.primary, fontSize: 14 }]}>
                  {selectedAssignment.subject}
                </Text>
                <View style={[styles.typeBadge, { backgroundColor: selectedAssignment.type === 'homework' ? '#8B5CF6' + '20' : '#3B82F6' + '20' }]}>
                  <Text style={{ color: selectedAssignment.type === 'homework' ? '#8B5CF6' : '#3B82F6', fontSize: 12, fontWeight: '600' }}>
                    {selectedAssignment.type === 'homework' ? 'Homework' : 'Assignment'}
                  </Text>
                </View>
              </View>

              <Text style={[styles.modalItemTitle, { color: theme.text }]}>{selectedAssignment.title}</Text>
              <Text style={[styles.classTag, { color: theme.textSecondary, marginBottom: 12 }]}>
                {selectedAssignment.className}
              </Text>

              <View style={[styles.detailBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Description</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{selectedAssignment.description}</Text>
              </View>

              <View style={styles.detailRow}>
                <View style={[styles.detailBox, { backgroundColor: theme.card, borderColor: theme.border, flex: 1, marginRight: 8 }]}>
                  <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Due Date</Text>
                  <Text style={[styles.detailValue, { color: theme.text }]}>{formatDate(selectedAssignment.dueDate)}</Text>
                </View>
                <View style={[styles.detailBox, { backgroundColor: theme.card, borderColor: theme.border, flex: 1, marginLeft: 8 }]}>
                  <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Max Marks</Text>
                  <Text style={[styles.detailValue, { color: theme.text }]}>{selectedAssignment.maxMarks}</Text>
                </View>
              </View>

              {/* Submission stats */}
              <View style={[styles.detailBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Submission Statistics</Text>
                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#3B82F6' }]}>{selectedAssignment.submissionCount}</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Submitted</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#10B981' }]}>{selectedAssignment.gradedCount}</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Graded</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#F59E0B' }]}>
                      {selectedAssignment.submissionCount - selectedAssignment.gradedCount}
                    </Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Pending</Text>
                  </View>
                </View>
              </View>

              <Text style={[styles.adminMeta, { color: theme.textSecondary, marginTop: 8 }]}>
                Created: {formatDate(selectedAssignment.createdAt)}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: theme.primary }]}
              onPress={() => {
                setShowAssignmentDetail(false);
                loadSubmissions(selectedAssignment);
              }}
            >
              <Text style={styles.submitButtonText}>View Submissions</Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );

  const renderCreateModal = () => (
    <Modal
      visible={showCreateModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowCreateModal(false)}
    >
      <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
        <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={() => { setShowCreateModal(false); resetCreateForm(); }}>
            <Text style={[styles.modalClose, { color: theme.error }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: theme.text, textAlign: 'center' }]}>New Assignment</Text>
          <TouchableOpacity onPress={handleCreateAssignment} disabled={isCreating}>
            <Text style={[styles.modalClose, { color: isCreating ? theme.textSecondary : theme.primary }]}>
              {isCreating ? 'Saving...' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
          {/* Type selector */}
          <Text style={[styles.formLabel, { color: theme.text }]}>Type</Text>
          <TouchableOpacity
            style={[styles.formInput, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => setShowTypePicker(!showTypePicker)}
          >
            <Text style={[styles.formInputText, { color: createForm.type ? theme.text : theme.textSecondary }]}>
              {createForm.type === 'homework' ? 'Homework' : 'Assignment'}
            </Text>
            <Text style={{ color: theme.textSecondary }}>&#9662;</Text>
          </TouchableOpacity>
          {showTypePicker && (
            <View style={[styles.pickerDropdown, { backgroundColor: theme.card, borderColor: theme.border }]}>
              {(['assignment', 'homework'] as const).map(type => (
                <TouchableOpacity
                  key={type}
                  style={[styles.pickerItem, createForm.type === type && { backgroundColor: theme.primary + '15' }]}
                  onPress={() => {
                    setCreateForm(prev => ({ ...prev, type }));
                    setShowTypePicker(false);
                  }}
                >
                  <Text style={[styles.pickerItemText, { color: theme.text }]}>
                    {type === 'homework' ? 'Homework' : 'Assignment'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Title */}
          <Text style={[styles.formLabel, { color: theme.text }]}>Title *</Text>
          <TextInput
            style={[styles.formTextInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
            placeholder="Enter assignment title"
            placeholderTextColor={theme.textSecondary}
            value={createForm.title}
            onChangeText={(v) => setCreateForm(prev => ({ ...prev, title: v }))}
          />

          {/* Description */}
          <Text style={[styles.formLabel, { color: theme.text }]}>Description</Text>
          <TextInput
            style={[styles.formTextArea, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
            placeholder="Enter description or instructions"
            placeholderTextColor={theme.textSecondary}
            value={createForm.description}
            onChangeText={(v) => setCreateForm(prev => ({ ...prev, description: v }))}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          {/* Subject dropdown */}
          <Text style={[styles.formLabel, { color: theme.text }]}>Subject *</Text>
          <TouchableOpacity
            style={[styles.formInput, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => setShowSubjectPicker(!showSubjectPicker)}
          >
            <Text style={[styles.formInputText, { color: createForm.subject ? theme.text : theme.textSecondary }]}>
              {createForm.subject || 'Select subject'}
            </Text>
            <Text style={{ color: theme.textSecondary }}>&#9662;</Text>
          </TouchableOpacity>
          {showSubjectPicker && (
            <View style={[styles.pickerDropdown, { backgroundColor: theme.card, borderColor: theme.border }]}>
              {SUBJECTS.map(subject => (
                <TouchableOpacity
                  key={subject}
                  style={[styles.pickerItem, createForm.subject === subject && { backgroundColor: theme.primary + '15' }]}
                  onPress={() => {
                    setCreateForm(prev => ({ ...prev, subject }));
                    setShowSubjectPicker(false);
                  }}
                >
                  <Text style={[styles.pickerItemText, { color: theme.text }]}>{subject}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Class dropdown */}
          <Text style={[styles.formLabel, { color: theme.text }]}>Class *</Text>
          <TouchableOpacity
            style={[styles.formInput, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => setShowClassPicker(!showClassPicker)}
          >
            <Text style={[styles.formInputText, { color: createForm.classId ? theme.text : theme.textSecondary }]}>
              {teacherClasses.find(c => c.id === createForm.classId)?.name || 'Select class'}
            </Text>
            <Text style={{ color: theme.textSecondary }}>&#9662;</Text>
          </TouchableOpacity>
          {showClassPicker && (
            <View style={[styles.pickerDropdown, { backgroundColor: theme.card, borderColor: theme.border }]}>
              {teacherClasses.map(cls => (
                <TouchableOpacity
                  key={cls.id}
                  style={[styles.pickerItem, createForm.classId === cls.id && { backgroundColor: theme.primary + '15' }]}
                  onPress={() => {
                    setCreateForm(prev => ({ ...prev, classId: cls.id }));
                    setShowClassPicker(false);
                  }}
                >
                  <Text style={[styles.pickerItemText, { color: theme.text }]}>{cls.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Due date */}
          <Text style={[styles.formLabel, { color: theme.text }]}>Due Date * (YYYY-MM-DD)</Text>
          <TextInput
            style={[styles.formTextInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
            placeholder="2026-04-15"
            placeholderTextColor={theme.textSecondary}
            value={createForm.dueDate}
            onChangeText={(v) => setCreateForm(prev => ({ ...prev, dueDate: v }))}
          />

          {/* Max marks */}
          <Text style={[styles.formLabel, { color: theme.text }]}>Max Marks *</Text>
          <TextInput
            style={[styles.formTextInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
            placeholder="e.g. 20"
            placeholderTextColor={theme.textSecondary}
            value={createForm.maxMarks}
            onChangeText={(v) => setCreateForm(prev => ({ ...prev, maxMarks: v }))}
            keyboardType="numeric"
          />

          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  const renderSubmissionsModal = () => (
    <Modal
      visible={showSubmissionsModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowSubmissionsModal(false)}
    >
      <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
        <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
          <Text style={[styles.modalTitle, { color: theme.text }]} numberOfLines={1}>
            Submissions{selectedAssignment ? ` - ${selectedAssignment.title}` : ''}
          </Text>
          <TouchableOpacity onPress={() => setShowSubmissionsModal(false)}>
            <Text style={[styles.modalClose, { color: theme.primary }]}>Close</Text>
          </TouchableOpacity>
        </View>

        {isLoadingSubmissions ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading submissions...</Text>
          </View>
        ) : (
          <ScrollView style={styles.modalBody}>
            {selectedAssignment && (
              <View style={[styles.submissionStats, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#3B82F6' }]}>
                      {submissions.filter(s => s.status === 'submitted').length}
                    </Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Submitted</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#EF4444' }]}>
                      {submissions.filter(s => s.status === 'late').length}
                    </Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Late</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#10B981' }]}>
                      {submissions.filter(s => s.status === 'graded').length}
                    </Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Graded</Text>
                  </View>
                </View>
              </View>
            )}

            {submissions.length === 0 ? (
              renderEmptyState('No submissions yet for this assignment.')
            ) : (
              submissions.map(sub => (
                <View
                  key={sub.id}
                  style={[styles.submissionCard, { backgroundColor: theme.card, borderColor: theme.border }]}
                >
                  <View style={styles.submissionHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.studentName, { color: theme.text }]}>{sub.studentName}</Text>
                      <Text style={[styles.rollNumber, { color: theme.textSecondary }]}>
                        Roll: {sub.rollNumber} | Submitted: {formatDateTime(sub.submittedAt)}
                      </Text>
                    </View>
                    {renderStatusBadge(sub.status)}
                  </View>

                  {sub.status === 'graded' && (
                    <View style={[styles.gradeInfo, { backgroundColor: '#10B981' + '10' }]}>
                      <Text style={[styles.gradeInfoText, { color: '#10B981' }]}>
                        Marks: {sub.marks}/{selectedAssignment?.maxMarks} | Feedback: {sub.feedback || 'N/A'}
                      </Text>
                    </View>
                  )}

                  {sub.status !== 'graded' && (
                    <TouchableOpacity
                      style={[styles.gradeButton, { backgroundColor: theme.primary }]}
                      onPress={() => openGradeModal(sub)}
                    >
                      <Text style={styles.gradeButtonText}>Grade</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))
            )}

            <View style={{ height: 20 }} />
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );

  const renderGradeModal = () => (
    <Modal
      visible={showGradeModal}
      animationType="fade"
      transparent
      onRequestClose={() => setShowGradeModal(false)}
    >
      <View style={styles.gradeModalOverlay}>
        <View style={[styles.gradeModalContent, { backgroundColor: theme.background }]}>
          <Text style={[styles.gradeModalTitle, { color: theme.text }]}>Grade Submission</Text>

          {selectedSubmission && (
            <>
              <Text style={[styles.gradeStudentName, { color: theme.textSecondary }]}>
                {selectedSubmission.studentName} (Roll: {selectedSubmission.rollNumber})
              </Text>

              <Text style={[styles.formLabel, { color: theme.text }]}>
                Marks (out of {selectedAssignment?.maxMarks})
              </Text>
              <TextInput
                style={[styles.formTextInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
                placeholder={`0 - ${selectedAssignment?.maxMarks}`}
                placeholderTextColor={theme.textSecondary}
                value={gradeMarks}
                onChangeText={setGradeMarks}
                keyboardType="numeric"
              />

              <Text style={[styles.formLabel, { color: theme.text }]}>Feedback</Text>
              <TextInput
                style={[styles.formTextArea, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
                placeholder="Enter feedback for the student"
                placeholderTextColor={theme.textSecondary}
                value={gradeFeedback}
                onChangeText={setGradeFeedback}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />

              <View style={styles.gradeModalActions}>
                <TouchableOpacity
                  style={[styles.gradeModalButton, { backgroundColor: theme.border }]}
                  onPress={() => setShowGradeModal(false)}
                >
                  <Text style={[styles.gradeModalButtonText, { color: theme.text }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.gradeModalButton, { backgroundColor: theme.primary }]}
                  onPress={handleGradeSubmission}
                  disabled={isGrading}
                >
                  {isGrading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={[styles.gradeModalButtonText, { color: '#FFFFFF' }]}>Save Grade</Text>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );

  // ============ MAIN RENDER ============

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading assignments...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {getLabel('assignments')}
        </Text>
        {isParent && (
          <Text style={[styles.headerSubtitle, { color: theme.textSecondary }]}>
            Your child's assignments
          </Text>
        )}
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {isTeacher && renderTeacherView()}
        {isAdmin && renderAdminView()}
        {(!isTeacher && !isAdmin) && renderStudentView()}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Modals */}
      {renderStudentDetailModal()}
      {renderTeacherAssignmentDetailModal()}
      {renderCreateModal()}
      {renderSubmissionsModal()}
      {renderGradeModal()}
    </SafeAreaView>
  );
}

// ============ STYLES ============

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },

  // Filter tabs
  filterContainer: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
  },

  // Summary cards
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 12,
  },
  summaryCard: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  summaryCount: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 4,
  },

  // Cards
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subjectDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  subjectTag: {
    fontSize: 12,
    fontWeight: '600',
  },
  classTag: {
    fontSize: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dueDateText: {
    fontSize: 12,
    fontWeight: '500',
  },
  maxMarksText: {
    fontSize: 12,
  },

  // Status badges
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  gradeTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  gradeTagText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // Progress
  progressSection: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressText: {
    fontSize: 12,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },

  // Card actions
  cardActions: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },

  // Create button
  createButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  // Section title
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 4,
  },

  // Admin meta
  adminMeta: {
    fontSize: 11,
    marginTop: 6,
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
  },

  // Modal
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  modalClose: {
    fontSize: 16,
    fontWeight: '500',
  },
  modalBody: {
    flex: 1,
    padding: 20,
  },
  modalSection: {
    marginBottom: 20,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalItemTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },

  // Detail boxes
  detailBox: {
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
  },
  detailValue: {
    fontSize: 15,
    lineHeight: 22,
  },
  detailRow: {
    flexDirection: 'row',
  },
  gradeValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#10B981',
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 11,
    marginTop: 4,
  },

  // Submissions
  submissionStats: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  submissionCard: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
  },
  submissionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  studentName: {
    fontSize: 15,
    fontWeight: '600',
  },
  rollNumber: {
    fontSize: 12,
    marginTop: 4,
  },
  gradeInfo: {
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
  },
  gradeInfoText: {
    fontSize: 13,
    fontWeight: '500',
  },
  gradeButton: {
    marginTop: 10,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  gradeButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },

  // Submit button
  submitButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  // Parent alert
  parentAlert: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 12,
  },
  parentAlertText: {
    fontSize: 14,
    fontWeight: '500',
  },

  // Form
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  formInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  formInputText: {
    fontSize: 15,
  },
  formTextInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  formTextArea: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    minHeight: 100,
  },

  // Picker dropdown
  pickerDropdown: {
    borderWidth: 1,
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },
  pickerItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pickerItemText: {
    fontSize: 15,
  },

  // Grade modal
  gradeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  gradeModalContent: {
    borderRadius: 16,
    padding: 24,
  },
  gradeModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  gradeStudentName: {
    fontSize: 14,
    marginBottom: 4,
  },
  gradeModalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  gradeModalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeModalButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
