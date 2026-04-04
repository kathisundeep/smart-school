import { create } from 'zustand';
import dataService from '@/services/dataService';

interface Student {
  id: number;
  userId: number;
  name: string;
  email: string;
  classId: number;
  className: string;
  section?: string;
  rollNumber?: string;
  profilePicture?: string;
}

interface AttendanceRecord {
  id: number;
  date: string;
  status: string;
  timeIn?: string;
  remarks?: string;
}

interface AttendanceSummary {
  totalDays: number;
  present: number;
  absent: number;
  late: number;
  percentage: number;
}

interface FeeItem {
  id: number;
  category: string;
  amount: number;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue';
  paidAmount?: number;
  paidDate?: string;
}

interface Homework {
  id: number;
  title: string;
  details: string;
  subject: string;
  dueDate: string;
  status: 'pending' | 'submitted' | 'graded';
  grade?: string;
  feedback?: string;
}

interface Event {
  id: number;
  title: string;
  description: string;
  type: string;
  startDate: string;
  endDate: string;
  location?: string;
  isAllDay: boolean;
}

interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

interface TransportInfo {
  routeName: string;
  vehicleNumber: string;
  driverName: string;
  driverPhone: string;
  pickupTime: string;
  stopName: string;
}

interface TimetableSlot {
  id: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacher?: string;
  room?: string;
}

interface ExamResult {
  id: number;
  examName: string;
  subject: string;
  score: number;
  maxScore: number;
  grade: string;
  remarks?: string;
}

interface DataState {
  // Students (children for parent)
  students: Student[];
  selectedStudentId: number | null;

  // Attendance
  attendanceRecords: AttendanceRecord[];
  attendanceSummary: AttendanceSummary | null;

  // Fees
  feeItems: FeeItem[];
  totalFees: number;
  totalPaid: number;
  totalPending: number;

  // Homework
  homeworkList: Homework[];

  // Events
  events: Event[];

  // Notifications
  notifications: Notification[];
  unreadCount: number;

  // Transport
  transportInfo: TransportInfo | null;

  // Timetable
  timetable: TimetableSlot[];

  // Exams
  examResults: ExamResult[];

  // Loading states
  isLoading: boolean;
  error: string | null;
}

interface DataActions {
  // Student actions
  fetchStudents: (parentId: number) => Promise<void>;
  selectStudent: (studentId: number) => void;

  // Attendance actions
  fetchAttendance: (studentId: number) => Promise<void>;

  // Fee actions
  fetchFees: (studentId: number) => Promise<void>;

  // Homework actions
  fetchHomework: (classId: number) => Promise<void>;

  // Event actions
  fetchEvents: () => Promise<void>;

  // Notification actions
  fetchNotifications: (userId: number) => Promise<void>;
  markNotificationRead: (notificationId: number) => Promise<void>;

  // Transport actions
  fetchTransport: (studentId: number) => Promise<void>;

  // Timetable actions
  fetchTimetable: (studentId: number) => Promise<void>;

  // Exam actions
  fetchExamResults: (studentId: number) => Promise<void>;

  // General
  clearError: () => void;
  resetData: () => void;
}

const initialState: DataState = {
  students: [],
  selectedStudentId: null,
  attendanceRecords: [],
  attendanceSummary: null,
  feeItems: [],
  totalFees: 0,
  totalPaid: 0,
  totalPending: 0,
  homeworkList: [],
  events: [],
  notifications: [],
  unreadCount: 0,
  transportInfo: null,
  timetable: [],
  examResults: [],
  isLoading: false,
  error: null,
};

