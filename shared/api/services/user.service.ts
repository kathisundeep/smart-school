import { apiClient } from '../client';
import { API_ENDPOINTS } from '../config';

export interface UserProfile {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  role: string;
  schoolId?: number;
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  currentPassword?: string;
  newPassword?: string;
}

export interface SchoolBranding {
  id: number;
  name: string;
  logo?: string;
  primaryColor?: string;
  secondaryColor?: string;
  favicon?: string;
}

export class UserService {
  static async getProfile(): Promise<UserProfile> {
    return apiClient.get<UserProfile>(API_ENDPOINTS.user.profile);
  }

  static async updateProfile(data: UpdateProfileRequest): Promise<UserProfile> {
    return apiClient.put<UserProfile>(API_ENDPOINTS.user.update, data);
  }

  static async getSchoolBranding(): Promise<SchoolBranding> {
    return apiClient.get<SchoolBranding>(API_ENDPOINTS.school.branding);
  }
}