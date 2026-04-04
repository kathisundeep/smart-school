import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

interface ExamResult {
  id: number;
  examName: string;
  examType: string;
  examDate: string;
  term: string;
  subject: string;
  score: number;
  maxScore: number;
  grade: string;
  remarks: string;
}

interface ExamGroup {
  examName: string;
  examType: string;
  examDate: string;
  term: string;
  results: ExamResult[];
  totalScore: number;
  totalMaxScore: number;
  percentage: number;
  overallGrade: string;
}

interface TermGroup {
  term: string;
  exams: ExamGroup[];
  totalScore: number;
  totalMaxScore: number;
  percentage: number;
}

// Teacher interfaces
interface ExamForGrading {
  id: number;
  name: string;
  type: string;
  subject: string;
  maxMarks: number;
  date: string;
  status: 'pending' | 'in_progress' | 'completed' | 'published';
  classesAssigned: string[];
}

interface StudentMark {
  studentId: string;
  studentName: string;
  rollNumber: string;
  marks: number | null;
  grade: string;
  remarks: string;
  isAbsent: boolean;
}

interface ClassInfo {
  id: string;
  name: string;
  section: string;
  studentCount: number;
}

export default function Results() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const isTeacher = user?.role === 'teacher';
  const isManagement = user?.role === 'management' || user?.role === 'admin' || user?.role === 'principal';

  // Management state
  const [showCreateExam, setShowCreateExam] = useState(false);
  const [examForm, setExamForm] = useState({
    name: '',
    type: 'Mid Term',
    classId: '',
    date: '',
  });
  const [examSubjects, setExamSubjects] = useState<{ name: string; maxMarks: number }[]>([
    { name: 'Mathematics', maxMarks: 100 },
    { name: 'Science', maxMarks: 100 },
    { name: 'English', maxMarks: 100 },
  ]);
  const [allExams, setAllExams] = useState<ExamForGrading[]>([]);
  const [managementClasses, setManagementClasses] = useState<ClassInfo[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  // Student/Parent state
  const [results, setResults] = useState<ExamResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedExam, setSelectedExam] = useState<ExamGroup | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);

  // Teacher state
  const [examsToGrade, setExamsToGrade] = useState<ExamForGrading[]>([]);
  const [teacherClasses, setTeacherClasses] = useState<ClassInfo[]>([]);
  const [selectedExamForGrading, setSelectedExamForGrading] = useState<ExamForGrading | null>(null);
  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null);
  const [studentMarks, setStudentMarks] = useState<StudentMark[]>([]);
  const [showMarksEntry, setShowMarksEntry] = useState(false);
  const [isLoadingMarks, setIsLoadingMarks] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTeacherTab, setActiveTeacherTab] = useState<'pending' | 'completed'>('pending');

  const addSubjectRow = () => {
    setExamSubjects([...examSubjects, { name: '', maxMarks: 100 }]);
  };

  const removeSubjectRow = (index: number) => {
    if (examSubjects.length > 1) {
      setExamSubjects(examSubjects.filter((_, i) => i !== index));
    }
  };

  const updateSubject = (index: number, field: 'name' | 'maxMarks', value: string) => {
    const updated = [...examSubjects];
    if (field === 'maxMarks') {
      updated[index].maxMarks = parseInt(value) || 0;
    } else {
      updated[index].name = value;
    }
    setExamSubjects(updated);
  };

  const handleCreateExam = async () => {
    if (!examForm.name || !examForm.classId || !examForm.date) {
      Alert.alert('Error', 'Please fill exam name, class, and date');
      return;
    }
    const validSubjects = examSubjects.filter(s => s.name.trim() && s.maxMarks > 0);
    if (validSubjects.length === 0) {
      Alert.alert('Error', 'Please add at least one subject with marks');
      return;
    }
    setIsCreating(true);
    try {
      await MockApiService.createExamSchedule({
        name: examForm.name,
        type: examForm.type,
        subject: validSubjects[0].name,
        classId: examForm.classId,
        date: examForm.date,
        subjects: validSubjects,
      });
      Alert.alert('Success', `Exam "${examForm.name}" created with ${validSubjects.length} subjects`);
      setShowCreateExam(false);
      setExamForm({ name: '', type: 'Mid Term', classId: '', date: '' });
      setExamSubjects([
        { name: 'Mathematics', maxMarks: 100 },
        { name: 'Science', maxMarks: 100 },
        { name: 'English', maxMarks: 100 },
      ]);
      loadResults();
    } catch (error) {
      Alert.alert('Error', 'Failed to create exam');
    } finally {
      setIsCreating(false);
    }
  };

  const totalMarks = examSubjects.reduce((sum, s) => sum + (s.maxMarks || 0), 0);

  const loadResults = async () => {
    try {
      if (isManagement) {
        const [exams, classes] = await Promise.all([
          MockApiService.getExamsToGrade('all'),
          MockApiService.getTeacherClasses('all'),
        ]);
        setAllExams(exams);
        setManagementClasses(classes);
      } else if (isTeacher) {
        const [exams, classes] = await Promise.all([
          MockApiService.getExamsToGrade(user?.id || 'teacher-1'),
          MockApiService.getTeacherClasses(user?.id || 'teacher-1'),
        ]);
        setExamsToGrade(exams);
        setTeacherClasses(classes);
      } else {
        const studentId = user?.children?.[0] || user?.id || 'student-1';
        const data = await MockApiService.getExamResults(studentId);
        setResults(data);
      }
    } catch (error) {
      console.error('Failed to load results:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadResults();
  };

  // Load student marks for a specific exam and class
  const loadStudentMarks = async (exam: ExamForGrading, classInfo: ClassInfo) => {
    setIsLoadingMarks(true);
    try {
      const marks = await MockApiService.getExamStudents(exam.id, classInfo.id);
      setStudentMarks(marks);
      setSelectedExamForGrading(exam);
      setSelectedClass(classInfo);
      setShowMarksEntry(true);
    } catch (error) {
      console.error('Failed to load student marks:', error);
      Alert.alert('Error', 'Failed to load student marks');
    } finally {
      setIsLoadingMarks(false);
    }
  };

  // Update individual student marks
  const updateStudentMark = (studentId: string, field: 'marks' | 'remarks' | 'isAbsent', value: any) => {
    setStudentMarks(prev => prev.map(student => {
      if (student.studentId === studentId) {
        const updated = { ...student, [field]: value };

        // Calculate grade when marks change
        if (field === 'marks' && selectedExamForGrading) {
          const marks = parseFloat(value) || 0;
          const maxMarks = selectedExamForGrading.maxMarks;
          const percentage = (marks / maxMarks) * 100;

          let grade = 'F';
          if (percentage >= 90) grade = 'A+';
          else if (percentage >= 80) grade = 'A';
          else if (percentage >= 70) grade = 'B+';
          else if (percentage >= 60) grade = 'B';
          else if (percentage >= 50) grade = 'C';
          else if (percentage >= 40) grade = 'D';

          updated.grade = grade;
        }

        // Clear marks if absent
        if (field === 'isAbsent' && value === true) {
          updated.marks = null;
          updated.grade = 'AB';
        }

        return updated;
      }
      return student;
    }));
  };

  // Save marks
  const saveMarks = async () => {
    if (!selectedExamForGrading || !selectedClass) return;

    // Validate marks
    const invalidMarks = studentMarks.filter(s =>
      !s.isAbsent && (s.marks === null || s.marks < 0 || s.marks > selectedExamForGrading.maxMarks)
    );

    if (invalidMarks.length > 0) {
      Alert.alert(
        'Invalid Marks',
        `Please enter valid marks (0-${selectedExamForGrading.maxMarks}) for all students or mark them as absent.`
      );
      return;
    }

    setIsSaving(true);
    try {
      await MockApiService.saveExamMarks(
        selectedExamForGrading.id,
        selectedClass.id,
        studentMarks,
        user?.id || 'teacher-1'
      );
      Alert.alert('Success', 'Marks saved successfully!');
      setShowMarksEntry(false);
      loadResults();
    } catch (error) {
      console.error('Failed to save marks:', error);
      Alert.alert('Error', 'Failed to save marks');
    } finally {
      setIsSaving(false);
    }
  };

  // Publish results
  const publishResults = async () => {
    if (!selectedExamForGrading || !selectedClass) return;

    Alert.alert(
      'Publish Results',
      'Are you sure you want to publish these results? Students and parents will be able to see them.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Publish',
          onPress: async () => {
            setIsSaving(true);
            try {
              await MockApiService.publishResults(selectedExamForGrading.id, selectedClass.id);
              Alert.alert('Success', 'Results published successfully!');
              setShowMarksEntry(false);
              loadResults();
            } catch (error) {
              console.error('Failed to publish results:', error);
              Alert.alert('Error', 'Failed to publish results');
            } finally {
              setIsSaving(false);
            }
          }
        }
      ]
    );
  };

  // Group results by exam name (for student view)
  const groupedResults: ExamGroup[] = React.useMemo(() => {
    const groups: Record<string, ExamResult[]> = {};

    results.forEach(result => {
      if (!groups[result.examName]) {
        groups[result.examName] = [];
      }
      groups[result.examName].push(result);
    });

    return Object.entries(groups).map(([examName, examResults]) => {
      const totalScore = examResults.reduce((sum, r) => sum + r.score, 0);
      const totalMaxScore = examResults.reduce((sum, r) => sum + r.maxScore, 0);
      const percentage = Math.round((totalScore / totalMaxScore) * 100);

      let overallGrade = 'F';
      if (percentage >= 90) overallGrade = 'A+';
      else if (percentage >= 80) overallGrade = 'A';
      else if (percentage >= 70) overallGrade = 'B+';
      else if (percentage >= 60) overallGrade = 'B';
      else if (percentage >= 50) overallGrade = 'C';
      else if (percentage >= 40) overallGrade = 'D';

      const firstResult = examResults[0];
      return {
        examName,
        examType: firstResult?.examType || 'Exam',
        examDate: firstResult?.examDate || '',
        term: firstResult?.term || '',
        results: examResults,
        totalScore,
        totalMaxScore,
        percentage,
        overallGrade,
      };
    }).sort((a, b) => new Date(b.examDate).getTime() - new Date(a.examDate).getTime());
  }, [results]);

  // Group exams by term
  const termGroups: TermGroup[] = React.useMemo(() => {
    const terms: Record<string, ExamGroup[]> = {};

    groupedResults.forEach(exam => {
      if (!terms[exam.term]) {
        terms[exam.term] = [];
      }
      terms[exam.term].push(exam);
    });

    return Object.entries(terms).map(([term, exams]) => {
      const totalScore = exams.reduce((sum, e) => sum + e.totalScore, 0);
      const totalMaxScore = exams.reduce((sum, e) => sum + e.totalMaxScore, 0);
      const percentage = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;

      return {
        term,
        exams: exams.sort((a, b) => new Date(a.examDate).getTime() - new Date(b.examDate).getTime()),
        totalScore,
        totalMaxScore,
        percentage,
      };
    }).sort((a, b) => {
      const termOrder = ['Term 1', 'Term 2', 'Term 3', 'Term 4'];
      return termOrder.indexOf(a.term) - termOrder.indexOf(b.term);
    });
  }, [groupedResults]);

  // Get unique terms for filter
  const terms = React.useMemo(() => {
    return [...new Set(groupedResults.map(e => e.term))].sort();
  }, [groupedResults]);

  // Filter exams by selected term
  const filteredExams = React.useMemo(() => {
    if (!selectedTerm) return groupedResults;
    return groupedResults.filter(e => e.term === selectedTerm);
  }, [groupedResults, selectedTerm]);

  // Filter teacher exams by status
  const filteredTeacherExams = React.useMemo(() => {
    if (activeTeacherTab === 'pending') {
      return examsToGrade.filter(e => e.status === 'pending' || e.status === 'in_progress');
    }
    return examsToGrade.filter(e => e.status === 'completed' || e.status === 'published');
  }, [examsToGrade, activeTeacherTab]);

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A+': return '#059669';
      case 'A': return '#10b981';
      case 'B+': return '#3b82f6';
      case 'B': return '#6366f1';
      case 'C': return '#f59e0b';
      case 'D': return '#f97316';
      case 'AB': return '#6b7280';
      default: return '#ef4444';
    }
  };

  const getPercentageColor = (percentage: number) => {
    if (percentage >= 80) return theme.success;
    if (percentage >= 60) return theme.primary;
    if (percentage >= 40) return theme.warning;
    return theme.error || '#ef4444';
  };

  const getExamTypeIcon = (type: string) => {
    switch (type) {
      case 'Unit Test': return '📝';
      case 'Class Test': return '✏️';
      case 'Quarterly': return '📋';
      case 'Half Yearly': return '📊';
      case 'Pre-Final': return '📑';
      case 'Final': return '🏆';
      case 'Mock Test': return '🎯';
      default: return '📄';
    }
  };

  const getExamTypeColor = (type: string) => {
    switch (type) {
      case 'Unit Test': return '#6366f1';
      case 'Class Test': return '#8b5cf6';
      case 'Quarterly': return '#3b82f6';
      case 'Half Yearly': return '#0891b2';
      case 'Pre-Final': return '#f59e0b';
      case 'Final': return '#059669';
      case 'Mock Test': return '#ec4899';
      default: return theme.primary;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#f59e0b';
      case 'in_progress': return '#3b82f6';
      case 'completed': return '#10b981';
      case 'published': return '#059669';
      default: return theme.textSecondary;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleExamPress = (exam: ExamGroup) => {
    setSelectedExam(exam);
    setShowModal(true);
  };

  // Calculate overall stats (for student view)
  const overallStats = React.useMemo(() => {
    if (results.length === 0) return null;

    const totalScore = results.reduce((sum, r) => sum + r.score, 0);
    const totalMaxScore = results.reduce((sum, r) => sum + r.maxScore, 0);
    const percentage = Math.round((totalScore / totalMaxScore) * 100);
    const subjects = [...new Set(results.map(r => r.subject))].length;
    const exams = [...new Set(results.map(r => r.examName))].length;

    // Calculate best and weakest subjects
    const subjectScores: Record<string, { score: number; max: number }> = {};
    results.forEach(r => {
      if (!subjectScores[r.subject]) {
        subjectScores[r.subject] = { score: 0, max: 0 };
      }
      subjectScores[r.subject].score += r.score;
      subjectScores[r.subject].max += r.maxScore;
    });

    const subjectPercentages = Object.entries(subjectScores).map(([subject, data]) => ({
      subject,
      percentage: Math.round((data.score / data.max) * 100),
    })).sort((a, b) => b.percentage - a.percentage);

    return {
      totalScore,
      totalMaxScore,
      percentage,
      subjects,
      exams,
      bestSubject: subjectPercentages[0],
      weakestSubject: subjectPercentages[subjectPercentages.length - 1],
    };
  }, [results]);

  // Calculate marks entry stats
  const marksEntryStats = React.useMemo(() => {
    const entered = studentMarks.filter(s => s.marks !== null || s.isAbsent).length;
    const pending = studentMarks.filter(s => s.marks === null && !s.isAbsent).length;
    const absent = studentMarks.filter(s => s.isAbsent).length;
    const average = studentMarks.filter(s => s.marks !== null && !s.isAbsent).length > 0
      ? studentMarks.filter(s => s.marks !== null && !s.isAbsent).reduce((sum, s) => sum + (s.marks || 0), 0) /
        studentMarks.filter(s => s.marks !== null && !s.isAbsent).length
      : 0;

    return { entered, pending, absent, average };
  }, [studentMarks]);

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading results...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Management View - Create & manage exams
  if (isManagement) {
    const examTypes = ['Unit Test', 'Mid Term', 'Final Exam', 'Quarterly', 'Half Yearly', 'Annual'];
    const subjectOptions = ['Mathematics', 'Science', 'English', 'Hindi', 'Social Studies', 'Telugu', 'Computer Science', 'Physical Education', 'Art'];

    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.card }]}>
          <Text style={[styles.title, { color: theme.text }]}>
            Exam Management
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Create exams and track results
          </Text>
        </View>

        {/* Create Exam Button */}
        <TouchableOpacity
          style={[styles.mgmtCreateButton, { backgroundColor: theme.primary }]}
          onPress={() => setShowCreateExam(true)}
        >
          <Text style={styles.mgmtCreateButtonText}>+ Create New Exam</Text>
        </TouchableOpacity>

        <ScrollView
          style={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
          }
        >
          {/* Exam Stats */}
          <View style={styles.mgmtStatsRow}>
            <View style={[styles.mgmtStatCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.mgmtStatValue, { color: theme.primary }]}>{allExams.length}</Text>
              <Text style={[styles.mgmtStatLabel, { color: theme.textSecondary }]}>Total Exams</Text>
            </View>
            <View style={[styles.mgmtStatCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.mgmtStatValue, { color: theme.warning || '#f59e0b' }]}>
                {allExams.filter(e => e.status === 'pending').length}
              </Text>
              <Text style={[styles.mgmtStatLabel, { color: theme.textSecondary }]}>Pending</Text>
            </View>
            <View style={[styles.mgmtStatCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.mgmtStatValue, { color: theme.success || '#10b981' }]}>
                {allExams.filter(e => e.status === 'published').length}
              </Text>
              <Text style={[styles.mgmtStatLabel, { color: theme.textSecondary }]}>Published</Text>
            </View>
          </View>

          {/* Existing Exams List */}
          <Text style={[styles.mgmtSectionTitle, { color: theme.text }]}>All Exams</Text>
          {allExams.length === 0 ? (
            <View style={[styles.mgmtEmptyState, { backgroundColor: theme.card }]}>
              <Text style={{ fontSize: 40 }}>📋</Text>
              <Text style={[styles.mgmtEmptyText, { color: theme.textSecondary }]}>No exams created yet</Text>
            </View>
          ) : (
            allExams.map((exam) => (
              <View key={exam.id} style={[styles.mgmtExamCard, { backgroundColor: theme.card }]}>
                <View style={styles.mgmtExamCardHeader}>
                  <Text style={[styles.mgmtExamName, { color: theme.text }]}>{exam.name}</Text>
                  <View style={[
                    styles.mgmtStatusBadge,
                    { backgroundColor: exam.status === 'published' ? '#10b98120' : exam.status === 'completed' ? '#3b82f620' : '#f59e0b20' }
                  ]}>
                    <Text style={[
                      styles.mgmtStatusText,
                      { color: exam.status === 'published' ? '#10b981' : exam.status === 'completed' ? '#3b82f6' : '#f59e0b' }
                    ]}>
                      {exam.status.charAt(0).toUpperCase() + exam.status.slice(1)}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.mgmtExamDetail, { color: theme.textSecondary }]}>
                  {exam.subject} • {exam.type} • Max: {exam.maxMarks}
                </Text>
                <Text style={[styles.mgmtExamDetail, { color: theme.textSecondary }]}>
                  Class: {(exam as any).className || exam.classesAssigned?.join(', ') || 'All'} • Date: {exam.date}
                </Text>
                {exam.status === 'pending' && (
                  <TouchableOpacity
                    style={[styles.mgmtDeleteBtn, { borderColor: theme.error || '#ef4444' }]}
                    onPress={() => {
                      Alert.alert('Delete Exam', `Delete "${exam.name}"?`, [
                        { text: 'Cancel' },
                        { text: 'Delete', style: 'destructive', onPress: async () => {
                          await MockApiService.deleteExamSchedule(exam.id);
                          loadResults();
                        }},
                      ]);
                    }}
                  >
                    <Text style={{ color: theme.error || '#ef4444', fontSize: 13 }}>Delete</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))
          )}
          <View style={{ height: 30 }} />
        </ScrollView>

        {/* Create Exam Modal */}
        <Modal visible={showCreateExam} animationType="slide" presentationStyle="pageSheet">
          <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={[styles.header, { backgroundColor: theme.card }]}>
              <View style={styles.mgmtModalHeaderRow}>
                <TouchableOpacity onPress={() => setShowCreateExam(false)}>
                  <Text style={[styles.mgmtCancelText, { color: theme.primary }]}>Cancel</Text>
                </TouchableOpacity>
                <Text style={[styles.title, { color: theme.text, flex: 1, textAlign: 'center' }]}>
                  Create Exam
                </Text>
                <TouchableOpacity onPress={handleCreateExam} disabled={isCreating}>
                  <Text style={[styles.mgmtCancelText, { color: isCreating ? theme.textSecondary : theme.primary }]}>
                    {isCreating ? 'Creating...' : 'Create'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
              {/* Exam Name */}
              <Text style={[styles.mgmtFieldLabel, { color: theme.text }]}>Exam Name *</Text>
              <TextInput
                style={[styles.mgmtInput, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                placeholder="e.g. Mid Term Exam 2025"
                placeholderTextColor={theme.textSecondary}
                value={examForm.name}
                onChangeText={(v) => setExamForm({ ...examForm, name: v })}
              />

              {/* Exam Type */}
              <Text style={[styles.mgmtFieldLabel, { color: theme.text }]}>Exam Type *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mgmtChipRow}>
                {examTypes.map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.mgmtChip,
                      { borderColor: theme.border },
                      examForm.type === type && { backgroundColor: theme.primary, borderColor: theme.primary }
                    ]}
                    onPress={() => setExamForm({ ...examForm, type })}
                  >
                    <Text style={[
                      styles.mgmtChipText,
                      { color: examForm.type === type ? 'white' : theme.text }
                    ]}>{type}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Class */}
              <Text style={[styles.mgmtFieldLabel, { color: theme.text }]}>Class *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mgmtChipRow}>
                {managementClasses.map((cls) => (
                  <TouchableOpacity
                    key={cls.id}
                    style={[
                      styles.mgmtChip,
                      { borderColor: theme.border },
                      examForm.classId === cls.id && { backgroundColor: theme.primary, borderColor: theme.primary }
                    ]}
                    onPress={() => setExamForm({ ...examForm, classId: cls.id })}
                  >
                    <Text style={[
                      styles.mgmtChipText,
                      { color: examForm.classId === cls.id ? 'white' : theme.text }
                    ]}>{cls.name} {cls.section}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Date */}
              <Text style={[styles.mgmtFieldLabel, { color: theme.text }]}>Date *</Text>
              <TextInput
                style={[styles.mgmtInput, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={theme.textSecondary}
                value={examForm.date}
                onChangeText={(v) => setExamForm({ ...examForm, date: v })}
              />

              {/* Subjects & Marks */}
              <View style={styles.mgmtSubjectsHeader}>
                <Text style={[styles.mgmtFieldLabel, { color: theme.text, marginBottom: 0 }]}>Subjects & Max Marks *</Text>
                <TouchableOpacity onPress={addSubjectRow}>
                  <Text style={[styles.mgmtAddSubjectBtn, { color: theme.primary }]}>+ Add Subject</Text>
                </TouchableOpacity>
              </View>

              {examSubjects.map((subj, index) => (
                <View key={index} style={styles.mgmtSubjectRow}>
                  <View style={styles.mgmtSubjectNameWrap}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {subjectOptions.map((opt) => (
                        <TouchableOpacity
                          key={opt}
                          style={[
                            styles.mgmtMiniChip,
                            { borderColor: theme.border },
                            subj.name === opt && { backgroundColor: theme.primary, borderColor: theme.primary }
                          ]}
                          onPress={() => updateSubject(index, 'name', opt)}
                        >
                          <Text style={[
                            styles.mgmtMiniChipText,
                            { color: subj.name === opt ? 'white' : theme.textSecondary }
                          ]}>{opt}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                  <View style={styles.mgmtMarksInputRow}>
                    <TextInput
                      style={[styles.mgmtMarksInput, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                      placeholder="Max"
                      placeholderTextColor={theme.textSecondary}
                      keyboardType="numeric"
                      value={String(subj.maxMarks || '')}
                      onChangeText={(v) => updateSubject(index, 'maxMarks', v)}
                    />
                    {examSubjects.length > 1 && (
                      <TouchableOpacity onPress={() => removeSubjectRow(index)} style={styles.mgmtRemoveBtn}>
                        <Text style={{ color: theme.error || '#ef4444', fontSize: 18 }}>✕</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}

              {/* Total */}
              <View style={[styles.mgmtTotalRow, { borderTopColor: theme.border }]}>
                <Text style={[styles.mgmtTotalLabel, { color: theme.text }]}>
                  Total ({examSubjects.filter(s => s.name).length} subjects)
                </Text>
                <Text style={[styles.mgmtTotalValue, { color: theme.primary }]}>{totalMarks} marks</Text>
              </View>

              <View style={{ height: 40 }} />
            </ScrollView>
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    );
  }

  // Teacher View
  if (isTeacher) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.card }]}>
          <Text style={[styles.title, { color: theme.text }]}>
            Exam Marks Entry
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Enter and manage student marks
          </Text>
        </View>

        {/* Tab Selector */}
        <View style={[styles.tabContainer, { backgroundColor: theme.card }]}>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTeacherTab === 'pending' && { backgroundColor: theme.primary }
            ]}
            onPress={() => setActiveTeacherTab('pending')}
          >
            <Text style={[
              styles.tabText,
              { color: activeTeacherTab === 'pending' ? 'white' : theme.textSecondary }
            ]}>
              Pending ({examsToGrade.filter(e => e.status === 'pending' || e.status === 'in_progress').length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTeacherTab === 'completed' && { backgroundColor: theme.primary }
            ]}
            onPress={() => setActiveTeacherTab('completed')}
          >
            <Text style={[
              styles.tabText,
              { color: activeTeacherTab === 'completed' ? 'white' : theme.textSecondary }
            ]}>
              Completed ({examsToGrade.filter(e => e.status === 'completed' || e.status === 'published').length})
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
            />
          }
        >
          {filteredTeacherExams.length > 0 ? (
            filteredTeacherExams.map((exam) => (
              <View
                key={exam.id}
                style={[styles.teacherExamCard, { backgroundColor: theme.card }]}
              >
                <View style={[styles.examTypeIndicator, { backgroundColor: getExamTypeColor(exam.type) }]} />
                <View style={styles.teacherExamContent}>
                  <View style={styles.teacherExamHeader}>
                    <View style={styles.teacherExamInfo}>
                      <Text style={styles.teacherExamIcon}>{getExamTypeIcon(exam.type)}</Text>
                      <View style={styles.teacherExamDetails}>
                        <Text style={[styles.teacherExamName, { color: theme.text }]}>
                          {exam.name}
                        </Text>
                        <Text style={[styles.teacherExamSubject, { color: theme.primary }]}>
                          {exam.subject}
                        </Text>
                      </View>
                    </View>
                    <View style={[styles.statusTag, { backgroundColor: getStatusColor(exam.status) + '20' }]}>
                      <Text style={[styles.statusText, { color: getStatusColor(exam.status) }]}>
                        {exam.status.charAt(0).toUpperCase() + exam.status.slice(1).replace('_', ' ')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.teacherExamMeta}>
                    <View style={styles.metaItem}>
                      <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>Date</Text>
                      <Text style={[styles.metaValue, { color: theme.text }]}>{formatDate(exam.date)}</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>Max Marks</Text>
                      <Text style={[styles.metaValue, { color: theme.text }]}>{exam.maxMarks}</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>Type</Text>
                      <Text style={[styles.metaValue, { color: theme.text }]}>{exam.type}</Text>
                    </View>
                  </View>

                  <Text style={[styles.classesLabel, { color: theme.textSecondary }]}>
                    Classes to Grade:
                  </Text>
                  <View style={styles.classesGrid}>
                    {exam.classesAssigned.map((classId) => {
                      const classInfo = teacherClasses.find(c => c.id === classId);
                      if (!classInfo) return null;
                      return (
                        <TouchableOpacity
                          key={classId}
                          style={[styles.classButton, { backgroundColor: theme.primary + '15', borderColor: theme.primary }]}
                          onPress={() => loadStudentMarks(exam, classInfo)}
                        >
                          <Text style={[styles.classButtonText, { color: theme.primary }]}>
                            {classInfo.name}
                          </Text>
                          <Text style={[styles.classStudentCount, { color: theme.textSecondary }]}>
                            {classInfo.studentCount} students
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>
            ))
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
              <Text style={styles.emptyIcon}>
                {activeTeacherTab === 'pending' ? '✅' : '📊'}
              </Text>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {activeTeacherTab === 'pending'
                  ? 'No pending exams to grade'
                  : 'No completed exams yet'}
              </Text>
            </View>
          )}

          <View style={{ height: 30 }} />
        </ScrollView>

        {/* Marks Entry Modal */}
        <Modal
          visible={showMarksEntry}
          animationType="slide"
          onRequestClose={() => setShowMarksEntry(false)}
        >
          <SafeAreaView style={[styles.marksEntryContainer, { backgroundColor: theme.background }]}>
            {/* Header */}
            <View style={[styles.marksEntryHeader, { backgroundColor: theme.card }]}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => setShowMarksEntry(false)}
              >
                <Text style={[styles.backButtonText, { color: theme.primary }]}>Cancel</Text>
              </TouchableOpacity>
              <View style={styles.marksEntryTitleContainer}>
                <Text style={[styles.marksEntryTitle, { color: theme.text }]}>
                  {selectedExamForGrading?.name}
                </Text>
                <Text style={[styles.marksEntrySubtitle, { color: theme.textSecondary }]}>
                  {selectedClass?.name} | Max: {selectedExamForGrading?.maxMarks} marks
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.saveButton, { backgroundColor: theme.primary }]}
                onPress={saveMarks}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.saveButtonText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Stats Bar */}
            <View style={[styles.statsBar, { backgroundColor: theme.card }]}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.success }]}>
                  {marksEntryStats.entered}
                </Text>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Entered</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.warning }]}>
                  {marksEntryStats.pending}
                </Text>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Pending</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.textSecondary }]}>
                  {marksEntryStats.absent}
                </Text>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Absent</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.primary }]}>
                  {marksEntryStats.average.toFixed(1)}
                </Text>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Avg</Text>
              </View>
            </View>

            {isLoadingMarks ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
                  Loading students...
                </Text>
              </View>
            ) : (
              <ScrollView style={styles.studentsList}>
                {studentMarks.map((student, index) => (
                  <View
                    key={student.studentId}
                    style={[
                      styles.studentMarkCard,
                      { backgroundColor: theme.card },
                      student.isAbsent && styles.absentCard,
                    ]}
                  >
                    <View style={styles.studentInfo}>
                      <Text style={[styles.rollNumber, { color: theme.textSecondary }]}>
                        #{student.rollNumber}
                      </Text>
                      <Text style={[styles.studentName, { color: theme.text }]}>
                        {student.studentName}
                      </Text>
                    </View>

                    <View style={styles.marksSection}>
                      <View style={styles.marksInputContainer}>
                        <TextInput
                          style={[
                            styles.marksInput,
                            {
                              backgroundColor: theme.background,
                              color: theme.text,
                              borderColor: student.isAbsent ? theme.textSecondary : theme.primary,
                            },
                            student.isAbsent && styles.disabledInput,
                          ]}
                          value={student.marks !== null ? student.marks.toString() : ''}
                          onChangeText={(value) => updateStudentMark(student.studentId, 'marks', value)}
                          keyboardType="numeric"
                          placeholder={student.isAbsent ? 'AB' : 'Marks'}
                          placeholderTextColor={theme.textSecondary}
                          editable={!student.isAbsent}
                          maxLength={3}
                        />
                        <Text style={[styles.maxMarksText, { color: theme.textSecondary }]}>
                          / {selectedExamForGrading?.maxMarks}
                        </Text>
                      </View>

                      <View style={[styles.gradeTag, { backgroundColor: getGradeColor(student.grade) + '20' }]}>
                        <Text style={[styles.gradeText, { color: getGradeColor(student.grade) }]}>
                          {student.grade || '-'}
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.absentToggle,
                          {
                            backgroundColor: student.isAbsent ? '#ef4444' : theme.background,
                            borderColor: student.isAbsent ? '#ef4444' : theme.border,
                          }
                        ]}
                        onPress={() => updateStudentMark(student.studentId, 'isAbsent', !student.isAbsent)}
                      >
                        <Text style={[
                          styles.absentToggleText,
                          { color: student.isAbsent ? 'white' : theme.textSecondary }
                        ]}>
                          AB
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <TextInput
                      style={[
                        styles.remarksInput,
                        {
                          backgroundColor: theme.background,
                          color: theme.text,
                          borderColor: theme.border,
                        }
                      ]}
                      value={student.remarks}
                      onChangeText={(value) => updateStudentMark(student.studentId, 'remarks', value)}
                      placeholder="Add remarks (optional)"
                      placeholderTextColor={theme.textSecondary}
                    />
                  </View>
                ))}

                {/* Action Buttons */}
                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={[styles.publishButton, { backgroundColor: theme.success }]}
                    onPress={publishResults}
                    disabled={isSaving || marksEntryStats.pending > 0}
                  >
                    <Text style={styles.publishButtonText}>
                      Publish Results
                    </Text>
                  </TouchableOpacity>
                  {marksEntryStats.pending > 0 && (
                    <Text style={[styles.warningText, { color: theme.warning }]}>
                      Complete all marks entry before publishing
                    </Text>
                  )}
                </View>

                <View style={{ height: 50 }} />
              </ScrollView>
            )}
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    );
  }

  // Student/Parent View
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>
          {getLabel('results')}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Academic Year 2024-25
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
          />
        }
      >
        {/* Overall Performance Card */}
        {overallStats && (
          <View style={[styles.overallCard, { backgroundColor: theme.primary }]}>
            <Text style={styles.overallTitle}>Overall Performance</Text>
            <View style={styles.overallStats}>
              <View style={styles.overallStatItem}>
                <Text style={styles.overallStatValue}>{overallStats.percentage}%</Text>
                <Text style={styles.overallStatLabel}>Average</Text>
              </View>
              <View style={styles.overallDivider} />
              <View style={styles.overallStatItem}>
                <Text style={styles.overallStatValue}>{overallStats.exams}</Text>
                <Text style={styles.overallStatLabel}>Exams</Text>
              </View>
              <View style={styles.overallDivider} />
              <View style={styles.overallStatItem}>
                <Text style={styles.overallStatValue}>{overallStats.subjects}</Text>
                <Text style={styles.overallStatLabel}>Subjects</Text>
              </View>
            </View>
            <View style={styles.overallScoreBar}>
              <View
                style={[
                  styles.overallScoreFill,
                  { width: `${overallStats.percentage}%` }
                ]}
              />
            </View>
            <View style={styles.subjectHighlights}>
              {overallStats.bestSubject && (
                <View style={styles.subjectHighlight}>
                  <Text style={styles.highlightLabel}>Best Subject</Text>
                  <Text style={styles.highlightValue}>
                    {overallStats.bestSubject.subject} ({overallStats.bestSubject.percentage}%)
                  </Text>
                </View>
              )}
              {overallStats.weakestSubject && overallStats.weakestSubject.subject !== overallStats.bestSubject?.subject && (
                <View style={styles.subjectHighlight}>
                  <Text style={styles.highlightLabel}>Needs Focus</Text>
                  <Text style={styles.highlightValue}>
                    {overallStats.weakestSubject.subject} ({overallStats.weakestSubject.percentage}%)
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Term-wise Summary */}
        {termGroups.length > 0 && (
          <View style={styles.termSummarySection}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Term-wise Progress
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.termCards}>
              {termGroups.map((termGroup, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.termCard,
                    {
                      backgroundColor: selectedTerm === termGroup.term ? theme.primary : theme.card,
                      borderColor: theme.primary,
                    }
                  ]}
                  onPress={() => setSelectedTerm(selectedTerm === termGroup.term ? null : termGroup.term)}
                >
                  <Text style={[
                    styles.termName,
                    { color: selectedTerm === termGroup.term ? 'white' : theme.text }
                  ]}>
                    {termGroup.term}
                  </Text>
                  <Text style={[
                    styles.termPercentage,
                    { color: selectedTerm === termGroup.term ? 'white' : getPercentageColor(termGroup.percentage) }
                  ]}>
                    {termGroup.percentage}%
                  </Text>
                  <Text style={[
                    styles.termExamCount,
                    { color: selectedTerm === termGroup.term ? 'rgba(255,255,255,0.8)' : theme.textSecondary }
                  ]}>
                    {termGroup.exams.length} exams
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Term Filter Pills */}
        <View style={styles.filterSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={[
                styles.filterPill,
                {
                  backgroundColor: !selectedTerm ? theme.primary : theme.card,
                  borderColor: theme.primary,
                }
              ]}
              onPress={() => setSelectedTerm(null)}
            >
              <Text style={[
                styles.filterPillText,
                { color: !selectedTerm ? 'white' : theme.primary }
              ]}>
                All Exams
              </Text>
            </TouchableOpacity>
            {terms.map((term, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: selectedTerm === term ? theme.primary : theme.card,
                    borderColor: theme.primary,
                  }
                ]}
                onPress={() => setSelectedTerm(selectedTerm === term ? null : term)}
              >
                <Text style={[
                  styles.filterPillText,
                  { color: selectedTerm === term ? 'white' : theme.primary }
                ]}>
                  {term}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Exam Results */}
        {filteredExams.length > 0 ? (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {selectedTerm ? `${selectedTerm} Results` : 'All Examination Results'} ({filteredExams.length})
            </Text>
            {filteredExams.map((exam, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.examCard, { backgroundColor: theme.card }]}
                onPress={() => handleExamPress(exam)}
                activeOpacity={0.7}
              >
                <View style={[styles.examTypeIndicator, { backgroundColor: getExamTypeColor(exam.examType) }]} />
                <View style={styles.examContent}>
                  <View style={styles.examHeader}>
                    <View style={styles.examInfo}>
                      <View style={styles.examNameRow}>
                        <Text style={styles.examTypeIcon}>{getExamTypeIcon(exam.examType)}</Text>
                        <Text style={[styles.examName, { color: theme.text }]} numberOfLines={1}>
                          {exam.examName}
                        </Text>
                      </View>
                      <View style={styles.examMeta}>
                        <View style={[styles.examTypeTag, { backgroundColor: getExamTypeColor(exam.examType) + '20' }]}>
                          <Text style={[styles.examTypeText, { color: getExamTypeColor(exam.examType) }]}>
                            {exam.examType}
                          </Text>
                        </View>
                        <Text style={[styles.examDate, { color: theme.textSecondary }]}>
                          {formatDate(exam.examDate)}
                        </Text>
                      </View>
                    </View>
                    <View style={[styles.gradeTagLarge, { backgroundColor: getGradeColor(exam.overallGrade) }]}>
                      <Text style={styles.gradeTextLarge}>{exam.overallGrade}</Text>
                    </View>
                  </View>

                  <View style={styles.examStats}>
                    <View style={styles.examStatItem}>
                      <Text style={[styles.examStatLabel, { color: theme.textSecondary }]}>Score</Text>
                      <Text style={[styles.examStatValue, { color: theme.text }]}>
                        {exam.totalScore}/{exam.totalMaxScore}
                      </Text>
                    </View>
                    <View style={styles.examStatItem}>
                      <Text style={[styles.examStatLabel, { color: theme.textSecondary }]}>Percentage</Text>
                      <Text style={[styles.examStatValue, { color: getPercentageColor(exam.percentage) }]}>
                        {exam.percentage}%
                      </Text>
                    </View>
                    <View style={styles.examStatItem}>
                      <Text style={[styles.examStatLabel, { color: theme.textSecondary }]}>Subjects</Text>
                      <Text style={[styles.examStatValue, { color: theme.text }]}>
                        {exam.results.length}
                      </Text>
                    </View>
                  </View>

                  {/* Progress Bar */}
                  <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${exam.percentage}%`,
                          backgroundColor: getPercentageColor(exam.percentage),
                        }
                      ]}
                    />
                  </View>

                  {/* Subject Preview */}
                  <View style={styles.subjectPreview}>
                    {exam.results.slice(0, 4).map((result, idx) => (
                      <View key={idx} style={[styles.subjectPreviewItem, { backgroundColor: theme.background }]}>
                        <Text style={[styles.subjectPreviewName, { color: theme.textSecondary }]} numberOfLines={1}>
                          {result.subject.substring(0, 3)}
                        </Text>
                        <Text style={[styles.subjectPreviewGrade, { color: getGradeColor(result.grade) }]}>
                          {result.grade}
                        </Text>
                      </View>
                    ))}
                    {exam.results.length > 4 && (
                      <View style={[styles.subjectPreviewItem, { backgroundColor: theme.background }]}>
                        <Text style={[styles.moreText, { color: theme.primary }]}>
                          +{exam.results.length - 4}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.viewDetails}>
                    <Text style={[styles.viewDetailsText, { color: theme.primary }]}>
                      View Details
                    </Text>
                    <Text style={[styles.viewDetailsArrow, { color: theme.primary }]}>→</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </>
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyIcon}>📊</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No results available yet
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.textSecondary }]}>
              Results will appear here after examinations
            </Text>
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Exam Detail Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            {selectedExam && (
              <>
                {/* Modal Header */}
                <View style={[styles.modalHeader, { backgroundColor: getExamTypeColor(selectedExam.examType) + '15' }]}>
                  <View style={styles.modalHeaderContent}>
                    <View style={styles.modalTitleRow}>
                      <Text style={styles.modalExamIcon}>{getExamTypeIcon(selectedExam.examType)}</Text>
                      <View style={styles.modalTitleContent}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>
                          {selectedExam.examName}
                        </Text>
                        <View style={styles.modalMetaRow}>
                          <View style={[styles.modalTypeTag, { backgroundColor: getExamTypeColor(selectedExam.examType) }]}>
                            <Text style={styles.modalTypeText}>{selectedExam.examType}</Text>
                          </View>
                          <Text style={[styles.modalDate, { color: theme.textSecondary }]}>
                            {formatDate(selectedExam.examDate)}
                          </Text>
                        </View>
                      </View>
                    </View>
                    <View style={styles.modalHeaderStats}>
                      <View style={[styles.modalGradeTag, { backgroundColor: getGradeColor(selectedExam.overallGrade) }]}>
                        <Text style={styles.modalGradeText}>{selectedExam.overallGrade}</Text>
                      </View>
                      <Text style={[styles.modalPercentage, { color: getPercentageColor(selectedExam.percentage) }]}>
                        {selectedExam.percentage}%
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.modalScore, { color: theme.textSecondary }]}>
                    Total: {selectedExam.totalScore} / {selectedExam.totalMaxScore} marks
                  </Text>
                </View>

                {/* Subject Results */}
                <ScrollView style={styles.modalBody}>
                  <Text style={[styles.modalSectionTitle, { color: theme.text }]}>
                    Subject-wise Results
                  </Text>
                  {selectedExam.results.map((result, index) => (
                    <View
                      key={index}
                      style={[styles.subjectCard, { backgroundColor: theme.background }]}
                    >
                      <View style={styles.subjectHeader}>
                        <Text style={[styles.subjectName, { color: theme.text }]}>
                          {result.subject}
                        </Text>
                        <View style={[styles.subjectGradeTag, { backgroundColor: getGradeColor(result.grade) + '20' }]}>
                          <Text style={[styles.subjectGradeText, { color: getGradeColor(result.grade) }]}>
                            {result.grade}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.subjectScoreRow}>
                        <View style={styles.subjectScoreItem}>
                          <Text style={[styles.subjectScoreLabel, { color: theme.textSecondary }]}>
                            Score
                          </Text>
                          <Text style={[styles.subjectScoreValue, { color: theme.text }]}>
                            {result.score} / {result.maxScore}
                          </Text>
                        </View>
                        <View style={styles.subjectScoreItem}>
                          <Text style={[styles.subjectScoreLabel, { color: theme.textSecondary }]}>
                            Percentage
                          </Text>
                          <Text style={[styles.subjectScoreValue, { color: getPercentageColor(Math.round((result.score / result.maxScore) * 100)) }]}>
                            {Math.round((result.score / result.maxScore) * 100)}%
                          </Text>
                        </View>
                      </View>

                      {/* Progress Bar */}
                      <View style={[styles.subjectProgressBar, { backgroundColor: theme.border }]}>
                        <View
                          style={[
                            styles.subjectProgressFill,
                            {
                              width: `${(result.score / result.maxScore) * 100}%`,
                              backgroundColor: getGradeColor(result.grade),
                            }
                          ]}
                        />
                      </View>

                      {result.remarks && (
                        <View style={styles.remarksContainer}>
                          <Text style={[styles.remarksLabel, { color: theme.textSecondary }]}>
                            Teacher's Remarks:
                          </Text>
                          <Text style={[styles.remarksText, { color: theme.text }]}>
                            {result.remarks}
                          </Text>
                        </View>
                      )}
                    </View>
                  ))}
                </ScrollView>

                {/* Modal Footer */}
                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={[styles.closeButton, { backgroundColor: theme.primary }]}
                    onPress={() => setShowModal(false)}
                  >
                    <Text style={styles.closeButtonText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    padding: 6,
    margin: 15,
    marginBottom: 0,
    borderRadius: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  // Teacher exam card styles
  teacherExamCard: {
    flexDirection: 'row',
    borderRadius: 16,
    marginBottom: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  teacherExamContent: {
    flex: 1,
    padding: 16,
  },
  teacherExamHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  teacherExamInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  teacherExamIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  teacherExamDetails: {
    flex: 1,
  },
  teacherExamName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  teacherExamSubject: {
    fontSize: 14,
    fontWeight: '500',
  },
  statusTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  teacherExamMeta: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  metaItem: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  classesLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  classesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  classButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 100,
  },
  classButtonText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  classStudentCount: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 2,
  },
  // Marks Entry Modal styles
  marksEntryContainer: {
    flex: 1,
  },
  marksEntryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    paddingVertical: 8,
    paddingRight: 10,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  marksEntryTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  marksEntryTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  marksEntrySubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  saveButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  statsBar: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#e5e5e5',
    marginVertical: 5,
  },
  studentsList: {
    flex: 1,
    padding: 15,
  },
  studentMarkCard: {
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },
  absentCard: {
    opacity: 0.7,
  },
  studentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  rollNumber: {
    fontSize: 12,
    fontWeight: '600',
    marginRight: 10,
    minWidth: 35,
  },
  studentName: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  marksSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  marksInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  marksInput: {
    width: 70,
    height: 44,
    borderWidth: 2,
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '600',
  },
  disabledInput: {
    opacity: 0.5,
  },
  maxMarksText: {
    fontSize: 14,
    marginLeft: 8,
  },
  gradeTag: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 45,
    alignItems: 'center',
  },
  gradeText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  absentToggle: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 45,
    alignItems: 'center',
  },
  absentToggleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  remarksInput: {
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  actionButtons: {
    paddingTop: 20,
    alignItems: 'center',
  },
  publishButton: {
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 12,
  },
  publishButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  warningText: {
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center',
  },
  // Student view styles
  overallCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  overallTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
    marginBottom: 15,
  },
  overallStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  overallStatItem: {
    alignItems: 'center',
  },
  overallStatValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
  },
  overallStatLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  overallDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  overallScoreBar: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 4,
    marginBottom: 12,
  },
  overallScoreFill: {
    height: '100%',
    backgroundColor: 'white',
    borderRadius: 4,
  },
  subjectHighlights: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  subjectHighlight: {
    flex: 1,
  },
  highlightLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 2,
  },
  highlightValue: {
    fontSize: 13,
    color: 'white',
    fontWeight: '500',
  },
  termSummarySection: {
    marginBottom: 15,
  },
  termCards: {
    marginTop: 10,
  },
  termCard: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 1,
    minWidth: 100,
    alignItems: 'center',
  },
  termName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  termPercentage: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  termExamCount: {
    fontSize: 11,
    marginTop: 4,
  },
  filterSection: {
    marginBottom: 20,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
  },
  examCard: {
    flexDirection: 'row',
    borderRadius: 16,
    marginBottom: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  examTypeIndicator: {
    width: 5,
  },
  examContent: {
    flex: 1,
    padding: 16,
  },
  examHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  examInfo: {
    flex: 1,
  },
  examNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  examTypeIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  examName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  examMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  examTypeTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  examTypeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  examDate: {
    fontSize: 12,
  },
  gradeTagLarge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 10,
  },
  gradeTextLarge: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  examStats: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  examStatItem: {
    flex: 1,
  },
  examStatLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  examStatValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  subjectPreview: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  subjectPreviewItem: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 50,
  },
  subjectPreviewName: {
    fontSize: 10,
    marginBottom: 2,
  },
  subjectPreviewGrade: {
    fontSize: 13,
    fontWeight: '700',
  },
  moreText: {
    fontSize: 12,
    fontWeight: '600',
  },
  viewDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  viewDetailsText: {
    fontSize: 14,
    fontWeight: '500',
  },
  viewDetailsArrow: {
    fontSize: 16,
    marginLeft: 4,
  },
  emptyCard: {
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    padding: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalHeaderContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  modalTitleRow: {
    flexDirection: 'row',
    flex: 1,
  },
  modalExamIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  modalTitleContent: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  modalMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalTypeTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  modalTypeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  modalDate: {
    fontSize: 13,
  },
  modalHeaderStats: {
    alignItems: 'flex-end',
    marginLeft: 10,
  },
  modalGradeTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 4,
  },
  modalGradeText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalPercentage: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalScore: {
    fontSize: 14,
  },
  modalBody: {
    padding: 20,
    paddingTop: 10,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 15,
  },
  subjectCard: {
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },
  subjectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  subjectName: {
    fontSize: 16,
    fontWeight: '600',
  },
  subjectGradeTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  subjectGradeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  subjectScoreRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  subjectScoreItem: {
    flex: 1,
  },
  subjectScoreLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  subjectScoreValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  subjectProgressBar: {
    height: 4,
    borderRadius: 2,
    marginBottom: 10,
  },
  subjectProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  remarksContainer: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  remarksLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  remarksText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  modalFooter: {
    padding: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  closeButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // Management styles
  mgmtCreateButton: {
    margin: 16,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center' as const,
  },
  mgmtCreateButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700' as const,
  },
  mgmtStatsRow: {
    flexDirection: 'row' as const,
    gap: 10,
    marginBottom: 20,
  },
  mgmtStatCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center' as const,
  },
  mgmtStatValue: {
    fontSize: 24,
    fontWeight: '700' as const,
  },
  mgmtStatLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  mgmtSectionTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    marginBottom: 12,
  },
  mgmtEmptyState: {
    padding: 40,
    borderRadius: 12,
    alignItems: 'center' as const,
    gap: 10,
  },
  mgmtEmptyText: {
    fontSize: 15,
  },
  mgmtExamCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },
  mgmtExamCardHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 6,
  },
  mgmtExamName: {
    fontSize: 16,
    fontWeight: '600' as const,
    flex: 1,
  },
  mgmtStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  mgmtStatusText: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  mgmtExamDetail: {
    fontSize: 13,
    marginTop: 2,
  },
  mgmtDeleteBtn: {
    marginTop: 10,
    alignSelf: 'flex-start' as const,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  mgmtModalHeaderRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  mgmtCancelText: {
    fontSize: 16,
    fontWeight: '600' as const,
  },
  mgmtFieldLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    marginBottom: 8,
    marginTop: 16,
  },
  mgmtInput: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 15,
  },
  mgmtChipRow: {
    flexDirection: 'row' as const,
    marginBottom: 4,
  },
  mgmtChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  mgmtChipText: {
    fontSize: 14,
    fontWeight: '500' as const,
  },
  mgmtSubjectsHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginTop: 16,
    marginBottom: 8,
  },
  mgmtAddSubjectBtn: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  mgmtSubjectRow: {
    marginBottom: 12,
  },
  mgmtSubjectNameWrap: {
    marginBottom: 6,
  },
  mgmtMiniChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    marginRight: 6,
  },
  mgmtMiniChipText: {
    fontSize: 12,
    fontWeight: '500' as const,
  },
  mgmtMarksInputRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  mgmtMarksInput: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 15,
    textAlign: 'center' as const,
  },
  mgmtRemoveBtn: {
    padding: 6,
  },
  mgmtTotalRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingTop: 16,
    marginTop: 16,
    borderTopWidth: 1,
  },
  mgmtTotalLabel: {
    fontSize: 16,
    fontWeight: '600' as const,
  },
  mgmtTotalValue: {
    fontSize: 20,
    fontWeight: '700' as const,
  },
});
