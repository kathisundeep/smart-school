import { apiClient } from '../client';
import { API_ENDPOINTS } from '../config';

export interface Child {
  id: number;
  firstName: string;
  lastName: string;
  rollNumber: string;
  class: string;
  section: string;
  schoolId: number;
}

export interface ParentFeeDetails {
  childId: number;
  childName: string;
  totalFees: number;
  paidFees: number;
  pendingFees: number;
  transactions: {
    id: number;
    amount: number;
    date: string;
    status: 'paid' | 'pending' | 'overdue';
    description: string;
    receiptNumber?: string;
  }[];
}

export class ParentService {
  static async getChildren(): Promise<Child[]> {
    return apiClient.get<Child[]>(API_ENDPOINTS.parent.children);
  }

  static async getChildFees(childId: number): Promise<ParentFeeDetails> {
    return apiClient.get<ParentFeeDetails>(`${API_ENDPOINTS.parent.fees}/${childId}`);
  }

  static async getAllFees(): Promise<ParentFeeDetails[]> {
    return apiClient.get<ParentFeeDetails[]>(API_ENDPOINTS.parent.fees);
  }
}