export const useDataStore = create<DataState & DataActions>((set, get) => ({
  ...initialState,

  // ============ STUDENT ACTIONS ============
  fetchStudents: async (parentId: number) => {
    set({ isLoading: true, error: null });
    try {
      const response = await dataService.students.getStudentsByParent(parentId);
      if (response.success && response.data) {
        const students = response.data.map((s: any) => ({
          id: s.id,
          userId: s.userId,
          name: s.user?.name || s.name || 'Unknown',
          email: s.user?.email || '',
          classId: s.classId,
          className: s.class?.name || 'Unknown Class',
          section: s.class?.section,
          profilePicture: s.user?.profilePicture,
        }));
        set({ students, isLoading: false });

        // Auto-select first student
        if (students.length > 0 && !get().selectedStudentId) {
          set({ selectedStudentId: students[0].id });
        }
      } else {
        set({ error: response.error || 'Failed to fetch students', isLoading: false });
      }
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  selectStudent: (studentId: number) => {
    set({ selectedStudentId: studentId });
  },

  // ============ ATTENDANCE ACTIONS ============
  fetchAttendance: async (studentId: number) => {
    set({ isLoading: true, error: null });
    try {
      const response = await dataService.attendance.getStudentAttendance(studentId);
      if (response.success && response.data) {
        const data = response.data;

        // Parse attendance records
        const records = (data.records || data.attendanceRecords || []).map((r: any) => ({
          id: r.id,
          date: r.session?.date || r.date,
          status: r.status,
          timeIn: r.timeIn,
          remarks: r.remarks,
        }));

        // Calculate summary
        const present = records.filter((r: any) => r.status === 'present').length;
        const absent = records.filter((r: any) => r.status === 'absent').length;
        const late = records.filter((r: any) => r.status === 'late').length;
        const totalDays = records.length;

        const summary: AttendanceSummary = {
          totalDays,
          present,
          absent,
          late,
          percentage: totalDays > 0 ? Math.round((present / totalDays) * 100) : 0,
        };

        set({
          attendanceRecords: records,
          attendanceSummary: summary,
          isLoading: false,
        });
      } else {
        // Create mock data if API fails
        set({
          attendanceRecords: [],
          attendanceSummary: { totalDays: 0, present: 0, absent: 0, late: 0, percentage: 0 },
          isLoading: false,
        });
      }
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  // ============ FEE ACTIONS ============
  fetchFees: async (studentId: number) => {
    set({ isLoading: true, error: null });
    try {
      const response = await dataService.fees.getStudentFees(studentId);
      if (response.success && response.data) {
        const data = response.data;

        const feeItems = (data.feeStructures || data.fees || []).map((f: any) => ({
          id: f.id,
          category: f.category?.name || f.categoryName || 'Fee',
          amount: f.amount,
          dueDate: f.dueDate,
          status: f.status || (f.isPaid ? 'paid' : 'pending'),
          paidAmount: f.paidAmount || 0,
          paidDate: f.paidDate,
        }));

        const totalFees = feeItems.reduce((sum: number, f: FeeItem) => sum + f.amount, 0);
        const totalPaid = feeItems
          .filter((f: FeeItem) => f.status === 'paid')
          .reduce((sum: number, f: FeeItem) => sum + f.amount, 0);
        const totalPending = totalFees - totalPaid;

        set({
          feeItems,
          totalFees,
          totalPaid,
          totalPending,
          isLoading: false,
        });
      } else {
        set({
          feeItems: [],
          totalFees: 0,
          totalPaid: 0,
          totalPending: 0,
          isLoading: false,
        });
      }
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  // ============ HOMEWORK ACTIONS ============
  fetchHomework: async (classId: number) => {
    set({ isLoading: true, error: null });
    try {
      const response = await dataService.homework.getHomework(classId);
      if (response.success && response.data) {
        const homeworkList = (response.data || []).map((hw: any) => ({
          id: hw.id,
          title: hw.title,
          details: hw.details,
          subject: hw.subject?.name || 'General',
          dueDate: hw.dueDate,
          status: hw.submissions?.[0]?.grade ? 'graded' : (hw.submissions?.length > 0 ? 'submitted' : 'pending'),
          grade: hw.submissions?.[0]?.grade,
          feedback: hw.submissions?.[0]?.feedback,
        }));

        set({ homeworkList, isLoading: false });
      } else {
        set({ homeworkList: [], isLoading: false });
      }
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  // ============ EVENT ACTIONS ============
  fetchEvents: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await dataService.events.getEvents();
      if (response.success && response.data) {
        const events = (response.data || []).map((e: any) => ({
          id: e.id,
          title: e.title,
          description: e.description,
          type: e.type,
          startDate: e.startDate,
          endDate: e.endDate,
          location: e.location,
          isAllDay: e.isAllDay,
        }));

        set({ events, isLoading: false });
      } else {
        set({ events: [], isLoading: false });
      }
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  // ============ NOTIFICATION ACTIONS ============
  fetchNotifications: async (userId: number) => {
    set({ isLoading: true, error: null });
    try {
      const response = await dataService.notifications.getNotifications(userId);
      if (response.success && response.data) {
        const notifications = (response.data || []).map((n: any) => ({
          id: n.id,
          title: n.title || 'Notification',
          message: n.message,
          type: n.type,
          isRead: n.isRead,
          createdAt: n.createdAt,
        }));

        const unreadCount = notifications.filter((n: Notification) => !n.isRead).length;

        set({ notifications, unreadCount, isLoading: false });
      } else {
        set({ notifications: [], unreadCount: 0, isLoading: false });
      }
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  markNotificationRead: async (notificationId: number) => {
    try {
      await dataService.notifications.markAsRead(notificationId);
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === notificationId ? { ...n, isRead: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (error: any) {
      console.error('Failed to mark notification as read:', error);
    }
  },

  // ============ TRANSPORT ACTIONS ============
  fetchTransport: async (studentId: number) => {
    set({ isLoading: true, error: null });
    try {
      const response = await dataService.transport.getStudentTransport(studentId);
      if (response.success && response.data) {
        const data = Array.isArray(response.data) ? response.data[0] : response.data;
        if (data) {
          const transportInfo: TransportInfo = {
            routeName: data.route?.name || 'Unknown Route',
            vehicleNumber: data.vehicle?.vehicleNumber || 'N/A',
            driverName: data.vehicle?.driverName || 'N/A',
            driverPhone: data.vehicle?.driverPhone || 'N/A',
            pickupTime: data.pickupTime || 'N/A',
            stopName: data.stopName || 'N/A',
          };
          set({ transportInfo, isLoading: false });
        } else {
          set({ transportInfo: null, isLoading: false });
        }
      } else {
        set({ transportInfo: null, isLoading: false });
      }
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  // ============ TIMETABLE ACTIONS ============
  fetchTimetable: async (studentId: number) => {
    set({ isLoading: true, error: null });
    try {
      const response = await dataService.timetable.getStudentTimetable(studentId);
      if (response.success && response.data) {
        const timetable = (response.data || []).map((slot: any) => ({
          id: slot.id,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
          subject: slot.subject?.name || 'Unknown',
          teacher: slot.teacher?.name,
          room: slot.roomNumber,
        }));

        set({ timetable, isLoading: false });
      } else {
        set({ timetable: [], isLoading: false });
      }
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  // ============ EXAM ACTIONS ============
  fetchExamResults: async (studentId: number) => {
    set({ isLoading: true, error: null });
    try {
      const response = await dataService.exams.getStudentResults(studentId);
      if (response.success && response.data) {
        const examResults = (response.data || []).map((r: any) => ({
          id: r.id,
          examName: r.exam?.name || 'Exam',
          subject: r.subject?.name || 'Unknown',
          score: r.score,
          maxScore: r.exam?.totalMarks || 100,
          grade: r.grade,
          remarks: r.remarks,
        }));

        set({ examResults, isLoading: false });
      } else {
        set({ examResults: [], isLoading: false });
      }
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  // ============ GENERAL ACTIONS ============
  clearError: () => {
    set({ error: null });
  },

  resetData: () => {
    set(initialState);
  },
}));

export default useDataStore;
