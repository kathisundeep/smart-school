import { apiClient } from '../client';
import { API_ENDPOINTS } from '../config';

export interface StudentDashboard {
  student: {
    id: number;
    firstName: string;
    lastName: string;
    rollNumber: string;
    class: string;
    section: string;
  };
  attendance: {
    present: number;
    absent: number;
    percentage: number;
  };
  homework: {
    pending: number;
    completed: number;
    overdue: number;
  };
  exams: {
    upcoming: number;
    results: number;
  };
  fees: {
    pending: number;
    paid: number;
    total: number;
  };
}

export interface Homework {
  id: number;
  subject: string;
  title: string;
  description: string;
  dueDate: string;
  status: 'pending' | 'submitted' | 'graded';
  grade?: string;
  feedback?: string;
}

export interface Attendance {
  date: string;
  status: 'present' | 'absent' | 'holiday' | 'leave';
  subject?: string;
}

export interface Exam {
  id: number;
  name: string;
  subject: string;
  date: string;
  totalMarks: number;
  obtainedMarks?: number;
  grade?: string;
  status: 'upcoming' | 'completed' | 'result_declared';
}

export interface FeeTransaction {
  id: number;
  amount: number;
  dueDate: string;
  paidDate?: string;
  status: 'pending' | 'paid' | 'overdue';
  description: string;
  receiptNumber?: string;
}

export interface Notice {
  id: number;
  title: string;
  content: string;
  date: string;
  priority: 'low' | 'medium' | 'high';
  attachments?: string[];
}

export class StudentService {
  static async getDashboard(): Promise<StudentDashboard> {
    return apiClient.get<StudentDashboard>(API_ENDPOINTS.student.dashboard);
  }

  static async getHomework(status?: string): Promise<Homework[]> {
    const params = status ? { status } : undefined;
    return apiClient.get<Homework[]>(API_ENDPOINTS.student.homework, { params });
  }

  static async submitHomework(homeworkId: number, data: any): Promise<void> {
    return apiClient.post(`${API_ENDPOINTS.student.homework}/${homeworkId}/submit`, data);
  }

  static async getAttendance(month?: string, year?: number): Promise<Attendance[]> {
    const params = { month, year };
    return apiClient.get<Attendance[]>(API_ENDPOINTS.student.attendance, { params });
  }

  static async getExams(status?: string): Promise<Exam[]> {
    const params = status ? { status } : undefined;
    return apiClient.get<Exam[]>(API_ENDPOINTS.student.exams, { params });
  }

  static async getFees(status?: string): Promise<FeeTransaction[]> {
    const params = status ? { status } : undefined;
    return apiClient.get<FeeTransaction[]>(API_ENDPOINTS.student.fees, { params });
  }

  static async getNotices(): Promise<Notice[]> {
    return apiClient.get<Notice[]>(API_ENDPOINTS.student.notices);
  }
}