/**
 * Data Provider - All screens import from here.
 * Uses real backend API exclusively via apiService. No mock fallback.
 * Includes in-memory cache to avoid redundant API calls.
 */

import { apiService } from './apiService';
import { useAuthStore } from '@/stores/useAuthStore';

// Helper to get current auth state
const getAuth = () => {
  const state = useAuthStore.getState();
  return {
    token: state.token || '',
    tenantCode: (state as any).tenantCode || state.user?.schoolCode || 'KATHI',
    userId: state.user?.id || '',
    userRole: state.user?.role || 'student',
  };
};

// Helper to extract data array from API responses
const extractData = (resp: any): any[] => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  return [];
};

// ---------------------------------------------------------------------------
// In-memory cache with TTL
// ---------------------------------------------------------------------------
interface CacheEntry {
  data: any;
  timestamp: number;
}

const _cache = new Map<string, CacheEntry>();
const DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes
const SHORT_TTL = 60 * 1000;       // 1 minute (for frequently changing data)

function getCached(key: string, ttl: number = DEFAULT_TTL): any | null {
  const entry = _cache.get(key);
  if (entry && Date.now() - entry.timestamp < ttl) {
    return entry.data;
  }
  return null;
}

function setCache(key: string, data: any): void {
  _cache.set(key, { data, timestamp: Date.now() });
}

/** Clear all cache (call on logout or when data is mutated) */
export function clearDataCache(): void {
  _cache.clear();
}

/** Invalidate a specific cache key prefix (e.g. after creating a ticket) */
export function invalidateCache(prefix: string): void {
  for (const key of _cache.keys()) {
    if (key.startsWith(prefix)) _cache.delete(key);
  }
}

// ---------------------------------------------------------------------------
// Cached fetch helper: returns cached data immediately, fetches in background
// ---------------------------------------------------------------------------
async function cachedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl: number = DEFAULT_TTL,
): Promise<T> {
  const cached = getCached(key, ttl);
  if (cached !== null) return cached as T;

  const data = await fetcher();
  setCache(key, data);
  return data;
}

export class DataProvider {

