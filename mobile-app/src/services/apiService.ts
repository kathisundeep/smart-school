/**
 * API Service - Real backend client for the Smart School mobile app.
 * Communicates with the backend at http://localhost:4000/api.
 * All features hit real database endpoints - no mock fallback.
 */

import { Platform } from 'react-native';
import { UserRole } from '@/types/config';

// Android emulator needs 10.0.2.2 to reach host localhost
const API_BASE = Platform.OS === 'android'
  ? 'http://10.0.2.2:4000/api'
  : 'http://localhost:4000/api';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const authHeaders = (token: string, tenantCode?: string): Record<string, string> => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}`,
  ...(tenantCode ? { 'x-tenant-code': tenantCode } : {}),
});

function normalizeRole(backendRole: string): UserRole {
  const map: Record<string, UserRole> = {
    superadmin: 'super_admin',
    super_admin: 'super_admin',
    admin: 'admin',
    principal: 'principal',
    management: 'management',
    teacher: 'teacher',
    student: 'student',
    parent: 'parent',
    vendor: 'vendor',
    transport: 'transport',
    staff: 'admin',
  };
  return map[backendRole.toLowerCase()] || 'student';
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface LoginResponse {
  success: boolean;
  data?: {
    user: {
      id: number | string;
      email: string;
      name: string;
      role: UserRole;
      profilePicture?: string;
      school?: { id: number; name: string } | null;
      profile?: any;
    };
    accessToken: string;
    refreshToken?: string;
    tenant?: { id: number; code: string; name: string };
  };
  error?: string;
}

// ---------------------------------------------------------------------------
// API Service
// ---------------------------------------------------------------------------

class ApiService {

  // ======================== AUTH ========================

  async login(email: string, password: string, tenantCode?: string): Promise<LoginResponse | null> {
    const isSuperAdmin = !tenantCode || email.toLowerCase().includes('superadmin');
    const endpoint = isSuperAdmin
      ? `${API_BASE}/auth/superadmin/login`
      : `${API_BASE}/auth/login`;

    const body = isSuperAdmin
      ? { username: email, password }
      : { tenantCode, username: email, password };

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.message || 'Login failed');
      }

      if (isSuperAdmin) {
        return {
          success: true,
          data: {
            user: {
              id: json.user.id,
              email: json.user.email,
              name: json.user.name,
              role: normalizeRole(json.user.role),
              profilePicture: json.user.profilePicture,
            },
            accessToken: json.token,
            refreshToken: json.refreshToken || json.token,
            tenant: undefined,
          },
        };
      }

      return {
        success: true,
        data: {
          user: {
            id: json.user.id,
            email: json.user.email,
            name: json.user.name,
            role: normalizeRole(json.user.role),
            profilePicture: json.user.profilePicture,
            school: json.user.school,
            profile: json.user.profile,
          },
          accessToken: json.token,
          refreshToken: json.refreshToken,
          tenant: json.tenant,
        },
      };
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message?.includes('Network request failed')) {
        console.log('[apiService] Backend unreachable for login');
        return null;
      }
      throw err;
    }
  }

  async logout(token: string, tenantCode?: string): Promise<boolean> {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: authHeaders(token, tenantCode),
      });
      return true;
    } catch {
      return false;
    }
  }

  // ======================== STUDENTS ========================

  async getStudents(token: string, tenantCode: string) {
    return this._get('/students', token, tenantCode);
  }

  async getStudentDetails(token: string, tenantCode: string, studentId: string | number) {
    return this._get(`/students/${studentId}`, token, tenantCode);
  }

  // ======================== STAFF / TEACHERS ========================

  async getStaff(token: string, tenantCode: string) {
    return this._get('/staff', token, tenantCode);
  }

  async getClasses(token: string, tenantCode: string) {
    return this._get('/academic/classes', token, tenantCode);
  }

  // ======================== ATTENDANCE ========================

  async getAttendance(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/attendance${qs}`, token, tenantCode);
  }

  async getAttendanceSessions(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/attendance/sessions${qs}`, token, tenantCode);
  }

  async getClassAttendance(token: string, tenantCode: string, classId: number | string, date: string) {
    return this._get(`/attendance/sessions?classId=${classId}&date=${date}`, token, tenantCode);
  }

  async markAttendance(token: string, tenantCode: string, data: { classId: number; date: string; records?: any[] }) {
    return this._post('/attendance/sessions', token, tenantCode, data);
  }

  async updateAttendance(token: string, tenantCode: string, sessionId: number, records: any[]) {
    return this._put(`/attendance/sessions/${sessionId}/bulk-update`, token, tenantCode, { records });
  }

  async getStudentAttendanceReport(token: string, tenantCode: string, studentId: number, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/attendance/students/${studentId}/report${qs}`, token, tenantCode);
  }

  // ======================== EVENTS ========================

  async getEvents(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/events${qs}`, token, tenantCode);
  }

  // ======================== NOTIFICATIONS ========================

  async getNotifications(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/notifications${qs}`, token, tenantCode);
  }

  async markNotificationRead(token: string, tenantCode: string, notificationId: number) {
    return this._put(`/notifications/${notificationId}/read`, token, tenantCode, {});
  }

  async markAllNotificationsRead(token: string, tenantCode: string) {
    return this._put('/notifications/mark-all-read', token, tenantCode, {});
  }

  // ======================== FEES & PAYMENTS ========================

  async getFees(token: string, tenantCode: string) {
    return this._get('/fees/categories', token, tenantCode);
  }

  async getFeeStructures(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/fees/structures${qs}`, token, tenantCode);
  }

  async initiatePayment(token: string, tenantCode: string, data: { feeStructureIds?: number[]; paymentMethod: string; amount: number; studentId?: number }) {
    return this._post('/payments/initiate', token, tenantCode, data);
  }

  async getPaymentHistory(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/payments/history${qs}`, token, tenantCode);
  }

  // ======================== HOMEWORK / ASSIGNMENTS ========================

  async getHomework(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/homework${qs}`, token, tenantCode);
  }

  async getHomeworkById(token: string, tenantCode: string, id: number) {
    return this._get(`/homework/${id}`, token, tenantCode);
  }

  async createHomework(token: string, tenantCode: string, data: any) {
    return this._post('/homework', token, tenantCode, data);
  }

  async submitHomework(token: string, tenantCode: string, homeworkId: number, data: { content: string }) {
    return this._post(`/homework/${homeworkId}/submit`, token, tenantCode, data);
  }

  async gradeHomework(token: string, tenantCode: string, homeworkId: number, submissionId: number, data: { score: string; feedback: string }) {
    return this._post(`/homework/${homeworkId}/submissions/${submissionId}/grade`, token, tenantCode, data);
  }

  async getHomeworkStatistics(token: string, tenantCode: string, homeworkId: number) {
    return this._get(`/homework/${homeworkId}/statistics`, token, tenantCode);
  }

  // ======================== EXAMS ========================

  async getExams(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/exams${qs}`, token, tenantCode);
  }

  async getExamById(token: string, tenantCode: string, id: number) {
    return this._get(`/exams/${id}`, token, tenantCode);
  }

  async createExam(token: string, tenantCode: string, data: any) {
    return this._post('/exams', token, tenantCode, data);
  }

  async updateExam(token: string, tenantCode: string, id: number, data: any) {
    return this._put(`/exams/${id}`, token, tenantCode, data);
  }

  async deleteExam(token: string, tenantCode: string, id: number) {
    return this._delete(`/exams/${id}`, token, tenantCode);
  }

  async saveExamResults(token: string, tenantCode: string, examId: number, results: any[]) {
    return this._post(`/exams/${examId}/results`, token, tenantCode, { results });
  }

  async getStudentExamResults(token: string, tenantCode: string, examId: number, studentId: number) {
    return this._get(`/exams/${examId}/results/student/${studentId}`, token, tenantCode);
  }

  async getExamAnalytics(token: string, tenantCode: string, examId: number) {
    return this._get(`/exams/${examId}/analytics`, token, tenantCode);
  }

  // ======================== TIMETABLE ========================

  async getTimetable(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/timetable${qs}`, token, tenantCode);
  }

  // ======================== LEAVES ========================

  async getLeaves(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/leaves${qs}`, token, tenantCode);
  }

  async submitLeave(token: string, tenantCode: string, data: { leaveType: string; startDate: string; endDate: string; reason: string }) {
    return this._post('/leaves', token, tenantCode, data);
  }

  // ======================== TRANSPORT ========================

  async getTransportRoutes(token: string, tenantCode: string) {
    return this._get('/transport/routes', token, tenantCode);
  }

  // ======================== SUPPORT TICKETS ========================

  async getSupportTickets(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/support-tickets${qs}`, token, tenantCode);
  }

  async getSupportTicketById(token: string, tenantCode: string, id: number) {
    return this._get(`/support-tickets/${id}`, token, tenantCode);
  }

  async createSupportTicket(token: string, tenantCode: string, data: { subject: string; description: string; category: string; priority?: string }) {
    return this._post('/support-tickets', token, tenantCode, data);
  }

  async addTicketReply(token: string, tenantCode: string, ticketId: number, message: string) {
    return this._post(`/support-tickets/${ticketId}/messages`, token, tenantCode, { message });
  }

  // ======================== APPOINTMENTS ========================

  async getAppointmentStaff(token: string, tenantCode: string) {
    return this._get('/appointments/staff', token, tenantCode);
  }

  async getAvailableSlots(token: string, tenantCode: string, staffId: number, date: string) {
    return this._get(`/appointments/slots?staffId=${staffId}&date=${date}`, token, tenantCode);
  }

  async getAppointments(token: string, tenantCode: string) {
    return this._get('/appointments', token, tenantCode);
  }

  async bookAppointment(token: string, tenantCode: string, data: { staffId: number; date: string; time: string; purpose: string; notes?: string }) {
    return this._post('/appointments', token, tenantCode, data);
  }

  async cancelAppointment(token: string, tenantCode: string, id: number) {
    return this._put(`/appointments/${id}/cancel`, token, tenantCode, {});
  }

  // ======================== ANNOUNCEMENTS ========================

  async getAnnouncements(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/announcements${qs}`, token, tenantCode);
  }

  async getTeacherAnnouncements(token: string, tenantCode: string, teacherId: number) {
    return this._get(`/announcements/teacher/${teacherId}`, token, tenantCode);
  }

  async createAnnouncement(token: string, tenantCode: string, data: { title: string; content: string; targetAudience: string; classFilter?: string; scheduledFor?: string }) {
    return this._post('/announcements', token, tenantCode, data);
  }

  async updateAnnouncement(token: string, tenantCode: string, id: number, data: any) {
    return this._put(`/announcements/${id}`, token, tenantCode, data);
  }

  async deleteAnnouncement(token: string, tenantCode: string, id: number) {
    return this._delete(`/announcements/${id}`, token, tenantCode);
  }

  // ======================== DIGITAL CONTENT ========================

  async getDigitalContent(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/digital-content${qs}`, token, tenantCode);
  }

  // ======================== DISCIPLINE ========================

  async getDisciplineRecords(token: string, tenantCode: string, params?: Record<string, string>) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return this._get(`/discipline${qs}`, token, tenantCode);
  }

  // ======================== DASHBOARD ========================

  async getStudentDashboardStats(token: string, tenantCode: string) {
    return this._get('/dashboard/student', token, tenantCode);
  }

  async getTeacherDashboardStats(token: string, tenantCode: string) {
    return this._get('/dashboard/teacher', token, tenantCode);
  }

  // ======================== MESSAGES ========================

  async getConversations(token: string, tenantCode: string) {
    return this._get('/messages/conversations', token, tenantCode);
  }

  async getMessagesWithUser(token: string, tenantCode: string, userId: number) {
    return this._get(`/messages/with/${userId}`, token, tenantCode);
  }

  async sendMessage(token: string, tenantCode: string, data: { recipientId: number; message: string; subject?: string }) {
    return this._post('/messages/send', token, tenantCode, data);
  }

  async getTeachersForStudent(token: string, tenantCode: string, studentId: number | string) {
    return this._get(`/messages/teachers/${studentId}`, token, tenantCode);
  }

  // ======================== INTERNAL HELPERS ========================

  private async _get(path: string, token: string, tenantCode?: string): Promise<any | null> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const res = await fetch(`${API_BASE}${path}`, {
        method: 'GET',
        headers: authHeaders(token, tenantCode),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        console.warn(`[apiService] GET ${path} returned ${res.status}`);
        return null;
      }

      return await res.json();
    } catch (err) {
      console.warn(`[apiService] GET ${path} failed:`, err);
      return null;
    }
  }

  private async _post(path: string, token: string, tenantCode: string | undefined, body: any): Promise<any | null> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const res = await fetch(`${API_BASE}${path}`, {
        method: 'POST',
        headers: authHeaders(token, tenantCode),
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.warn(`[apiService] POST ${path} returned ${res.status}`, err);
        return { success: false, error: err.error || 'Request failed' };
      }

      return await res.json();
    } catch (err) {
      console.warn(`[apiService] POST ${path} failed:`, err);
      return null;
    }
  }

  private async _put(path: string, token: string, tenantCode: string | undefined, body: any): Promise<any | null> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const res = await fetch(`${API_BASE}${path}`, {
        method: 'PUT',
        headers: authHeaders(token, tenantCode),
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.warn(`[apiService] PUT ${path} returned ${res.status}`, err);
        return { success: false, error: err.error || 'Request failed' };
      }

      return await res.json();
    } catch (err) {
      console.warn(`[apiService] PUT ${path} failed:`, err);
      return null;
    }
  }

  private async _delete(path: string, token: string, tenantCode?: string): Promise<any | null> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const res = await fetch(`${API_BASE}${path}`, {
        method: 'DELETE',
        headers: authHeaders(token, tenantCode),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        console.warn(`[apiService] DELETE ${path} returned ${res.status}`);
        return { success: false };
      }

      return await res.json();
    } catch (err) {
      console.warn(`[apiService] DELETE ${path} failed:`, err);
      return null;
    }
  }
}

export const apiService = new ApiService();
