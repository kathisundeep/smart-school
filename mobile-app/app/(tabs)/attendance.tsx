import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  BackHandler,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { useFocusEffect } from '@react-navigation/native';
import { MockApiService } from '@/services/mockApiService';

const { width } = Dimensions.get('window');

// ============ INTERFACES ============

interface AttendanceRecord {
  id: number;
  date: string;
  status: string;
  timeIn: string | null;
  remarks: string | null;
}

interface AttendanceSummary {
  totalDays: number;
  present: number;
  absent: number;
  late: number;
  percentage: number;
}

interface MonthData {
  name: string;
  year: number;
  workingDays: number;
  present: number;
  absent: number;
  late: number;
}

// Teacher-specific interfaces
interface ClassInfo {
  id: string;
  name: string;
  grade: string;
  section: string;
  studentCount: number;
}

interface Student {
  id: string;
  name: string;
  rollNumber: string;
  avatar: string;
  parentId: string;
}

// Type for the three attendance marking methods
type AttendanceMethod = 'grid' | 'enter' | 'search';

interface StudentAttendance {
  studentId: string;
  studentName: string;
  status: 'present' | 'absent' | 'late';
  remarks?: string;
}

export default function Attendance() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  // Common state
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Student/Parent view state
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary>({ totalDays: 0, present: 0, absent: 0, late: 0, percentage: 0 });
  const [monthlyData, setMonthlyData] = useState<MonthData[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<MonthData | null>(null);
  const [viewMode, setViewMode] = useState<'overview' | 'calendar'>('overview');
  const [monthlyAttendance, setMonthlyAttendance] = useState<Record<number, 'present' | 'absent' | 'late' | 'holiday'>>({});

  // Teacher view state
  const [teacherClasses, setTeacherClasses] = useState<ClassInfo[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [studentAttendance, setStudentAttendance] = useState<Record<string, StudentAttendance>>({});
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [attendanceHistory, setAttendanceHistory] = useState<any[]>([]);
  const [lastUpdated, setLastUpdated] = useState<{ by: string; byName: string; at: string } | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editReason, setEditReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // New state for multi-method attendance marking
  const [selectedMethod, setSelectedMethod] = useState<AttendanceMethod>('grid');
  const [absentRollNumbers, setAbsentRollNumbers] = useState<Set<number>>(new Set());
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [numberInput, setNumberInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const isTeacher = user?.role === 'teacher';

  // Derived data for new attendance marking
  const absentStudents = useMemo(() =>
    students.filter(s => absentRollNumbers.has(parseInt(s.rollNumber))),
    [students, absentRollNumbers]
  );
  const presentCount = students.length - absentRollNumbers.size;

  // ============ LOAD DATA ============

  const loadAttendance = async () => {
    try {
      const studentId = user?.children?.[0] || user?.id || 'student-1';
      const data = await MockApiService.getAttendanceRecords(studentId);

      setAttendanceRecords(data.records);
      setSummary(data.summary);

      // Generate monthly breakdown from records
      const monthsMap = new Map<string, MonthData>();
      const months = ['January', 'February', 'March', 'April', 'May', 'June',
                      'July', 'August', 'September', 'October', 'November', 'December'];

      data.records.forEach((record: AttendanceRecord) => {
        const date = new Date(record.date);
        const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
        const monthName = months[date.getMonth()];

        if (!monthsMap.has(monthKey)) {
          monthsMap.set(monthKey, {
            name: monthName,
            year: date.getFullYear(),
            workingDays: 0,
            present: 0,
            absent: 0,
            late: 0,
          });
        }

        const monthData = monthsMap.get(monthKey)!;
        monthData.workingDays++;
        if (record.status === 'present') monthData.present++;
        else if (record.status === 'absent') monthData.absent++;
        else if (record.status === 'late') monthData.late++;
      });

      // Convert to array and sort by date
      const monthlyArray = Array.from(monthsMap.values()).sort((a, b) => {
        const yearDiff = a.year - b.year;
        if (yearDiff !== 0) return yearDiff;
        return months.indexOf(a.name) - months.indexOf(b.name);
      });

      setMonthlyData(monthlyArray);
      if (monthlyArray.length > 0) {
        setSelectedMonth(monthlyArray[monthlyArray.length - 1]);
      }
    } catch (error) {
      console.error('Failed to load attendance:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const loadTeacherData = async () => {
    if (!user) return;

    try {
      // Load teacher's classes
      const classes = await MockApiService.getTeacherClasses(user.id);
      setTeacherClasses(classes);

      if (classes.length > 0 && !selectedClass) {
        setSelectedClass(classes[0]);
      }
    } catch (error) {
      console.error('Failed to load teacher data:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const loadClassStudents = async (classId: string) => {
    try {
      const studentList = await MockApiService.getClassStudents(classId);
      setStudents(studentList);

      // Load existing attendance for this date
      const existingAttendance = await MockApiService.getClassAttendance(classId, selectedDate);

      if (existingAttendance.records.length > 0) {
        const attendanceMap: Record<string, StudentAttendance> = {};
        existingAttendance.records.forEach(record => {
          attendanceMap[record.studentId] = record;
        });
        setStudentAttendance(attendanceMap);
        setLastUpdated(existingAttendance.lastUpdated);
        setIsEditing(true);
      } else {
        // Initialize all as present by default
        const attendanceMap: Record<string, StudentAttendance> = {};
        studentList.forEach(student => {
          attendanceMap[student.id] = {
            studentId: student.id,
            studentName: student.name,
            status: 'present',
          };
        });
        setStudentAttendance(attendanceMap);
        setLastUpdated(null);
        setIsEditing(false);
      }
    } catch (error) {
      console.error('Failed to load students:', error);
    }
  };

  useEffect(() => {
    if (isTeacher) {
      loadTeacherData();
    } else {
      loadAttendance();
    }
  }, [user]);

  useEffect(() => {
    if (selectedClass && isTeacher) {
      loadClassStudents(selectedClass.id);
    }
  }, [selectedClass, selectedDate]);

  const onRefresh = () => {
    setRefreshing(true);
    if (isTeacher) {
      loadTeacherData();
    } else {
      loadAttendance();
    }
  };

  // ============ STUDENT/PARENT VIEW HELPERS ============

  useEffect(() => {
    if (selectedMonth && attendanceRecords.length > 0) {
      const months = ['January', 'February', 'March', 'April', 'May', 'June',
                      'July', 'August', 'September', 'October', 'November', 'December'];
      const monthIndex = months.indexOf(selectedMonth.name);

      const attendance: Record<number, 'present' | 'absent' | 'late' | 'holiday'> = {};
      const daysInMonth = new Date(selectedMonth.year, monthIndex + 1, 0).getDate();

      // Mark weekends as holidays
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(selectedMonth.year, monthIndex, day);
        const dayOfWeek = date.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) {
          attendance[day] = 'holiday';
        }
      }

      // Fill in attendance records
      attendanceRecords.forEach(record => {
        const date = new Date(record.date);
        if (date.getMonth() === monthIndex && date.getFullYear() === selectedMonth.year) {
          const day = date.getDate();
          if (record.status === 'present') attendance[day] = 'present';
          else if (record.status === 'absent') attendance[day] = 'absent';
          else if (record.status === 'late') attendance[day] = 'late';
        }
      });

      setMonthlyAttendance(attendance);
    }
  }, [selectedMonth, attendanceRecords]);

  // Handle hardware back button for Android
  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        if (viewMode === 'calendar') {
          handleBackToOverview();
          return true;
        }
        return false;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);

      return () => subscription?.remove();
    }, [viewMode])
  );

  const getAttendancePercentage = (present: number, total: number) => {
    return total > 0 ? Math.round((present / total) * 100) : 0;
  };

  const getStatusColor = (status: 'present' | 'absent' | 'holiday' | 'late') => {
    switch (status) {
      case 'present': return theme.success;
      case 'absent': return theme.error;
      case 'holiday': return theme.textSecondary;
      case 'late': return theme.warning;
      default: return theme.text;
    }
  };

  const handleMonthSelect = (month: MonthData) => {
    setSelectedMonth(month);
    setViewMode('calendar');
  };

  const handleBackToOverview = () => {
    setViewMode('overview');
  };

  // ============ TEACHER VIEW HELPERS ============

  // Toggle absent status for a roll number
  const toggleAbsent = useCallback((rollNumber: number) => {
    setAbsentRollNumbers(prev => {
      const next = new Set(prev);
      if (next.has(rollNumber)) {
        next.delete(rollNumber);
      } else {
        next.add(rollNumber);
      }
      return next;
    });
  }, []);

  // Add a roll number to absent list
  const addAbsent = useCallback((rollNumber: number) => {
    setAbsentRollNumbers(prev => {
      const next = new Set(prev);
      next.add(rollNumber);
      return next;
    });
  }, []);

  // Remove a roll number from absent list
  const removeAbsent = useCallback((rollNumber: number) => {
    setAbsentRollNumbers(prev => {
      const next = new Set(prev);
      next.delete(rollNumber);
      return next;
    });
  }, []);

  // Clear all absent selections
  const clearAllAbsent = useCallback(() => {
    setAbsentRollNumbers(new Set());
    setNumberInput('');
    setSearchQuery('');
  }, []);

  // Handle number input parsing
  const handleNumberInputChange = useCallback((text: string) => {
    setNumberInput(text);
    // Parse numbers as they're entered
    const numbers = text.split(/[,\s]+/).map(n => parseInt(n.trim())).filter(n => !isNaN(n));
    const validNumbers = numbers.filter(n => n >= 1 && n <= students.length);
    validNumbers.forEach(n => addAbsent(n));
  }, [students.length, addAbsent]);

  // Search result
  const searchResult = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const num = parseInt(searchQuery);
    if (!isNaN(num)) {
      return students.find(s => parseInt(s.rollNumber) === num);
    }
    return students.find(s =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, students]);

  const handleStatusChange = (studentId: string, status: 'present' | 'absent' | 'late') => {
    setStudentAttendance(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status,
      },
    }));
  };

  const handleMarkAllPresent = () => {
    const newAttendance: Record<string, StudentAttendance> = {};
    students.forEach(student => {
      newAttendance[student.id] = {
        studentId: student.id,
        studentName: student.name,
        status: 'present',
      };
    });
    setStudentAttendance(newAttendance);
  };

  const handleMarkAllAbsent = () => {
    const newAttendance: Record<string, StudentAttendance> = {};
    students.forEach(student => {
      newAttendance[student.id] = {
        studentId: student.id,
        studentName: student.name,
        status: 'absent',
      };
    });
    setStudentAttendance(newAttendance);
  };

  const getAttendanceSummary = () => {
    const records = Object.values(studentAttendance);
    return {
      total: records.length,
      present: records.filter(r => r.status === 'present').length,
      absent: records.filter(r => r.status === 'absent').length,
      late: records.filter(r => r.status === 'late').length,
    };
  };

  const handleSaveAttendance = async () => {
    if (!selectedClass || !user) return;

    setIsSaving(true);
    try {
      const records = Object.values(studentAttendance);

      if (isEditing) {
        await MockApiService.updateAttendance(
          selectedClass.id,
          selectedDate,
          records,
          user.id,
          user.name,
          editReason || 'Attendance correction'
        );
      } else {
        await MockApiService.markAttendance(
          selectedClass.id,
          selectedDate,
          records,
          user.id,
          user.name
        );
      }

      setShowVerificationModal(false);
      setLastUpdated({
        by: user.id,
        byName: user.name,
        at: new Date().toISOString(),
      });
      setIsEditing(true);

      Alert.alert('Success', 'Attendance saved successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save attendance. Please try again.');
    } finally {
      setIsSaving(false);
      setEditReason('');
    }
  };

  // New save handler for multi-method approach
  const handleSaveNewAttendance = async () => {
    if (!selectedClass || !user) return;

    setIsSaving(true);
    try {
      // Build attendance records from absent set
      const records: StudentAttendance[] = students.map(student => ({
        studentId: student.id,
        studentName: student.name,
        status: absentRollNumbers.has(parseInt(student.rollNumber)) ? 'absent' : 'present',
      }));

      if (isEditing) {
        await MockApiService.updateAttendance(
          selectedClass.id,
          selectedDate,
          records,
          user.id,
          user.name,
          editReason || 'Attendance correction'
        );
      } else {
        await MockApiService.markAttendance(
          selectedClass.id,
          selectedDate,
          records,
          user.id,
          user.name
        );
      }

      setShowConfirmModal(false);
      setLastUpdated({
        by: user.id,
        byName: user.name,
        at: new Date().toISOString(),
      });
      setIsEditing(true);

      // Clear the input states
      setAbsentRollNumbers(new Set());
      setNumberInput('');
      setSearchQuery('');

      Alert.alert('Success', `Attendance saved for ${selectedClass.name}!`);
    } catch (error) {
      Alert.alert('Error', 'Failed to save attendance. Please try again.');
    } finally {
      setIsSaving(false);
      setEditReason('');
    }
  };

  const loadAttendanceHistory = async () => {
    if (!selectedClass) return;

    try {
      const history = await MockApiService.getAttendanceHistory(selectedClass.id, selectedDate);
      setAttendanceHistory(history);
      setShowHistoryModal(true);
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  };

  const getDateOptions = () => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      dates.push({
        value: date.toISOString().split('T')[0],
        label: i === 0 ? 'Today' : i === 1 ? 'Yesterday' : date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
      });
    }
    return dates;
  };

  // ============ RENDER FUNCTIONS ============

  const renderCircularProgress = () => {
    const percentage = summary.percentage;

    const getPercentageColor = (percent: number) => {
      if (percent >= 90) return theme.success;
      if (percent >= 75) return theme.warning;
      return theme.error;
    };

    return (
      <View style={styles.circularProgressContainer}>
        <View style={styles.progressWrapper}>
          <View style={[styles.backgroundCircle, { borderColor: '#E5E7EB' }]} />
          <View style={[styles.centerContent, { backgroundColor: theme.background }]}>
            <Text style={[styles.percentageText, { color: getPercentageColor(percentage) }]}>{percentage}%</Text>
            <Text style={[styles.attendanceText, { color: theme.textSecondary }]}>Overall</Text>
          </View>
        </View>

        <View style={styles.progressLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.success }]} />
            <Text style={[styles.legendLabel, { color: theme.text }]}>Present: {summary.present}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.error }]} />
            <Text style={[styles.legendLabel, { color: theme.text }]}>Absent: {summary.absent}</Text>
          </View>
          {summary.late > 0 && (
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: theme.warning }]} />
              <Text style={[styles.legendLabel, { color: theme.text }]}>Late: {summary.late}</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderMonthCard = (month: MonthData) => {
    const percentage = getAttendancePercentage(month.present, month.workingDays);
    const isSelected = selectedMonth?.name === month.name && selectedMonth?.year === month.year;

    return (
      <TouchableOpacity
        key={`${month.name}-${month.year}`}
        style={[
          styles.monthCard,
          {
            backgroundColor: theme.card,
            borderColor: isSelected && viewMode === 'calendar' ? theme.primary : theme.border,
            borderWidth: 1,
          }
        ]}
        onPress={() => handleMonthSelect(month)}
      >
        <View style={styles.monthHeader}>
          <View style={styles.monthTitleContainer}>
            <Text style={[styles.monthName, { color: theme.text }]} numberOfLines={1}>
              {month.name}
            </Text>
            <Text style={[styles.monthYear, { color: theme.textSecondary }]}>
              {month.year}
            </Text>
          </View>
          <View style={styles.percentageContainer}>
            <Text style={[
              styles.monthPercentage,
              {
                color: percentage >= 90 ? theme.success :
                       percentage >= 75 ? theme.warning :
                       theme.error
              }
            ]}>
              {percentage}%
            </Text>
          </View>
        </View>

        <View style={[styles.separator, { backgroundColor: theme.border }]} />

        <View style={styles.monthStatsContainer}>
          <View style={styles.statsRow}>
            <View style={styles.statColumn}>
              <Text style={[styles.statValue, { color: theme.primary }]}>{month.workingDays}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Working</Text>
            </View>
            <View style={styles.statColumn}>
              <Text style={[styles.statValue, { color: theme.success }]}>{month.present}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Present</Text>
            </View>
            <View style={styles.statColumn}>
              <Text style={[styles.statValue, { color: theme.error }]}>{month.absent}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Absent</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderCalendarDay = (day: number, daysInMonth: number) => {
    if (day > daysInMonth) return <View key={day} style={styles.emptyDay} />;

    const status = monthlyAttendance[day];

    return (
      <View
        key={day}
        style={[
          styles.calendarDay,
          { backgroundColor: status ? getStatusColor(status) + '20' : theme.card }
        ]}
      >
        <Text style={[styles.dayNumber, { color: theme.text }]}>{day}</Text>
        {status && (
          <View style={[styles.statusDot, { backgroundColor: getStatusColor(status) }]} />
        )}
      </View>
    );
  };

  const renderCalendarView = () => {
    if (!selectedMonth) return null;

    const months = ['January', 'February', 'March', 'April', 'May', 'June',
                    'July', 'August', 'September', 'October', 'November', 'December'];
    const monthIndex = months.indexOf(selectedMonth.name);

    const daysInMonth = new Date(selectedMonth.year, monthIndex + 1, 0).getDate();
    const firstDay = new Date(selectedMonth.year, monthIndex, 1).getDay();

    const calendarDays = [];

    for (let i = 0; i < firstDay; i++) {
      calendarDays.push(<View key={`empty-${i}`} style={styles.emptyDay} />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      calendarDays.push(renderCalendarDay(day, daysInMonth));
    }

    const absences = attendanceRecords.filter(record => {
      const date = new Date(record.date);
      return date.getMonth() === monthIndex &&
             date.getFullYear() === selectedMonth.year &&
             (record.status === 'absent' || record.status === 'late');
    }).map(record => {
      const date = new Date(record.date);
      return {
        day: date.getDate(),
        status: record.status,
        remarks: record.remarks,
        date: record.date,
      };
    });

    return (
      <View style={styles.calendarContainer}>
        <View style={styles.calendarHeader}>
          <TouchableOpacity onPress={handleBackToOverview} style={styles.backButton} activeOpacity={0.7}>
            <Text style={[styles.backIcon, { color: theme.primary }]}>←</Text>
          </TouchableOpacity>
          <Text style={[styles.calendarTitle, { color: theme.text }]}>
            {selectedMonth.name} {selectedMonth.year}
          </Text>
          <View style={styles.backButton} />
        </View>

        <View style={[styles.monthStatsSummary, { backgroundColor: theme.card }]}>
          <View style={styles.statGroup}>
            <Text style={[styles.statNumber, { color: theme.primary }]}>{selectedMonth.workingDays}</Text>
            <Text style={[styles.statText, { color: theme.textSecondary }]}>Working Days</Text>
          </View>
          <View style={styles.statGroup}>
            <Text style={[styles.statNumber, { color: theme.success }]}>{selectedMonth.present}</Text>
            <Text style={[styles.statText, { color: theme.textSecondary }]}>Present</Text>
          </View>
          <View style={styles.statGroup}>
            <Text style={[styles.statNumber, { color: theme.error }]}>{selectedMonth.absent}</Text>
            <Text style={[styles.statText, { color: theme.textSecondary }]}>Absent</Text>
          </View>
          <View style={styles.statGroup}>
            <Text style={[styles.statNumber, { color: getAttendancePercentage(selectedMonth.present, selectedMonth.workingDays) >= 75 ? theme.success : theme.warning }]}>
              {getAttendancePercentage(selectedMonth.present, selectedMonth.workingDays)}%
            </Text>
            <Text style={[styles.statText, { color: theme.textSecondary }]}>Attendance</Text>
          </View>
        </View>

        <View style={styles.weekHeader}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <Text key={day} style={[styles.weekDay, { color: theme.textSecondary }]}>{day}</Text>
          ))}
        </View>

        <View style={styles.calendarGrid}>{calendarDays}</View>

        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.success }]} />
            <Text style={[styles.legendText, { color: theme.text }]}>Present</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.error }]} />
            <Text style={[styles.legendText, { color: theme.text }]}>Absent</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.textSecondary }]} />
            <Text style={[styles.legendText, { color: theme.text }]}>Holiday</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.warning }]} />
            <Text style={[styles.legendText, { color: theme.text }]}>Late</Text>
          </View>
        </View>

        {absences.length > 0 && (
          <View style={styles.detailsSection}>
            <Text style={[styles.detailsTitle, { color: theme.text }]}>Absences & Late Arrivals</Text>
            {absences.map((absence, index) => (
              <View key={index} style={[styles.detailsCard, { backgroundColor: theme.card }]}>
                <View style={styles.detailsRow}>
                  <View style={[styles.detailsIndicator, { backgroundColor: absence.status === 'absent' ? theme.error : theme.warning }]} />
                  <View style={styles.detailsContent}>
                    <Text style={[styles.detailsText, { color: theme.text }]}>
                      {new Date(absence.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} - {absence.status.toUpperCase()}
                    </Text>
                    {absence.remarks && (
                      <Text style={[styles.detailsSubText, { color: theme.textSecondary }]}>{absence.remarks}</Text>
                    )}
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  // ============ TEACHER VIEW RENDER ============

  // Grid View Component - Method 1
  const renderGridView = () => (
    <View>
      <View style={[styles.methodInstructions, { backgroundColor: theme.card }]}>
        <Text style={[styles.instructionText, { color: theme.textSecondary }]}>
          Tap roll numbers to mark ABSENT
        </Text>
        <View style={styles.instructionLegend}>
          <View style={styles.legendRow}>
            <View style={[styles.legendBox, { backgroundColor: '#E5E7EB' }]} />
            <Text style={[styles.legendBoxText, { color: theme.textSecondary }]}>Present</Text>
          </View>
          <View style={styles.legendRow}>
            <View style={[styles.legendBox, { backgroundColor: '#EF4444' }]} />
            <Text style={[styles.legendBoxText, { color: theme.textSecondary }]}>Absent</Text>
          </View>
        </View>
      </View>
      <View style={styles.rollGrid}>
        {students.map(student => {
          const rollNum = parseInt(student.rollNumber);
          const isAbsent = absentRollNumbers.has(rollNum);
          return (
            <TouchableOpacity
              key={student.id}
              style={[
                styles.rollBox,
                isAbsent && styles.rollBoxAbsent
              ]}
              onPress={() => toggleAbsent(rollNum)}
              activeOpacity={0.7}
            >
              <Text style={isAbsent ? styles.rollTextAbsent : styles.rollText}>
                {String(rollNum).padStart(2, '0')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  // Enter Numbers View Component - Method 2
  const renderEnterNumbersView = () => (
    <View>
      <View style={[styles.methodInstructions, { backgroundColor: theme.card }]}>
        <Text style={[styles.instructionText, { color: theme.textSecondary }]}>
          Enter roll numbers (comma or space separated)
        </Text>
      </View>
      <TextInput
        style={[styles.numberInput, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
        placeholder="e.g., 3, 15, 28 or 3 15 28"
        placeholderTextColor={theme.textSecondary}
        value={numberInput}
        onChangeText={handleNumberInputChange}
        keyboardType="numeric"
        autoCapitalize="none"
      />
      {absentStudents.length > 0 && (
        <View style={styles.absentListSection}>
          <View style={styles.absentListHeader}>
            <Text style={[styles.absentListTitleNew, { color: theme.text }]}>
              Marked Absent ({absentStudents.length}):
            </Text>
            <TouchableOpacity onPress={clearAllAbsent}>
              <Text style={[styles.clearAllText, { color: theme.error }]}>Clear All</Text>
            </TouchableOpacity>
          </View>
          {absentStudents.map(student => (
            <View key={student.id} style={[styles.absentStudentCard, { backgroundColor: theme.card }]}>
              <View style={styles.absentStudentInfo}>
                <Text style={[styles.absentStudentRoll, { color: theme.error }]}>
                  [{String(student.rollNumber).padStart(2, '0')}]
                </Text>
                <Text style={[styles.absentStudentNameNew, { color: theme.text }]}>
                  {student.name}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeAbsent(parseInt(student.rollNumber))}
              >
                <Text style={[styles.removeButtonText, { color: theme.error }]}>x</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  // Search View Component - Method 3
  const renderSearchView = () => (
    <View>
      <View style={[styles.methodInstructions, { backgroundColor: theme.card }]}>
        <Text style={[styles.instructionText, { color: theme.textSecondary }]}>
          Search by roll number or name
        </Text>
      </View>
      <TextInput
        style={[styles.searchInput, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
        placeholder="Enter roll number or name..."
        placeholderTextColor={theme.textSecondary}
        value={searchQuery}
        onChangeText={setSearchQuery}
        autoCapitalize="none"
      />
      {searchResult && (
        <View style={[styles.searchResultCard, { backgroundColor: theme.card }]}>
          <View style={styles.searchResultInfo}>
            <Text style={[styles.searchResultRoll, { color: theme.primary }]}>
              [{String(searchResult.rollNumber).padStart(2, '0')}]
            </Text>
            <View>
              <Text style={[styles.searchResultName, { color: theme.text }]}>
                {searchResult.name}
              </Text>
              <Text style={[styles.searchResultClass, { color: theme.textSecondary }]}>
                {selectedClass?.name}
              </Text>
            </View>
          </View>
          {absentRollNumbers.has(parseInt(searchResult.rollNumber)) ? (
            <TouchableOpacity
              style={[styles.markAbsentButton, { backgroundColor: theme.textSecondary }]}
              onPress={() => {
                removeAbsent(parseInt(searchResult.rollNumber));
                setSearchQuery('');
              }}
            >
              <Text style={styles.markAbsentButtonText}>Remove</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.markAbsentButton, { backgroundColor: theme.error }]}
              onPress={() => {
                addAbsent(parseInt(searchResult.rollNumber));
                setSearchQuery('');
              }}
            >
              <Text style={styles.markAbsentButtonText}>Mark Absent</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      {searchQuery && !searchResult && (
        <View style={[styles.noResultCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.noResultText, { color: theme.textSecondary }]}>
            No student found
          </Text>
        </View>
      )}
      {absentStudents.length > 0 && (
        <View style={styles.absentListSection}>
          <View style={styles.absentListHeader}>
            <Text style={[styles.absentListTitleNew, { color: theme.text }]}>
              Marked Absent ({absentStudents.length}):
            </Text>
            <TouchableOpacity onPress={clearAllAbsent}>
              <Text style={[styles.clearAllText, { color: theme.error }]}>Clear All</Text>
            </TouchableOpacity>
          </View>
          {absentStudents.map(student => (
            <View key={student.id} style={[styles.absentStudentCard, { backgroundColor: theme.card }]}>
              <View style={styles.absentStudentInfo}>
                <Text style={[styles.absentStudentRoll, { color: theme.error }]}>
                  [{String(student.rollNumber).padStart(2, '0')}]
                </Text>
                <Text style={[styles.absentStudentNameNew, { color: theme.text }]}>
                  {student.name}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeAbsent(parseInt(student.rollNumber))}
              >
                <Text style={[styles.removeButtonText, { color: theme.error }]}>x</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  const renderTeacherView = () => {
    return (
      <View>
        {/* Header with Class Name and History Button */}
        <View style={styles.teacherHeader}>
          <Text style={[styles.classTitle, { color: theme.text }]}>
            {selectedClass ? `Mark Attendance - ${selectedClass.name}` : 'Select a Class'}
          </Text>
          {lastUpdated && (
            <TouchableOpacity onPress={loadAttendanceHistory} style={styles.historyButton}>
              <Text style={[styles.historyButtonText, { color: theme.primary }]}>History</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Date Selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateSelector}>
          {getDateOptions().map(date => (
            <TouchableOpacity
              key={date.value}
              style={[
                styles.datePill,
                {
                  backgroundColor: selectedDate === date.value ? theme.primary : theme.card,
                  borderColor: theme.primary,
                }
              ]}
              onPress={() => setSelectedDate(date.value)}
            >
              <Text style={[
                styles.datePillText,
                { color: selectedDate === date.value ? 'white' : theme.text }
              ]}>
                {date.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Class Selector (if no class selected or to switch) */}
        {teacherClasses.length > 1 && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 15 }]}>Select Class</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.classSelector}>
              {teacherClasses.map(cls => (
                <TouchableOpacity
                  key={cls.id}
                  style={[
                    styles.classPill,
                    {
                      backgroundColor: selectedClass?.id === cls.id ? theme.primary : theme.card,
                      borderColor: theme.primary,
                    }
                  ]}
                  onPress={() => {
                    setSelectedClass(cls);
                    clearAllAbsent();
                  }}
                >
                  <Text style={[
                    styles.classPillText,
                    { color: selectedClass?.id === cls.id ? 'white' : theme.text }
                  ]}>
                    {cls.name}
                  </Text>
                  <Text style={[
                    styles.classPillSubtext,
                    { color: selectedClass?.id === cls.id ? 'rgba(255,255,255,0.8)' : theme.textSecondary }
                  ]}>
                    {cls.studentCount} students
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}

        {/* Method Tabs */}
        <View style={[styles.methodTabs, { backgroundColor: theme.card }]}>
          <TouchableOpacity
            style={[
              styles.methodTab,
              selectedMethod === 'grid' && [styles.methodTabActive, { borderBottomColor: theme.primary }]
            ]}
            onPress={() => setSelectedMethod('grid')}
          >
            <Text style={[
              styles.methodTabText,
              { color: selectedMethod === 'grid' ? theme.primary : theme.textSecondary }
            ]}>
              Grid View
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.methodTab,
              selectedMethod === 'enter' && [styles.methodTabActive, { borderBottomColor: theme.primary }]
            ]}
            onPress={() => setSelectedMethod('enter')}
          >
            <Text style={[
              styles.methodTabText,
              { color: selectedMethod === 'enter' ? theme.primary : theme.textSecondary }
            ]}>
              Enter Numbers
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.methodTab,
              selectedMethod === 'search' && [styles.methodTabActive, { borderBottomColor: theme.primary }]
            ]}
            onPress={() => setSelectedMethod('search')}
          >
            <Text style={[
              styles.methodTabText,
              { color: selectedMethod === 'search' ? theme.primary : theme.textSecondary }
            ]}>
              Search
            </Text>
          </TouchableOpacity>
        </View>

        {/* Method Content */}
        <View style={styles.methodContent}>
          {selectedMethod === 'grid' && renderGridView()}
          {selectedMethod === 'enter' && renderEnterNumbersView()}
          {selectedMethod === 'search' && renderSearchView()}
        </View>

        {/* Absent Counter and Submit Button */}
        <View style={[styles.submitSection, { backgroundColor: theme.card }]}>
          <View style={styles.absentCounter}>
            <Text style={[styles.absentCountLabel, { color: theme.text }]}>
              ABSENT: <Text style={{ color: theme.error, fontWeight: 'bold' }}>{absentRollNumbers.size}</Text> students
            </Text>
            <Text style={[styles.presentCountLabel, { color: theme.textSecondary }]}>
              Present: {presentCount} students
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: theme.primary }]}
            onPress={() => setShowConfirmModal(true)}
            disabled={students.length === 0}
          >
            <Text style={styles.submitButtonText}>Submit Attendance</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // ============ MODALS ============

  const renderVerificationModal = () => {
    const summary = getAttendanceSummary();
    const absentStudents = students.filter(s => studentAttendance[s.id]?.status === 'absent');

    return (
      <Modal
        visible={showVerificationModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowVerificationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Confirm Attendance</Text>

            <View style={[styles.verificationSummary, { backgroundColor: theme.background }]}>
              <View style={styles.verificationRow}>
                <Text style={[styles.verificationLabel, { color: theme.text }]}>Class:</Text>
                <Text style={[styles.verificationValue, { color: theme.primary }]}>{selectedClass?.name}</Text>
              </View>
              <View style={styles.verificationRow}>
                <Text style={[styles.verificationLabel, { color: theme.text }]}>Date:</Text>
                <Text style={[styles.verificationValue, { color: theme.primary }]}>{selectedDate}</Text>
              </View>
              <View style={styles.verificationDivider} />
              <View style={styles.verificationStats}>
                <View style={styles.verificationStatItem}>
                  <Text style={[styles.verificationStatValue, { color: theme.success }]}>{summary.present}</Text>
                  <Text style={[styles.verificationStatLabel, { color: theme.textSecondary }]}>Present</Text>
                </View>
                <View style={styles.verificationStatItem}>
                  <Text style={[styles.verificationStatValue, { color: theme.error }]}>{summary.absent}</Text>
                  <Text style={[styles.verificationStatLabel, { color: theme.textSecondary }]}>Absent</Text>
                </View>
                <View style={styles.verificationStatItem}>
                  <Text style={[styles.verificationStatValue, { color: theme.warning }]}>{summary.late}</Text>
                  <Text style={[styles.verificationStatLabel, { color: theme.textSecondary }]}>Late</Text>
                </View>
              </View>
            </View>

            {absentStudents.length > 0 && (
              <View style={styles.absentListContainer}>
                <Text style={[styles.absentListTitle, { color: theme.error }]}>Absent Students:</Text>
                <ScrollView style={styles.absentList}>
                  {absentStudents.map(student => (
                    <Text key={student.id} style={[styles.absentStudentName, { color: theme.text }]}>
                      {student.rollNumber}. {student.name}
                    </Text>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton, { borderColor: theme.border }]}
                onPress={() => setShowVerificationModal(false)}
              >
                <Text style={[styles.cancelButtonText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton, { backgroundColor: theme.primary }]}
                onPress={handleSaveAttendance}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.confirmButtonText}>Confirm</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  const renderHistoryModal = () => (
    <Modal
      visible={showHistoryModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowHistoryModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Update History</Text>
            <TouchableOpacity onPress={() => setShowHistoryModal(false)}>
              <Text style={[styles.closeButton, { color: theme.textSecondary }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.historyList}>
            {attendanceHistory.length === 0 ? (
              <Text style={[styles.noHistoryText, { color: theme.textSecondary }]}>No update history found</Text>
            ) : (
              attendanceHistory.map((entry, index) => (
                <View key={entry.id} style={[styles.historyItem, { borderBottomColor: theme.border }]}>
                  <Text style={[styles.historyDate, { color: theme.primary }]}>
                    {new Date(entry.updatedAt).toLocaleString('en-IN')}
                  </Text>
                  <Text style={[styles.historyBy, { color: theme.text }]}>
                    Updated by: {entry.updatedByName}
                  </Text>
                  {entry.reason && (
                    <Text style={[styles.historyReason, { color: theme.textSecondary }]}>
                      Reason: {entry.reason}
                    </Text>
                  )}
                  <View style={styles.historyChanges}>
                    {entry.changes.slice(0, 5).map((change: any, idx: number) => (
                      <Text key={idx} style={[styles.historyChange, { color: theme.textSecondary }]}>
                        {change.studentName}: {change.oldStatus} → {change.newStatus}
                      </Text>
                    ))}
                    {entry.changes.length > 5 && (
                      <Text style={[styles.historyMore, { color: theme.primary }]}>
                        +{entry.changes.length - 5} more changes
                      </Text>
                    )}
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  // New Confirmation Modal for multi-method approach
  const renderNewConfirmModal = () => {
    const formattedDate = new Date(selectedDate).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    return (
      <Modal
        visible={showConfirmModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <Text style={[styles.confirmModalTitle, { color: theme.text }]}>Confirm Attendance</Text>

            <View style={[styles.confirmDetails, { backgroundColor: theme.background }]}>
              <View style={styles.confirmDetailRow}>
                <Text style={[styles.confirmDetailLabel, { color: theme.textSecondary }]}>Date:</Text>
                <Text style={[styles.confirmDetailValue, { color: theme.text }]}>{formattedDate}</Text>
              </View>
              <View style={styles.confirmDetailRow}>
                <Text style={[styles.confirmDetailLabel, { color: theme.textSecondary }]}>Class:</Text>
                <Text style={[styles.confirmDetailValue, { color: theme.text }]}>{selectedClass?.name}</Text>
              </View>
            </View>

            {absentStudents.length > 0 ? (
              <View style={styles.confirmAbsentSection}>
                <Text style={[styles.confirmAbsentTitle, { color: theme.error }]}>
                  ABSENT STUDENTS ({absentStudents.length}):
                </Text>
                <View style={[styles.confirmAbsentDivider, { backgroundColor: theme.border }]} />
                <ScrollView style={styles.confirmAbsentList}>
                  {absentStudents.map(student => (
                    <Text key={student.id} style={[styles.confirmAbsentStudent, { color: theme.text }]}>
                      [{String(student.rollNumber).padStart(2, '0')}] {student.name}
                    </Text>
                  ))}
                </ScrollView>
              </View>
            ) : (
              <View style={[styles.confirmAllPresent, { backgroundColor: theme.success + '20' }]}>
                <Text style={[styles.confirmAllPresentText, { color: theme.success }]}>
                  All students are present!
                </Text>
              </View>
            )}

            <View style={[styles.confirmPresentCount, { backgroundColor: theme.success + '10' }]}>
              <Text style={[styles.confirmPresentText, { color: theme.success }]}>
                PRESENT: {presentCount} students
              </Text>
            </View>

            <View style={styles.confirmButtons}>
              <TouchableOpacity
                style={[styles.confirmCancelButton, { borderColor: theme.border }]}
                onPress={() => setShowConfirmModal(false)}
              >
                <Text style={[styles.confirmCancelText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmOkButton, { backgroundColor: theme.primary }]}
                onPress={handleSaveNewAttendance}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.confirmOkText}>OK</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  // ============ MAIN RENDER ============

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading attendance...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>
          {isTeacher ? 'Mark Attendance' : 'Attendance'}
        </Text>

        {!isTeacher && viewMode === 'calendar' && (
          <TouchableOpacity
            onPress={handleBackToOverview}
            style={[styles.toggleContainer, styles.backButtonHeader]}
          >
            <Text style={[styles.backIconHeader, { color: theme.primary }]}>← Back</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      >
        {isTeacher ? (
          renderTeacherView()
        ) : viewMode === 'overview' ? (
          <View>
            {/* Overall Stats with Circular Progress */}
            <View style={[styles.statsCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.statsTitle, { color: theme.text }]}>Current Academic Year</Text>
              <View style={styles.overallStatsContainer}>
                {renderCircularProgress()}
                <View style={styles.statsDetailsContainer}>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: theme.primary }]}>{summary.totalDays}</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Working Days</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: theme.success }]}>{summary.present}</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Present Days</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: theme.error }]}>{summary.absent}</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Absent Days</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Monthly Breakdown */}
            {monthlyData.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Monthly Breakdown</Text>
                <View style={styles.monthsContainer}>{monthlyData.map(renderMonthCard)}</View>
              </>
            )}

            {monthlyData.length === 0 && (
              <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
                <Text style={styles.emptyIcon}>📅</Text>
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No attendance records found</Text>
              </View>
            )}
          </View>
        ) : (
          renderCalendarView()
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Modals */}
      {renderVerificationModal()}
      {renderHistoryModal()}
      {renderNewConfirmModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  toggleContainer: {
    flexDirection: 'row',
    borderRadius: 20,
    padding: 3,
  },
  backButtonHeader: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  backIconHeader: {
    fontSize: 16,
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
  statsCard: {
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  monthsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  monthCard: {
    width: (width - 60) / 2,
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  monthTitleContainer: {
    flex: 1,
    minWidth: 0,
  },
  monthName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  monthYear: {
    fontSize: 12,
    opacity: 0.7,
  },
  percentageContainer: {
    minWidth: 50,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  monthPercentage: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  separator: {
    height: 0.5,
    marginVertical: 4,
    opacity: 0.15,
  },
  monthStatsContainer: {
    paddingTop: 2,
    borderRadius: 4,
    padding: 4,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  statColumn: {
    alignItems: 'center',
    flex: 1,
  },
  circularProgressContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
  },
  progressWrapper: {
    position: 'relative',
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backgroundCircle: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 12,
  },
  centerContent: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    zIndex: 10,
  },
  percentageText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  attendanceText: {
    fontSize: 11,
    marginTop: 2,
  },
  progressLegend: {
    marginTop: 15,
    alignItems: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  overallStatsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
  },
  statsDetailsContainer: {
    flex: 1,
    paddingLeft: 20,
  },
  calendarContainer: {
    marginTop: 10,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  calendarTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  monthStatsSummary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statGroup: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statText: {
    fontSize: 11,
    textAlign: 'center',
  },
  weekHeader: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  weekDay: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    paddingVertical: 8,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarDay: {
    width: (width - 40) / 7,
    height: 45,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginBottom: 5,
    borderRadius: 8,
  },
  emptyDay: {
    width: (width - 40) / 7,
    height: 45,
  },
  dayNumber: {
    fontSize: 14,
    fontWeight: '500',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    position: 'absolute',
    bottom: 3,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  legendText: {
    fontSize: 12,
  },
  detailsSection: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  detailsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  detailsCard: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  detailsIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
    marginTop: 2,
  },
  detailsContent: {
    flex: 1,
  },
  detailsText: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  detailsSubText: {
    fontSize: 12,
    lineHeight: 18,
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
    fontSize: 16,
  },
  // Teacher-specific styles
  classSelector: {
    marginBottom: 10,
  },
  classPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: 80,
  },
  classPillText: {
    fontSize: 16,
    fontWeight: '600',
  },
  classPillSubtext: {
    fontSize: 11,
    marginTop: 2,
  },
  dateSelector: {
    marginBottom: 10,
  },
  datePill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
  },
  datePillText: {
    fontSize: 14,
    fontWeight: '500',
  },
  lastUpdatedCard: {
    padding: 12,
    borderRadius: 10,
    marginVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastUpdatedText: {
    fontSize: 12,
    flex: 1,
  },
  viewHistoryLink: {
    fontSize: 12,
    fontWeight: '600',
  },
  summaryCard: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  summaryLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  quickActionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  studentInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  studentRoll: {
    fontSize: 14,
    fontWeight: '600',
    width: 30,
  },
  studentName: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  statusButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  statusButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  saveButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxHeight: '80%',
    borderRadius: 16,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  closeButton: {
    fontSize: 24,
    padding: 5,
  },
  verificationSummary: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
  },
  verificationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  verificationLabel: {
    fontSize: 14,
  },
  verificationValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  verificationDivider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 10,
  },
  verificationStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  verificationStatItem: {
    alignItems: 'center',
  },
  verificationStatValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  verificationStatLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  absentListContainer: {
    marginBottom: 15,
  },
  absentListTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  absentList: {
    maxHeight: 120,
  },
  absentStudentName: {
    fontSize: 13,
    marginBottom: 4,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {},
  confirmButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  historyList: {
    maxHeight: 400,
  },
  noHistoryText: {
    textAlign: 'center',
    paddingVertical: 20,
  },
  historyItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  historyDate: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  historyBy: {
    fontSize: 13,
    marginBottom: 2,
  },
  historyReason: {
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 4,
  },
  historyChanges: {
    marginTop: 6,
    paddingLeft: 10,
  },
  historyChange: {
    fontSize: 12,
    marginBottom: 2,
  },
  historyMore: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  // New multi-method attendance styles
  teacherHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  classTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  historyButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  historyButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  methodTabs: {
    flexDirection: 'row',
    marginTop: 15,
    marginBottom: 15,
    borderRadius: 12,
    overflow: 'hidden',
  },
  methodTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  methodTabActive: {
    borderBottomWidth: 2,
  },
  methodTabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  methodContent: {
    minHeight: 200,
  },
  methodInstructions: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 15,
  },
  instructionText: {
    fontSize: 14,
    textAlign: 'center',
  },
  instructionLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
    gap: 20,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendBox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    marginRight: 6,
  },
  legendBoxText: {
    fontSize: 12,
  },
  rollGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 10,
  },
  rollBox: {
    width: 44,
    height: 44,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rollBoxAbsent: {
    backgroundColor: '#EF4444',
  },
  rollText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 14,
  },
  rollTextAbsent: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  numberInput: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 16,
    marginBottom: 15,
  },
  searchInput: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 16,
    marginBottom: 15,
  },
  searchResultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  searchResultInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  searchResultRoll: {
    fontSize: 16,
    fontWeight: '600',
    marginRight: 10,
  },
  searchResultName: {
    fontSize: 16,
    fontWeight: '500',
  },
  searchResultClass: {
    fontSize: 12,
    marginTop: 2,
  },
  markAbsentButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  markAbsentButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 13,
  },
  noResultCard: {
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 15,
  },
  noResultText: {
    fontSize: 14,
  },
  absentListSection: {
    marginTop: 10,
  },
  absentListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  absentListTitleNew: {
    fontSize: 15,
    fontWeight: '600',
  },
  clearAllText: {
    fontSize: 13,
    fontWeight: '500',
  },
  absentStudentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  absentStudentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  absentStudentRoll: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  absentStudentNameNew: {
    fontSize: 14,
    flex: 1,
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  removeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  submitSection: {
    padding: 15,
    borderRadius: 12,
    marginTop: 20,
  },
  absentCounter: {
    marginBottom: 15,
  },
  absentCountLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  presentCountLabel: {
    fontSize: 13,
  },
  submitButton: {
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // New confirm modal styles
  confirmModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  confirmDetails: {
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  confirmDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  confirmDetailLabel: {
    fontSize: 14,
  },
  confirmDetailValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  confirmAbsentSection: {
    marginBottom: 15,
  },
  confirmAbsentTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  confirmAbsentDivider: {
    height: 1,
    marginBottom: 10,
  },
  confirmAbsentList: {
    maxHeight: 150,
  },
  confirmAbsentStudent: {
    fontSize: 14,
    marginBottom: 6,
    paddingLeft: 5,
  },
  confirmAllPresent: {
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    alignItems: 'center',
  },
  confirmAllPresentText: {
    fontSize: 16,
    fontWeight: '600',
  },
  confirmPresentCount: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
  },
  confirmPresentText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  confirmCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  confirmCancelText: {
    fontSize: 16,
    fontWeight: '600',
  },
  confirmOkButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  confirmOkText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
