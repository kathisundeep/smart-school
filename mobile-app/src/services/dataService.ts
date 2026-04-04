/**
 * DATA SERVICE
 * Connects to the Smart School backend API
 */

import { Platform } from 'react-native';

// API Configuration
const getBaseURL = () => {
  if (__DEV__) {
    // For development - connect to local backend
    return Platform.OS === 'android'
      ? 'http://10.0.2.2:4000/api'  // Android emulator
      : 'http://localhost:4000/api'; // iOS simulator
  }
  return 'https://api.smartschool.com/api';
};

const BASE_URL = getBaseURL();

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Auth token storage (simple in-memory for now)
let authToken: string | null = null;

export const setAuthToken = (token: string | null) => {
  authToken = token;
};

// Generic API request function
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || data.error || 'Request failed',
      };
    }

    return {
      success: true,
      data: data.data || data,
    };
  } catch (error: any) {
    console.error('API Request Error:', error);
    return {
      success: false,
      error: error.message || 'Network error',
    };
  }
}

// ============ AUTH ============
export const authService = {
  async login(email: string, password: string) {
    const response = await apiRequest<any>('/auth/login-legacy', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (response.success && response.data?.token) {
      setAuthToken(response.data.token);
    }

    return response;
  },

  logout() {
    setAuthToken(null);
  },
};

// ============ DASHBOARD ============
export const dashboardService = {
  async getStats() {
    return apiRequest<any>('/dashboard/stats');
  },

  async getStudentDashboard(studentId: number) {
    return apiRequest<any>(`/students/${studentId}`);
  },
};

// ============ ATTENDANCE ============
export const attendanceService = {
  async getStudentAttendance(studentId: number, startDate?: string, endDate?: string) {
    let endpoint = `/attendance/students/${studentId}/report`;
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (params.toString()) endpoint += `?${params.toString()}`;

    return apiRequest<any>(endpoint);
  },

  async getAttendanceSessions(classId: number) {
    return apiRequest<any>(`/attendance/sessions?classId=${classId}`);
  },

  async getAttendanceSummary(studentId: number) {
    return apiRequest<any>(`/attendance/students/${studentId}/report`);
  },
};

// ============ FEES ============
export const feesService = {
  async getStudentFees(studentId: number) {
    return apiRequest<any>(`/fees/students/${studentId}/summary`);
  },

  async getFeeCategories() {
    return apiRequest<any[]>('/fees/categories');
  },

  async getFeeStructures(classId?: number) {
    let endpoint = '/fees/structures';
    if (classId) endpoint += `?classId=${classId}`;
    return apiRequest<any[]>(endpoint);
  },

  async getPaymentHistory(studentId: number) {
    return apiRequest<any[]>(`/fees/students/${studentId}/payments`);
  },

  async makePayment(paymentData: any) {
    return apiRequest<any>('/fees/payments', {
      method: 'POST',
      body: JSON.stringify(paymentData),
    });
  },
};

// ============ HOMEWORK ============
export const homeworkService = {
  async getHomework(classId?: number) {
    let endpoint = '/homework';
    if (classId) endpoint += `?classId=${classId}`;
    return apiRequest<any[]>(endpoint);
  },

  async getHomeworkById(homeworkId: number) {
    return apiRequest<any>(`/homework/${homeworkId}`);
  },

  async getHomeworkSubmissions(homeworkId: number) {
    return apiRequest<any[]>(`/homework/${homeworkId}/submissions`);
  },

  async submitHomework(homeworkId: number, submission: any) {
    return apiRequest<any>(`/homework/${homeworkId}/submissions`, {
      method: 'POST',
      body: JSON.stringify(submission),
    });
  },
};

// ============ EVENTS ============
export const eventsService = {
  async getEvents(params?: { startDate?: string; endDate?: string; type?: string }) {
    let endpoint = '/events';
    const searchParams = new URLSearchParams();
    if (params?.startDate) searchParams.append('startDate', params.startDate);
    if (params?.endDate) searchParams.append('endDate', params.endDate);
    if (params?.type) searchParams.append('type', params.type);
    if (searchParams.toString()) endpoint += `?${searchParams.toString()}`;

    return apiRequest<any[]>(endpoint);
  },

  async getEventById(eventId: number) {
    return apiRequest<any>(`/events/${eventId}`);
  },

  async rsvpEvent(eventId: number, status: string) {
    return apiRequest<any>(`/events/${eventId}/rsvp`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  },
};

// ============ NOTIFICATIONS ============
export const notificationsService = {
  async getNotifications(userId?: number) {
    let endpoint = '/notifications';
    if (userId) endpoint += `?userId=${userId}`;
    return apiRequest<any[]>(endpoint);
  },

  async markAsRead(notificationId: number) {
    return apiRequest<any>(`/notifications/${notificationId}/read`, {
      method: 'PUT',
    });
  },

  async markAllAsRead(userId: number) {
    return apiRequest<any>(`/notifications/mark-all-read?userId=${userId}`, {
      method: 'PUT',
    });
  },
};

// ============ TRANSPORT ============
export const transportService = {
  async getRoutes() {
    return apiRequest<any[]>('/transport/routes');
  },

  async getRouteById(routeId: number) {
    return apiRequest<any>(`/transport/routes/${routeId}`);
  },

  async getStudentTransport(studentId: number) {
    return apiRequest<any>(`/transport/assignments?studentId=${studentId}`);
  },

  async getVehicles() {
    return apiRequest<any[]>('/transport/vehicles');
  },
};

// ============ TIMETABLE ============
export const timetableService = {
  async getStudentTimetable(studentId: number) {
    return apiRequest<any[]>(`/timetable/students/${studentId}`);
  },

  async getClassTimetable(classId: number) {
    return apiRequest<any[]>(`/timetable?classId=${classId}`);
  },
};

// ============ EXAMS ============
export const examsService = {
  async getExams(classId?: number) {
    let endpoint = '/exams';
    if (classId) endpoint += `?classId=${classId}`;
    return apiRequest<any[]>(endpoint);
  },

  async getExamResults(examId: number, studentId?: number) {
    let endpoint = `/exams/${examId}/results`;
    if (studentId) endpoint += `?studentId=${studentId}`;
    return apiRequest<any[]>(endpoint);
  },

  async getStudentResults(studentId: number) {
    return apiRequest<any[]>(`/exams/students/${studentId}/results`);
  },
};

// ============ LIBRARY ============
export const libraryService = {
  async getBooks(params?: { category?: string; search?: string }) {
    let endpoint = '/library/books';
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.append('category', params.category);
    if (params?.search) searchParams.append('search', params.search);
    if (searchParams.toString()) endpoint += `?${searchParams.toString()}`;

    return apiRequest<any[]>(endpoint);
  },

  async getBorrowedBooks(userId: number) {
    return apiRequest<any[]>(`/library/borrow?borrowerId=${userId}`);
  },

  async borrowBook(bookId: number, userId: number) {
    return apiRequest<any>('/library/borrow', {
      method: 'POST',
      body: JSON.stringify({ bookId, borrowerId: userId }),
    });
  },

  async returnBook(borrowId: number) {
    return apiRequest<any>(`/library/borrow/${borrowId}/return`, {
      method: 'PUT',
    });
  },
};

// ============ STUDENTS (for parent to see children) ============
export const studentsService = {
  async getStudentsByParent(parentId: number) {
    return apiRequest<any[]>(`/parent/${parentId}/students`);
  },

  async getStudentProfile(studentId: number) {
    return apiRequest<any>(`/students/${studentId}`);
  },

  async getStudentDetails(studentId: number) {
    // Get comprehensive student details including attendance, fees, etc.
    return apiRequest<any>(`/students/${studentId}`);
  },
};

// ============ PROFILE ============
export const profileService = {
  async getProfile(userId: number) {
    return apiRequest<any>(`/users/me`);
  },

  async updateProfile(userId: number, data: any) {
    return apiRequest<any>(`/users/me`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};

// ============ CLASSES ============
export const classesService = {
  async getClasses() {
    return apiRequest<any[]>('/classes');
  },

  async getClassById(classId: number) {
    return apiRequest<any>(`/classes/${classId}`);
  },
};

// Export all services
export default {
  auth: authService,
  dashboard: dashboardService,
  attendance: attendanceService,
  fees: feesService,
  homework: homeworkService,
  events: eventsService,
  notifications: notificationsService,
  transport: transportService,
  timetable: timetableService,
  exams: examsService,
  library: libraryService,
  students: studentsService,
  profile: profileService,
  classes: classesService,
};
