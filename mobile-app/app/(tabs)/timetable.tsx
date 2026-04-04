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
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

interface TimetableEntry {
  id: number;
  day: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacher: string;
  room: string;
}

interface ExamTimetableEntry {
  id: number;
  date: string;
  subject: string;
  startTime: string;
  endTime: string;
  venue: string;
  type: string;
  classId?: string;
}

interface ClassInfo {
  id: string;
  name: string;
  section: string;
  studentCount: number;
}

type TabType = 'daily' | 'exam' | 'holidays';

export default function Timetable() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const isTeacher = user?.role === 'teacher';

  const [activeTab, setActiveTab] = useState<TabType>('daily');
  const [dailyTimetable, setDailyTimetable] = useState<TimetableEntry[]>([]);
  const [examTimetable, setExamTimetable] = useState<ExamTimetableEntry[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string>('Monday');

  // Teacher state for exam management
  const [teacherClasses, setTeacherClasses] = useState<ClassInfo[]>([]);
  const [showExamModal, setShowExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamTimetableEntry | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [examForm, setExamForm] = useState({
    subject: '',
    date: '',
    startTime: '',
    endTime: '',
    venue: '',
    type: 'Unit Test',
    classId: '',
  });

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const examTypes = ['Unit Test', 'Class Test', 'Quarterly', 'Half Yearly', 'Pre-Final', 'Final', 'Mock Test'];
  const venues = ['Room 101', 'Room 102', 'Room 103', 'Room 201', 'Room 202', 'Hall A', 'Hall B', 'Auditorium'];

  const loadData = async () => {
    try {
      const [timetable, exams, holidayList] = await Promise.all([
        MockApiService.getTimetable(),
        MockApiService.getExamTimetable(),
        MockApiService.getHolidays(),
      ]);
      setDailyTimetable(timetable);
      setExamTimetable(exams);
      setHolidays(holidayList);

      if (isTeacher) {
        const classes = await MockApiService.getTeacherClasses(user?.id || 'teacher-1');
        setTeacherClasses(classes);
      }
    } catch (error) {
      console.error('Failed to load timetable:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
    // Set current day as selected
    const today = new Date().getDay();
    const dayName = days[today === 0 ? 0 : today - 1] || 'Monday';
    setSelectedDay(dayName);
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const resetExamForm = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];

    setExamForm({
      subject: '',
      date: dateStr,
      startTime: '09:00',
      endTime: '11:00',
      venue: 'Room 101',
      type: 'Unit Test',
      classId: teacherClasses[0]?.id || '',
    });
  };

  const openCreateExamModal = () => {
    resetExamForm();
    setEditingExam(null);
    setShowExamModal(true);
  };

  const openEditExamModal = (exam: ExamTimetableEntry) => {
    setExamForm({
      subject: exam.subject,
      date: exam.date,
      startTime: exam.startTime,
      endTime: exam.endTime,
      venue: exam.venue,
      type: exam.type,
      classId: exam.classId || teacherClasses[0]?.id || '',
    });
    setEditingExam(exam);
    setShowExamModal(true);
  };

  const validateExamForm = () => {
    if (!examForm.subject.trim()) {
      Alert.alert('Validation Error', 'Please enter a subject');
      return false;
    }
    if (!examForm.date) {
      Alert.alert('Validation Error', 'Please select a date');
      return false;
    }
    if (!examForm.startTime || !examForm.endTime) {
      Alert.alert('Validation Error', 'Please enter start and end times');
      return false;
    }
    if (examForm.startTime >= examForm.endTime) {
      Alert.alert('Validation Error', 'End time must be after start time');
      return false;
    }
    if (!examForm.venue) {
      Alert.alert('Validation Error', 'Please select a venue');
      return false;
    }
    if (!examForm.classId) {
      Alert.alert('Validation Error', 'Please select a class');
      return false;
    }

    // Check for time conflicts
    const conflictingExam = examTimetable.find(exam => {
      if (editingExam && exam.id === editingExam.id) return false;
      if (exam.date !== examForm.date) return false;
      if (exam.venue !== examForm.venue) return false;

      // Check time overlap
      const newStart = examForm.startTime;
      const newEnd = examForm.endTime;
      const existingStart = exam.startTime;
      const existingEnd = exam.endTime;

      return (newStart < existingEnd && newEnd > existingStart);
    });

    if (conflictingExam) {
      Alert.alert(
        'Schedule Conflict',
        `There is already an exam scheduled at ${examForm.venue} on ${formatDate(examForm.date)} at overlapping time.`
      );
      return false;
    }

    return true;
  };

  const saveExam = async () => {
    if (!validateExamForm()) return;

    setIsSaving(true);
    try {
      if (editingExam) {
        await MockApiService.updateExamSchedule(editingExam.id, {
          ...examForm,
          id: editingExam.id,
        });
        Alert.alert('Success', 'Exam schedule updated successfully!');
      } else {
        await MockApiService.createExamSchedule(examForm);
        Alert.alert('Success', 'Exam schedule created successfully!');
      }
      setShowExamModal(false);
      loadData();
    } catch (error) {
      console.error('Failed to save exam:', error);
      Alert.alert('Error', 'Failed to save exam schedule');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteExam = async (exam: ExamTimetableEntry) => {
    Alert.alert(
      'Delete Exam',
      `Are you sure you want to delete the ${exam.subject} exam scheduled for ${formatDate(exam.date)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await MockApiService.deleteExamSchedule(exam.id);
              Alert.alert('Success', 'Exam schedule deleted successfully!');
              loadData();
            } catch (error) {
              console.error('Failed to delete exam:', error);
              Alert.alert('Error', 'Failed to delete exam schedule');
            }
          }
        }
      ]
    );
  };

  const getSubjectColor = (subject: string) => {
    const colors: Record<string, string> = {
      'Mathematics': '#3b82f6',
      'English': '#8b5cf6',
      'Science': '#10b981',
      'Social Studies': '#f59e0b',
      'Hindi': '#ef4444',
      'Computer Science': '#06b6d4',
      'Physical Education': '#84cc16',
      'Art': '#ec4899',
      'Physics': '#6366f1',
      'Chemistry': '#14b8a6',
      'Biology': '#22c55e',
    };
    return colors[subject] || theme.primary;
  };

  const getSubjectIcon = (subject: string) => {
    const icons: Record<string, string> = {
      'Mathematics': '📐',
      'English': '📚',
      'Science': '🔬',
      'Social Studies': '🌍',
      'Hindi': '📖',
      'Computer Science': '💻',
      'Physical Education': '🏃',
      'Art': '🎨',
      'Physics': '⚛️',
      'Chemistry': '🧪',
      'Biology': '🧬',
    };
    return icons[subject] || '📚';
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

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  };

  const formatDateLong = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const getHolidayTypeColor = (type: string) => {
    switch (type) {
      case 'national': return '#ef4444';
      case 'religious': return '#8b5cf6';
      case 'school': return '#3b82f6';
      case 'vacation': return '#10b981';
      default: return theme.primary;
    }
  };

  const filteredTimetable = dailyTimetable.filter(entry => entry.day === selectedDay);

  // Sort exams by date
  const sortedExamTimetable = [...examTimetable].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading timetable...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: theme.text }]}>
            {getLabel('timetable')}
          </Text>
          {isTeacher && activeTab === 'exam' && (
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: theme.primary }]}
              onPress={openCreateExamModal}
            >
              <Text style={styles.addButtonText}>+ Add Exam</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Tab Selector */}
      <View style={[styles.tabContainer, { backgroundColor: theme.card }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'daily' && { backgroundColor: theme.primary }
          ]}
          onPress={() => setActiveTab('daily')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'daily' ? 'white' : theme.textSecondary }
          ]}>
            Daily
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'exam' && { backgroundColor: theme.primary }
          ]}
          onPress={() => setActiveTab('exam')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'exam' ? 'white' : theme.textSecondary }
          ]}>
            Exams
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'holidays' && { backgroundColor: theme.primary }
          ]}
          onPress={() => setActiveTab('holidays')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'holidays' ? 'white' : theme.textSecondary }
          ]}>
            Holidays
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
        {/* Daily Timetable */}
        {activeTab === 'daily' && (
          <>
            {/* Day Selector */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daySelector}>
              {days.map((day) => (
                <TouchableOpacity
                  key={day}
                  style={[
                    styles.dayPill,
                    {
                      backgroundColor: selectedDay === day ? theme.primary : theme.card,
                      borderColor: theme.primary,
                    }
                  ]}
                  onPress={() => setSelectedDay(day)}
                >
                  <Text style={[
                    styles.dayPillText,
                    { color: selectedDay === day ? 'white' : theme.text }
                  ]}>
                    {day.substring(0, 3)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {selectedDay}'s Schedule
            </Text>

            {filteredTimetable.length > 0 ? (
              filteredTimetable.map((entry, index) => (
                <View
                  key={entry.id}
                  style={[styles.periodCard, { backgroundColor: theme.card }]}
                >
                  <View style={[styles.periodIndicator, { backgroundColor: getSubjectColor(entry.subject) }]} />
                  <View style={styles.periodContent}>
                    <View style={styles.periodHeader}>
                      <View style={styles.periodTime}>
                        <Text style={[styles.timeText, { color: theme.primary }]}>
                          {formatTime(entry.startTime)}
                        </Text>
                        <Text style={[styles.timeSeparator, { color: theme.textSecondary }]}>to</Text>
                        <Text style={[styles.timeText, { color: theme.primary }]}>
                          {formatTime(entry.endTime)}
                        </Text>
                      </View>
                      <View style={[styles.periodBadge, { backgroundColor: theme.background }]}>
                        <Text style={[styles.periodBadgeText, { color: theme.textSecondary }]}>
                          Period {index + 1}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.subjectRow}>
                      <Text style={styles.subjectIcon}>{getSubjectIcon(entry.subject)}</Text>
                      <View style={styles.subjectInfo}>
                        <Text style={[styles.subjectName, { color: theme.text }]}>
                          {entry.subject}
                        </Text>
                        <Text style={[styles.teacherName, { color: theme.textSecondary }]}>
                          {entry.teacher}
                        </Text>
                      </View>
                      <View style={[styles.roomTag, { backgroundColor: getSubjectColor(entry.subject) + '20' }]}>
                        <Text style={[styles.roomText, { color: getSubjectColor(entry.subject) }]}>
                          Room {entry.room}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))
            ) : (
              <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
                <Text style={styles.emptyIcon}>📅</Text>
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  No classes scheduled
                </Text>
              </View>
            )}
          </>
        )}

        {/* Exam Timetable */}
        {activeTab === 'exam' && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {isTeacher ? 'Manage Exam Schedule' : 'Upcoming Examinations'}
            </Text>

            {sortedExamTimetable.length > 0 ? (
              sortedExamTimetable.map((exam) => (
                <View
                  key={exam.id}
                  style={[styles.examCard, { backgroundColor: theme.card }]}
                >
                  <View style={styles.examDateSection}>
                    <Text style={[styles.examDay, { color: theme.primary }]}>
                      {new Date(exam.date).getDate()}
                    </Text>
                    <Text style={[styles.examMonth, { color: theme.textSecondary }]}>
                      {new Date(exam.date).toLocaleDateString('en-IN', { month: 'short' })}
                    </Text>
                    <View style={[styles.examTypeTag, { backgroundColor: getExamTypeColor(exam.type) }]}>
                      <Text style={styles.examTypeText}>{exam.type}</Text>
                    </View>
                  </View>
                  <View style={styles.examDetails}>
                    <Text style={[styles.examSubject, { color: theme.text }]}>
                      {exam.subject}
                    </Text>
                    <View style={styles.examInfo}>
                      <Text style={styles.examInfoIcon}>🕐</Text>
                      <Text style={[styles.examInfoText, { color: theme.textSecondary }]}>
                        {formatTime(exam.startTime)} - {formatTime(exam.endTime)}
                      </Text>
                    </View>
                    <View style={styles.examInfo}>
                      <Text style={styles.examInfoIcon}>📍</Text>
                      <Text style={[styles.examInfoText, { color: theme.textSecondary }]}>
                        {exam.venue}
                      </Text>
                    </View>
                    {isTeacher && (
                      <View style={styles.examActions}>
                        <TouchableOpacity
                          style={[styles.examActionButton, { backgroundColor: theme.primary + '20' }]}
                          onPress={() => openEditExamModal(exam)}
                        >
                          <Text style={[styles.examActionText, { color: theme.primary }]}>Edit</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.examActionButton, { backgroundColor: '#ef444420' }]}
                          onPress={() => deleteExam(exam)}
                        >
                          <Text style={[styles.examActionText, { color: '#ef4444' }]}>Delete</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
              ))
            ) : (
              <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
                <Text style={styles.emptyIcon}>📝</Text>
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  No upcoming exams
                </Text>
                {isTeacher && (
                  <TouchableOpacity
                    style={[styles.emptyActionButton, { backgroundColor: theme.primary }]}
                    onPress={openCreateExamModal}
                  >
                    <Text style={styles.emptyActionText}>Schedule an Exam</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </>
        )}

        {/* Holidays */}
        {activeTab === 'holidays' && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Holiday Calendar 2024-25
            </Text>

            {holidays.length > 0 ? (
              holidays.map((holiday) => (
                <View
                  key={holiday.id}
                  style={[styles.holidayCard, { backgroundColor: theme.card }]}
                >
                  <View style={[styles.holidayIndicator, { backgroundColor: getHolidayTypeColor(holiday.type) }]} />
                  <View style={styles.holidayDateSection}>
                    <Text style={[styles.holidayDay, { color: theme.text }]}>
                      {new Date(holiday.date).getDate()}
                    </Text>
                    <Text style={[styles.holidayMonth, { color: theme.textSecondary }]}>
                      {new Date(holiday.date).toLocaleDateString('en-IN', { month: 'short' })}
                    </Text>
                  </View>
                  <View style={styles.holidayDetails}>
                    <Text style={[styles.holidayName, { color: theme.text }]}>
                      {holiday.name}
                    </Text>
                    <View style={styles.holidayMeta}>
                      <View style={[styles.holidayTypeTag, { backgroundColor: getHolidayTypeColor(holiday.type) + '20' }]}>
                        <Text style={[styles.holidayTypeText, { color: getHolidayTypeColor(holiday.type) }]}>
                          {holiday.type.charAt(0).toUpperCase() + holiday.type.slice(1)}
                        </Text>
                      </View>
                      <Text style={[styles.holidayDayName, { color: theme.textSecondary }]}>
                        {new Date(holiday.date).toLocaleDateString('en-IN', { weekday: 'long' })}
                      </Text>
                    </View>
                    {holiday.description && (
                      <Text style={[styles.holidayDescription, { color: theme.textSecondary }]}>
                        {holiday.description}
                      </Text>
                    )}
                  </View>
                </View>
              ))
            ) : (
              <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
                <Text style={styles.emptyIcon}>🎉</Text>
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  No holidays listed
                </Text>
              </View>
            )}
          </>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Exam Schedule Modal */}
      <Modal
        visible={showExamModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowExamModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editingExam ? 'Edit Exam Schedule' : 'Create Exam Schedule'}
              </Text>
              <TouchableOpacity onPress={() => setShowExamModal(false)}>
                <Text style={[styles.modalClose, { color: theme.primary }]}>Cancel</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Subject */}
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: theme.text }]}>Subject *</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  value={examForm.subject}
                  onChangeText={(value) => setExamForm(prev => ({ ...prev, subject: value }))}
                  placeholder="e.g., Mathematics"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>

              {/* Class */}
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: theme.text }]}>Class *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.optionRow}>
                    {teacherClasses.map((cls) => (
                      <TouchableOpacity
                        key={cls.id}
                        style={[
                          styles.optionButton,
                          {
                            backgroundColor: examForm.classId === cls.id ? theme.primary : theme.background,
                            borderColor: theme.primary,
                          }
                        ]}
                        onPress={() => setExamForm(prev => ({ ...prev, classId: cls.id }))}
                      >
                        <Text style={[
                          styles.optionButtonText,
                          { color: examForm.classId === cls.id ? 'white' : theme.text }
                        ]}>
                          {cls.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>

              {/* Exam Type */}
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: theme.text }]}>Exam Type *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.optionRow}>
                    {examTypes.map((type) => (
                      <TouchableOpacity
                        key={type}
                        style={[
                          styles.optionButton,
                          {
                            backgroundColor: examForm.type === type ? getExamTypeColor(type) : theme.background,
                            borderColor: getExamTypeColor(type),
                          }
                        ]}
                        onPress={() => setExamForm(prev => ({ ...prev, type }))}
                      >
                        <Text style={[
                          styles.optionButtonText,
                          { color: examForm.type === type ? 'white' : theme.text }
                        ]}>
                          {type}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>

              {/* Date */}
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: theme.text }]}>Date *</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  value={examForm.date}
                  onChangeText={(value) => setExamForm(prev => ({ ...prev, date: value }))}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={theme.textSecondary}
                />
                {examForm.date && (
                  <Text style={[styles.datePreview, { color: theme.textSecondary }]}>
                    {formatDateLong(examForm.date)}
                  </Text>
                )}
              </View>

              {/* Time */}
              <View style={styles.formRow}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 10 }]}>
                  <Text style={[styles.formLabel, { color: theme.text }]}>Start Time *</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                    value={examForm.startTime}
                    onChangeText={(value) => setExamForm(prev => ({ ...prev, startTime: value }))}
                    placeholder="HH:MM"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={[styles.formLabel, { color: theme.text }]}>End Time *</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                    value={examForm.endTime}
                    onChangeText={(value) => setExamForm(prev => ({ ...prev, endTime: value }))}
                    placeholder="HH:MM"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
              </View>

              {/* Venue */}
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: theme.text }]}>Venue *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.optionRow}>
                    {venues.map((venue) => (
                      <TouchableOpacity
                        key={venue}
                        style={[
                          styles.optionButton,
                          {
                            backgroundColor: examForm.venue === venue ? theme.primary : theme.background,
                            borderColor: theme.primary,
                          }
                        ]}
                        onPress={() => setExamForm(prev => ({ ...prev, venue }))}
                      >
                        <Text style={[
                          styles.optionButtonText,
                          { color: examForm.venue === venue ? 'white' : theme.text }
                        ]}>
                          {venue}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.saveExamButton, { backgroundColor: theme.primary }]}
                onPress={saveExam}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.saveExamButtonText}>
                    {editingExam ? 'Update Schedule' : 'Create Schedule'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  addButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    padding: 8,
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
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 15,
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
  daySelector: {
    marginBottom: 15,
  },
  dayPill: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
  },
  dayPillText: {
    fontSize: 14,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
  },
  periodCard: {
    flexDirection: 'row',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  periodIndicator: {
    width: 4,
  },
  periodContent: {
    flex: 1,
    padding: 15,
  },
  periodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  periodTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  timeSeparator: {
    fontSize: 12,
  },
  periodBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  periodBadgeText: {
    fontSize: 11,
    fontWeight: '500',
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subjectIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  subjectInfo: {
    flex: 1,
  },
  subjectName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  teacherName: {
    fontSize: 13,
  },
  roomTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roomText: {
    fontSize: 12,
    fontWeight: '600',
  },
  examCard: {
    flexDirection: 'row',
    borderRadius: 12,
    marginBottom: 12,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  examDateSection: {
    alignItems: 'center',
    marginRight: 15,
    minWidth: 60,
  },
  examDay: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  examMonth: {
    fontSize: 14,
    marginBottom: 8,
  },
  examTypeTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  examTypeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  examDetails: {
    flex: 1,
  },
  examSubject: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  examInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  examInfoIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  examInfoText: {
    fontSize: 14,
  },
  examActions: {
    flexDirection: 'row',
    marginTop: 10,
    gap: 10,
  },
  examActionButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
  },
  examActionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  holidayCard: {
    flexDirection: 'row',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  holidayIndicator: {
    width: 4,
  },
  holidayDateSection: {
    padding: 15,
    alignItems: 'center',
    minWidth: 60,
  },
  holidayDay: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  holidayMonth: {
    fontSize: 13,
  },
  holidayDetails: {
    flex: 1,
    padding: 15,
    paddingLeft: 0,
  },
  holidayName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  holidayMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  holidayTypeTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  holidayTypeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  holidayDayName: {
    fontSize: 12,
  },
  holidayDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  emptyCard: {
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    marginBottom: 15,
  },
  emptyActionButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  emptyActionText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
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
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalClose: {
    fontSize: 16,
    fontWeight: '500',
  },
  modalBody: {
    padding: 20,
    maxHeight: 400,
  },
  formGroup: {
    marginBottom: 20,
  },
  formRow: {
    flexDirection: 'row',
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  formInput: {
    height: 48,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: 16,
  },
  datePreview: {
    fontSize: 12,
    marginTop: 6,
    fontStyle: 'italic',
  },
  optionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  optionButtonText: {
    fontSize: 13,
    fontWeight: '500',
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  saveExamButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveExamButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
