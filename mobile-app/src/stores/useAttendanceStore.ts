/**
 * ATTENDANCE MANAGEMENT STORE
 * Handles attendance data, holidays, and exam schedules with secure API integration
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { apiClient } from '@/services/apiClient';
import { SecurityValidator } from '@/services/securityValidator';
import { storage } from '@/utils/storage';

interface AttendanceRecord {
  id: number;
  studentId: number;
  studentName: string;
  attendanceDate: string;
  status: 'present' | 'absent' | 'late' | 'excused' | 'medical';
  arrivalTime?: string;
  reason?: string;
  notes?: string;
  markedBy: string;
  markedAt: string;
}

interface AttendanceSummary {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  medicalDays: number;
  attendancePercentage: number;
  monthlyBreakdown: {
    [month: string]: {
      present: number;
      absent: number;
      total: number;
      percentage: number;
    };
  };
}

interface Holiday {
  id: number;
  name: string;
  date: string;
  type: 'government' | 'school' | 'religious' | 'festival';
  description?: string;
  isOptional: boolean;
  applicableRoles: string[];
}

interface Exam {
  id: number;
  name: string;
  examDate: string;
  startTime: string;
  endTime: string;
  duration: number;
  subjectId: number;
  subjectName: string;
  classId: number;
  className: string;
  sectionId: number;
  sectionName: string;
  maxMarks: number;
  examType: 'unit_test' | 'mid_term' | 'final' | 'practical' | 'viva';
  venue?: string;
  instructions?: string;
  syllabus?: string;
}

interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  type: 'attendance' | 'holiday' | 'exam';
  status?: 'present' | 'absent' | 'late' | 'excused' | 'medical';
  description?: string;
  color?: string;
  metadata?: any;
}

interface AttendanceState {
  attendanceRecords: AttendanceRecord[];
  attendanceSummary: AttendanceSummary | null;
  holidays: Holiday[];
  exams: Exam[];
  calendarEvents: CalendarEvent[];
  selectedMonth: string;
  selectedYear: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  currentStudentId: number | null;
}

interface AttendanceActions {
  loadAttendanceData: (studentId: number, startDate?: string, endDate?: string) => Promise<void>;
  loadAttendanceSummary: (studentId: number, academicYear?: string) => Promise<void>;
  loadHolidays: (academicYearId?: number) => Promise<void>;
  loadExams: (classId?: number, sectionId?: number, startDate?: string, endDate?: string) => Promise<void>;
  markAttendance: (attendanceData: Partial<AttendanceRecord>) => Promise<void>;
  generateCalendarEvents: (month: number, year: number) => void;
  setSelectedMonth: (month: string, year: number) => void;
  refreshData: () => Promise<void>;
  clearError: () => void;
  getAttendanceForDate: (date: string) => AttendanceRecord | null;
  getHolidaysForMonth: (month: number, year: number) => Holiday[];
  getExamsForMonth: (month: number, year: number) => Exam[];
}

const validator = new SecurityValidator();

export const useAttendanceStore = create<AttendanceState & AttendanceActions>()(
  persist(
    (set, get) => ({
      // State
      attendanceRecords: [],
      attendanceSummary: null,
      holidays: [],
      exams: [],
      calendarEvents: [],
      selectedMonth: new Date().toISOString().slice(0, 7), // YYYY-MM format
      selectedYear: new Date().getFullYear(),
      isLoading: false,
      error: null,
      lastUpdated: null,
      currentStudentId: null,

      // Actions
      loadAttendanceData: async (studentId: number, startDate?: string, endDate?: string) => {
        set({ isLoading: true, error: null });

        try {
          if (!studentId || studentId <= 0) {
            throw new Error('Invalid student ID');
          }

          // Set default date range to current academic year if not provided
          if (!startDate || !endDate) {
            const currentDate = new Date();
            const currentYear = currentDate.getFullYear();
            const academicYearStart = currentDate.getMonth() >= 3 ? currentYear : currentYear - 1;
            
            startDate = startDate || `${academicYearStart}-04-01`;
            endDate = endDate || `${academicYearStart + 1}-03-31`;
          }

          const response = await apiClient.getAttendanceRecords({
            studentId,
            startDate,
            endDate,
            limit: 1000
          });

          if (!response.success) {
            throw new Error(response.error || 'Failed to load attendance data');
          }

          const records: AttendanceRecord[] = response.data.records.map((record: any) => ({
            id: record.id,
            studentId: record.student_id,
            studentName: record.student_name,
            attendanceDate: record.attendance_date,
            status: record.status,
            arrivalTime: record.arrival_time,
            reason: record.reason,
            notes: record.notes,
            markedBy: record.marked_by,
            markedAt: record.marked_at,
          }));

          set({
            attendanceRecords: records,
            currentStudentId: studentId,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

          // Generate calendar events for the current month
          const { selectedYear, generateCalendarEvents } = get();
          const currentMonth = parseInt(get().selectedMonth.split('-')[1]);
          generateCalendarEvents(currentMonth, selectedYear);

        } catch (error: any) {
          console.error('Failed to load attendance data:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to load attendance data'
          });
          throw error;
        }
      },

      loadAttendanceSummary: async (studentId: number, academicYear?: string) => {
        set({ isLoading: true, error: null });

        try {
          if (!studentId || studentId <= 0) {
            throw new Error('Invalid student ID');
          }

          const currentYear = new Date().getFullYear();
          const year = academicYear || currentYear.toString();

          const response = await apiClient.getAttendanceSummary({
            studentId,
            academicYear: year
          });

          if (!response.success) {
            throw new Error(response.error || 'Failed to load attendance summary');
          }

          const summaryData = response.data;
          const summary: AttendanceSummary = {
            totalDays: summaryData.total_days || 0,
            presentDays: summaryData.present_days || 0,
            absentDays: summaryData.absent_days || 0,
            lateDays: summaryData.late_days || 0,
            excusedDays: summaryData.excused_days || 0,
            medicalDays: summaryData.medical_days || 0,
            attendancePercentage: summaryData.attendance_percentage || 0,
            monthlyBreakdown: summaryData.monthly_breakdown || {},
          };

          set({
            attendanceSummary: summary,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

        } catch (error: any) {
          console.error('Failed to load attendance summary:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to load attendance summary'
          });
          throw error;
        }
      },

      loadHolidays: async (academicYearId?: number) => {
        set({ isLoading: true, error: null });

        try {
          const response = await apiClient.getHolidays(academicYearId);

          if (!response.success) {
            throw new Error(response.error || 'Failed to load holidays');
          }

          const holidays: Holiday[] = response.data.map((holiday: any) => ({
            id: holiday.id,
            name: holiday.name,
            date: holiday.holiday_date,
            type: holiday.type,
            description: holiday.description,
            isOptional: holiday.is_optional || false,
            applicableRoles: holiday.applicable_roles || ['all'],
          }));

          set({
            holidays,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

          // Regenerate calendar events
          const { selectedYear, generateCalendarEvents } = get();
          const currentMonth = parseInt(get().selectedMonth.split('-')[1]);
          generateCalendarEvents(currentMonth, selectedYear);

        } catch (error: any) {
          console.error('Failed to load holidays:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to load holidays'
          });
          throw error;
        }
      },

      loadExams: async (classId?: number, sectionId?: number, startDate?: string, endDate?: string) => {
        set({ isLoading: true, error: null });

        try {
          // Set default date range if not provided
          if (!startDate || !endDate) {
            const currentDate = new Date();
            const currentMonth = currentDate.getMonth();
            const currentYear = currentDate.getFullYear();
            
            startDate = startDate || `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01`;
            const lastDay = new Date(currentYear, currentMonth + 1, 0).getDate();
            endDate = endDate || `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${lastDay}`;
          }

          const response = await apiClient.getExams({
            classId,
            sectionId,
            startDate,
            endDate
          });

          if (!response.success) {
            throw new Error(response.error || 'Failed to load exams');
          }

          const exams: Exam[] = response.data.map((exam: any) => ({
            id: exam.id,
            name: exam.exam_name,
            examDate: exam.exam_date,
            startTime: exam.start_time,
            endTime: exam.end_time,
            duration: exam.duration,
            subjectId: exam.subject_id,
            subjectName: exam.subject_name,
            classId: exam.class_id,
            className: exam.class_name,
            sectionId: exam.section_id,
            sectionName: exam.section_name,
            maxMarks: exam.max_marks,
            examType: exam.exam_type,
            venue: exam.venue,
            instructions: exam.instructions,
            syllabus: exam.syllabus,
          }));

          set({
            exams,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

          // Regenerate calendar events
          const { selectedYear, generateCalendarEvents } = get();
          const currentMonth = parseInt(get().selectedMonth.split('-')[1]);
          generateCalendarEvents(currentMonth, selectedYear);

        } catch (error: any) {
          console.error('Failed to load exams:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to load exams'
          });
          throw error;
        }
      },

      markAttendance: async (attendanceData: Partial<AttendanceRecord>) => {
        set({ isLoading: true, error: null });

        try {
          if (!attendanceData.studentId || !attendanceData.attendanceDate || !attendanceData.status) {
            throw new Error('Missing required attendance data');
          }

          // Validate attendance data
          const validation = await validator.validateInput({
            studentId: attendanceData.studentId,
            attendanceDate: attendanceData.attendanceDate,
            status: attendanceData.status,
            reason: attendanceData.reason || '',
            notes: attendanceData.notes || ''
          });

          if (!validation.valid) {
            throw new Error(`Invalid attendance data: ${validation.errors.map(e => e.message).join(', ')}`);
          }

          const response = await apiClient.markAttendance({
            studentId: attendanceData.studentId,
            attendanceDate: attendanceData.attendanceDate,
            status: attendanceData.status,
            arrivalTime: attendanceData.arrivalTime,
            reason: attendanceData.reason,
            notes: attendanceData.notes
          });

          if (!response.success) {
            throw new Error(response.error || 'Failed to mark attendance');
          }

          // Update local attendance records
          const { attendanceRecords, currentStudentId } = get();
          const newRecord: AttendanceRecord = {
            id: response.data.id,
            studentId: attendanceData.studentId,
            studentName: response.data.student_name,
            attendanceDate: attendanceData.attendanceDate,
            status: attendanceData.status,
            arrivalTime: attendanceData.arrivalTime,
            reason: attendanceData.reason,
            notes: attendanceData.notes,
            markedBy: response.data.marked_by,
            markedAt: response.data.marked_at,
          };

          const existingIndex = attendanceRecords.findIndex(
            record => record.studentId === attendanceData.studentId && 
                     record.attendanceDate === attendanceData.attendanceDate
          );

          let updatedRecords;
          if (existingIndex >= 0) {
            updatedRecords = [...attendanceRecords];
            updatedRecords[existingIndex] = newRecord;
          } else {
            updatedRecords = [...attendanceRecords, newRecord];
          }

          set({
            attendanceRecords: updatedRecords,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

          // Refresh attendance summary if marking for current student
          if (currentStudentId === attendanceData.studentId) {
            await get().loadAttendanceSummary(currentStudentId);
          }

          // Regenerate calendar events
          const { selectedYear, generateCalendarEvents } = get();
          const currentMonth = parseInt(get().selectedMonth.split('-')[1]);
          generateCalendarEvents(currentMonth, selectedYear);

        } catch (error: any) {
          console.error('Failed to mark attendance:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to mark attendance'
          });
          throw error;
        }
      },

      generateCalendarEvents: (month: number, year: number) => {
        const { attendanceRecords, holidays, exams } = get();
        const events: CalendarEvent[] = [];

        // Add attendance events
        attendanceRecords.forEach(record => {
          const recordDate = new Date(record.attendanceDate);
          if (recordDate.getMonth() + 1 === month && recordDate.getFullYear() === year) {
            events.push({
              id: `attendance-${record.id}`,
              title: record.status === 'present' ? 'Present' : record.status.charAt(0).toUpperCase() + record.status.slice(1),
              date: record.attendanceDate,
              type: 'attendance',
              status: record.status,
              description: record.reason || record.notes,
              color: getAttendanceColor(record.status),
              metadata: record
            });
          }
        });

        // Add holiday events
        holidays.forEach(holiday => {
          const holidayDate = new Date(holiday.date);
          if (holidayDate.getMonth() + 1 === month && holidayDate.getFullYear() === year) {
            events.push({
              id: `holiday-${holiday.id}`,
              title: holiday.name,
              date: holiday.date,
              type: 'holiday',
              description: holiday.description,
              color: '#FF9500',
              metadata: holiday
            });
          }
        });

        // Add exam events
        exams.forEach(exam => {
          const examDate = new Date(exam.examDate);
          if (examDate.getMonth() + 1 === month && examDate.getFullYear() === year) {
            events.push({
              id: `exam-${exam.id}`,
              title: `${exam.name} - ${exam.subjectName}`,
              date: exam.examDate,
              type: 'exam',
              description: `${exam.startTime} - ${exam.endTime}${exam.venue ? ` | Venue: ${exam.venue}` : ''}`,
              color: '#FF3B30',
              metadata: exam
            });
          }
        });

        set({ calendarEvents: events });
      },

      setSelectedMonth: (month: string, year: number) => {
        set({ selectedMonth: month, selectedYear: year });
        
        // Regenerate calendar events for the new month
        const monthNum = parseInt(month.split('-')[1]);
        get().generateCalendarEvents(monthNum, year);
      },

      refreshData: async () => {
        const { currentStudentId, loadAttendanceData, loadHolidays, loadExams } = get();
        
        if (!currentStudentId) {
          throw new Error('No student selected for refresh');
        }

        await Promise.all([
          loadAttendanceData(currentStudentId),
          loadHolidays(),
          loadExams()
        ]);
      },

      clearError: () => {
        set({ error: null });
      },

      getAttendanceForDate: (date: string) => {
        const { attendanceRecords } = get();
        return attendanceRecords.find(record => record.attendanceDate === date) || null;
      },

      getHolidaysForMonth: (month: number, year: number) => {
        const { holidays } = get();
        return holidays.filter(holiday => {
          const holidayDate = new Date(holiday.date);
          return holidayDate.getMonth() + 1 === month && holidayDate.getFullYear() === year;
        });
      },

      getExamsForMonth: (month: number, year: number) => {
        const { exams } = get();
        return exams.filter(exam => {
          const examDate = new Date(exam.examDate);
          return examDate.getMonth() + 1 === month && examDate.getFullYear() === year;
        });
      },
    }),
    {
      name: 'attendance-storage',
      storage: createJSONStorage(() => storage),
      partialize: (state) => ({
        attendanceRecords: state.attendanceRecords,
        attendanceSummary: state.attendanceSummary,
        holidays: state.holidays,
        exams: state.exams,
        selectedMonth: state.selectedMonth,
        selectedYear: state.selectedYear,
        currentStudentId: state.currentStudentId,
        lastUpdated: state.lastUpdated
      }),
    }
  )
);

// Helper function for attendance status colors
function getAttendanceColor(status: string): string {
  switch (status) {
    case 'present':
      return '#34C759';
    case 'absent':
      return '#FF3B30';
    case 'late':
      return '#FF9500';
    case 'excused':
      return '#007AFF';
    case 'medical':
      return '#5856D6';
    default:
      return '#8E8E93';
  }
}

export default useAttendanceStore;