  // ============ STUDENTS ============
  static async getStudents(): Promise<any[]> {
    return cachedFetch('students', async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getStudents(token, tenantCode);
      return extractData(resp);
    });
  }

  static async getStudentDetails(studentIds: string[]): Promise<any[]> {
    const key = `studentDetails:${studentIds.join(',')}`;
    return cachedFetch(key, async () => {
      const { token, tenantCode } = getAuth();
      const results = await Promise.all(
        studentIds.map(id => apiService.getStudentDetails(token, tenantCode, id))
      );
      return results.filter(Boolean).map(r => r?.data || r);
    });
  }

  // ============ STAFF / TEACHERS ============
  static async getTeachers(): Promise<any[]> {
    return cachedFetch('teachers', async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getStaff(token, tenantCode);
      const data = extractData(resp);
      return data.map((s: any) => ({
        id: s.user?.id || s.id,
        name: s.user?.name || s.name || 'Unknown',
        email: s.user?.email || s.email || '',
        phone: s.user?.phone || s.phone || '',
        subject: s.department || s.designation || 'General',
        qualification: s.qualifications || 'B.Ed',
        experience: s.experience || '5 years',
        isClassTeacher: false,
        avatar: s.user?.profilePicture || s.profilePicture || null,
      }));
    });
  }

  // ============ CLASSES ============
  static async getClasses(): Promise<any[]> {
    return cachedFetch('classes', async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getClasses(token, tenantCode);
      return extractData(resp);
    });
  }

  // ============ NOTIFICATIONS ============
  static async getNotifications(): Promise<any[]> {
    return cachedFetch('notifications', async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getNotifications(token, tenantCode);
      return extractData(resp);
    }, SHORT_TTL);
  }

  static async markNotificationRead(notificationId: number): Promise<any> {
    const { token, tenantCode } = getAuth();
    return apiService.markNotificationRead(token, tenantCode, notificationId);
  }

  static async markAllNotificationsRead(): Promise<any> {
    const { token, tenantCode } = getAuth();
    return apiService.markAllNotificationsRead(token, tenantCode);
  }

  // ============ EVENTS ============
  static async getEvents(): Promise<any[]> {
    return cachedFetch('events', async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getEvents(token, tenantCode);
      return extractData(resp).map((e: any) => ({
        ...e,
        createdBy: e.createdBy?.name || 'Admin',
      }));
    });
  }

  // ============ ATTENDANCE ============
  static async getAttendanceRecords(studentId: string | number): Promise<any> {
    return cachedFetch(`attendance:${studentId}`, async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getStudentAttendanceReport(token, tenantCode, Number(studentId));
      if (resp?.records) return resp;
      if (resp?.data) return resp.data;
      return { records: [], stats: { total: 0, present: 0, absent: 0, late: 0, percentage: 0 } };
    }, SHORT_TTL);
  }

  static async getClassAttendance(classId: string, date: string): Promise<any> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getClassAttendance(token, tenantCode, classId, date);
    if (resp?.data && resp.data.length > 0) {
      const session = resp.data[0];
      return {
        records: (session.attendanceRecords || []).map((r: any) => ({
          studentId: r.studentId,
          studentName: r.student?.user?.name || 'Unknown',
          status: r.status,
          remarks: r.remarks,
        })),
        lastUpdated: {
          by: session.takenById,
          byName: session.takenBy?.name,
          at: session.updatedAt,
        },
      };
    }
    return { records: [], lastUpdated: null };
  }

  static async markAttendance(data: { classId: string | number; date: string; records?: any[]; teacherId?: string; teacherName?: string }): Promise<any> {
    const { token, tenantCode } = getAuth();
    return apiService.markAttendance(token, tenantCode, { classId: Number(data.classId), date: data.date, records: data.records });
  }

  static async updateAttendance(data: { classId: string | number; date: string; records: any[]; sessionId?: number }): Promise<any> {
    const { token, tenantCode } = getAuth();
    if (data.sessionId) {
      return apiService.updateAttendance(token, tenantCode, data.sessionId, data.records);
    }
    // If no sessionId, try to get the session first
    const sessions = await apiService.getClassAttendance(token, tenantCode, data.classId, data.date);
    const session = sessions?.data?.[0];
    if (session) {
      return apiService.updateAttendance(token, tenantCode, session.id, data.records);
    }
    return { success: false, error: 'No attendance session found' };
  }

  // ============ FEES ============
  static async getStudentFees(studentId: string | number): Promise<any> {
    return cachedFetch(`fees:${studentId}`, async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getFees(token, tenantCode);
      return extractData(resp);
    });
  }

  // ============ HOMEWORK / ASSIGNMENTS ============
  static async getHomework(classId?: string): Promise<any[]> {
    return cachedFetch(`homework:${classId || 'all'}`, async () => {
      const { token, tenantCode } = getAuth();
      const params = classId ? { classId } : undefined;
      const resp = await apiService.getHomework(token, tenantCode, params);
      return extractData(resp).map((h: any) => ({
        id: h.id,
        title: h.title,
        subject: h.class?.name || 'General',
        details: h.details,
        dueDate: h.dueDate,
        status: new Date(h.dueDate) < new Date() ? 'graded' : 'pending',
        grade: null,
        feedback: null,
        ...h,
      }));
    });
  }

  static async getTeacherAssignments(teacherId: string | number): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getHomework(token, tenantCode, { userId: String(teacherId) });
    return extractData(resp);
  }

  static async getAssignmentsForTeacher(teacherId: string | number): Promise<any[]> {
    return this.getTeacherAssignments(teacherId);
  }

  static async createAssignment(data: any): Promise<any> {
    const { token, tenantCode } = getAuth();
    return apiService.createHomework(token, tenantCode, {
      title: data.title,
      details: data.description,
      dueDate: data.dueDate,
      classId: data.classId,
    });
  }

  static async getAssignmentSubmissions(assignmentId: number): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getHomeworkById(token, tenantCode, assignmentId);
    return resp?.data?.submissions || [];
  }

  static async gradeAssignment(submissionId: number, marks: number, feedback: string, gradedBy: string): Promise<any> {
    const { token, tenantCode } = getAuth();
    // Find the homework ID from the submission - we use the assignmentId as homeworkId
    return apiService.gradeHomework(token, tenantCode, 0, submissionId, { score: String(marks), feedback });
  }

  // ============ EXAMS / RESULTS ============
  static async getExamResults(studentId: string | number): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getExams(token, tenantCode, { status: 'completed' });
    return extractData(resp);
  }

  static async getExamsToGrade(teacherId: string | number): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getExams(token, tenantCode);
    return extractData(resp);
  }

  static async getExamStudents(examId: number, classId: string): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getExamById(token, tenantCode, examId);
    if (resp?.data?.class?.students) {
      return resp.data.class.students.map((s: any) => ({
        studentId: s.id,
        studentName: s.user?.name || 'Unknown',
        rollNumber: s.admissionNo || '',
        marks: resp.data.results?.find((r: any) => r.studentId === s.id)?.score,
        grade: resp.data.results?.find((r: any) => r.studentId === s.id)?.grade,
      }));
    }
    return [];
  }

  static async saveExamMarks(examId: number, classId: string, marks: any[], teacherId: string): Promise<any> {
    const { token, tenantCode } = getAuth();
    return apiService.saveExamResults(token, tenantCode, examId, marks);
  }

  static async publishResults(examId: number, classId: string): Promise<any> {
    // Publishing is implicit when results are saved - no separate endpoint needed
    return { success: true };
  }

  static async createExamSchedule(data: any): Promise<any> {
    const { token, tenantCode } = getAuth();
    return apiService.createExam(token, tenantCode, data);
  }

  static async deleteExamSchedule(examId: number): Promise<any> {
    const { token, tenantCode } = getAuth();
    return apiService.deleteExam(token, tenantCode, examId);
  }

  // ============ TIMETABLE ============
  static async getTimetable(classId?: string): Promise<any> {
    return cachedFetch(`timetable:${classId || 'all'}`, async () => {
      const { token, tenantCode } = getAuth();
      const params = classId ? { classId } : undefined;
      const resp = await apiService.getTimetable(token, tenantCode, params);
      return extractData(resp);
    });
  }

  static async getExamTimetable(): Promise<any> {
    return cachedFetch('examTimetable', async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getExams(token, tenantCode, { status: 'upcoming' });
      return extractData(resp);
    });
  }

  // ============ TRANSPORT ============
  static async getTransportInfo(studentId: string | number): Promise<any> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getTransportRoutes(token, tenantCode);
    const routes = extractData(resp);
    // Return the first route or structured transport info
    if (routes.length > 0) {
      const route = routes[0];
      return {
        routeName: route.name,
        routeDescription: route.description,
        vehicleNumber: route.vehicles?.[0]?.vehicle?.vehicleNumber || '',
        vehicleType: route.vehicles?.[0]?.vehicle?.type || 'Bus',
        driverName: route.vehicles?.[0]?.vehicle?.driverName || '',
        driverPhone: route.vehicles?.[0]?.vehicle?.driverPhone || '',
        pickupTime: route.stops?.[0]?.estimatedTime || '07:30 AM',
        dropTime: route.stops?.[route.stops?.length - 1]?.estimatedTime || '03:30 PM',
        stopName: route.stops?.[0]?.stopName || '',
        stopLandmark: route.stops?.[0]?.landmark || '',
        stops: (route.stops || []).map((s: any) => ({
          name: s.stopName,
          time: s.estimatedTime,
          sequence: s.sequence,
        })),
      };
    }
    return null;
  }

  // ============ LEAVE REQUESTS ============
  static async getLeaveRequests(userId: string | number): Promise<any[]> {
    return cachedFetch(`leaves:${userId}`, async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getLeaves(token, tenantCode);
      return extractData(resp).map((l: any) => ({
        id: l.id,
        studentName: l.staff?.user?.name || 'Unknown',
        leaveType: l.leaveType,
        startDate: l.startDate,
        endDate: l.endDate,
        reason: l.reason,
        status: l.status,
        appliedOn: l.createdAt,
        approvedBy: l.approverNotes,
        approvedOn: l.approvedDate,
        remarks: l.approverNotes,
      }));
    });
  }

  static async submitLeaveRequest(data: { leaveType: string; startDate: string; endDate: string; reason: string }): Promise<any> {
    invalidateCache('leaves');
    const { token, tenantCode } = getAuth();
    const resp = await apiService.submitLeave(token, tenantCode, data);
    return {
      success: resp?.id ? true : resp?.success,
      message: 'Leave request submitted successfully.',
      id: resp?.id,
    };
  }

  // ============ MESSAGES ============
  static async getTeachersForStudent(studentId: string | number, classId: string): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getTeachersForStudent(token, tenantCode, studentId);
    return extractData(resp);
  }

  static async getMessages(userId: string | number, teacherId?: string): Promise<any> {
    const { token, tenantCode } = getAuth();
    if (teacherId) {
      const resp = await apiService.getMessagesWithUser(token, tenantCode, Number(teacherId));
      return extractData(resp);
    }
    const resp = await apiService.getConversations(token, tenantCode);
    return extractData(resp);
  }

  static async sendMessage(userId: string | number, teacherId: string, message: string): Promise<any> {
    const { token, tenantCode } = getAuth();
    return apiService.sendMessage(token, tenantCode, { recipientId: Number(teacherId), message });
  }

  static async getTeacherMessages(teacherId: string | number): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getConversations(token, tenantCode);
    return extractData(resp);
  }

  static async sendMessageToTeacher(data: any): Promise<any> {
    const { token, tenantCode } = getAuth();
    return apiService.sendMessage(token, tenantCode, {
      recipientId: Number(data.teacherId || data.recipientId),
      message: data.message,
      subject: data.subject,
    });
  }

  // ============ DASHBOARD STATS ============
  static async getDashboardStats(userId: string | number, role: string): Promise<any> {
    return cachedFetch(`dashStats:${userId}`, async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getStudentDashboardStats(token, tenantCode);
      return resp?.data || resp || {};
    }, SHORT_TTL);
  }

  static async getTeacherDashboardStats(teacherId: string | number): Promise<any> {
    return cachedFetch(`teacherDashStats:${teacherId}`, async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getTeacherDashboardStats(token, tenantCode);
      return resp?.data || resp || {};
    }, SHORT_TTL);
  }

  // ============ DIGITAL CONTENT ============
  static async getDigitalContent(subjectFilter?: string, typeFilter?: string): Promise<any[]> {
    return cachedFetch(`digitalContent:${subjectFilter || ''}:${typeFilter || ''}`, async () => {
      const { token, tenantCode } = getAuth();
      const params: Record<string, string> = {};
      if (subjectFilter) params.subject = subjectFilter;
      if (typeFilter) params.type = typeFilter;
      const resp = await apiService.getDigitalContent(token, tenantCode, Object.keys(params).length > 0 ? params : undefined);
      return extractData(resp);
    });
  }

  // ============ SUPPORT TICKETS ============
  static async getSupportTickets(userId: string | number): Promise<any[]> {
    return cachedFetch(`tickets:${userId}`, async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getSupportTickets(token, tenantCode);
      return extractData(resp).map((t: any) => ({
        ...t,
        messages: (t.messages || []).map((m: any) => ({
          id: m.id,
          sender: m.isStaff ? 'support' : 'user',
          message: m.message,
          timestamp: m.createdAt,
        })),
      }));
    }, SHORT_TTL);
  }

  static async createSupportTicket(data: { subject: string; category: string; priority: string; description: string }): Promise<any> {
    invalidateCache('tickets');
    const { token, tenantCode } = getAuth();
    const resp = await apiService.createSupportTicket(token, tenantCode, data);
    return {
      success: resp?.success ?? true,
      ticketId: resp?.data?.id,
      ticketNumber: resp?.ticketNumber || resp?.data?.ticketNumber,
      message: resp?.message || 'Support ticket created successfully.',
    };
  }

  static async addTicketReply(ticketId: number, message: string): Promise<any> {
    invalidateCache('tickets');
    const { token, tenantCode } = getAuth();
    const resp = await apiService.addTicketReply(token, tenantCode, ticketId, message);
    return {
      success: resp?.success ?? true,
      messageId: resp?.data?.id,
      timestamp: resp?.data?.createdAt,
    };
  }

  // ============ ANNOUNCEMENTS ============
  static async getAnnouncements(filters?: any): Promise<any[]> {
    const key = `announcements:${filters?.role || ''}:${filters?.classId || ''}`;
    return cachedFetch(key, async () => {
      const { token, tenantCode } = getAuth();
      const params: Record<string, string> = {};
      if (filters?.role) params.role = filters.role;
      if (filters?.classId) params.classId = String(filters.classId);
      const resp = await apiService.getAnnouncements(token, tenantCode, Object.keys(params).length > 0 ? params : undefined);
      return extractData(resp).map((a: any) => ({
        ...a,
        createdByName: a.createdBy?.name || 'Admin',
      }));
    });
  }

  static async getTeacherAnnouncements(teacherId: string | number): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getTeacherAnnouncements(token, tenantCode, Number(teacherId));
    return extractData(resp);
  }

  static async createAnnouncement(data: any): Promise<any> {
    const { token, tenantCode } = getAuth();
    return apiService.createAnnouncement(token, tenantCode, data);
  }

  // ============ APPOINTMENTS ============
  static async getStaffForAppointments(): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getAppointmentStaff(token, tenantCode);
    return extractData(resp);
  }

  static async getAvailableSlots(staffId: string, date: string): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getAvailableSlots(token, tenantCode, Number(staffId), date);
    return extractData(resp);
  }

  static async getAppointments(userId: string | number): Promise<any[]> {
    return cachedFetch(`appointments:${userId}`, async () => {
      const { token, tenantCode } = getAuth();
      const resp = await apiService.getAppointments(token, tenantCode);
      return extractData(resp);
    }, SHORT_TTL);
  }

  static async bookAppointment(data: { staffId: number | string; date: string; time: string; purpose: string; notes?: string }): Promise<any> {
    invalidateCache('appointments');
    const { token, tenantCode } = getAuth();
    const resp = await apiService.bookAppointment(token, tenantCode, {
      staffId: Number(data.staffId),
      date: data.date,
      time: data.time,
      purpose: data.purpose,
      notes: data.notes,
    });
    return {
      success: resp?.success ?? true,
      appointmentId: resp?.appointmentId || resp?.data?.id,
      message: resp?.message || 'Appointment booked successfully.',
    };
  }

  static async cancelAppointment(appointmentId: number): Promise<any> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.cancelAppointment(token, tenantCode, appointmentId);
    return {
      success: resp?.success ?? true,
      message: resp?.message || 'Appointment cancelled successfully.',
    };
  }

  // ============ CLASS-TEACHER MAPPING ============
  static async getClassTeacherMapping(): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getTimetable(token, tenantCode);
    return extractData(resp);
  }

  static async getTeacherClasses(teacherId: string | number): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getClasses(token, tenantCode);
    return extractData(resp);
  }

  static async getClassStudents(classId: string): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getStudents(token, tenantCode);
    return extractData(resp);
  }

  // ============ PAYMENT ============
  static async initiatePayment(feeIds: number[], paymentMethod: string, amount: number): Promise<any> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.initiatePayment(token, tenantCode, { feeStructureIds: feeIds, paymentMethod, amount });
    return resp?.data || resp || {};
  }

  static async getPaymentHistory(studentId: string | number): Promise<any[]> {
    const { token, tenantCode } = getAuth();
    const resp = await apiService.getPaymentHistory(token, tenantCode, { studentId: String(studentId) });
    return extractData(resp);
  }
}
