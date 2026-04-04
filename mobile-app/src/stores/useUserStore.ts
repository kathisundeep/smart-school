/**
 * USER MANAGEMENT STORE
 * Handles user data, profiles, and management with secure API integration
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { apiClient } from '@/services/apiClient';
import { SecurityValidator } from '@/services/securityValidator';
import { storage } from '@/utils/storage';

interface UserProfile {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: 'student' | 'parent' | 'teacher' | 'management' | 'admin';
  phone?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  address?: string;
  profilePicture?: string;
  isActive: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
  tenantId: number;
}

interface StudentProfile extends UserProfile {
  role: 'student';
  studentId: string;
  admissionNumber?: string;
  rollNumber?: string;
  classId: number;
  className: string;
  sectionId: number;
  sectionName: string;
  academicYear: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  emergencyContact?: string;
  bloodGroup?: string;
  allergies?: string[];
  medicalConditions?: string[];
  transportRoute?: string;
  hostelRoom?: string;
}

interface TeacherProfile extends UserProfile {
  role: 'teacher';
  teacherId: string;
  employeeId?: string;
  designation: string;
  department: string;
  qualification: string;
  experience: number;
  subjects: string[];
  classes: { classId: number; className: string; sectionId: number; sectionName: string }[];
  joiningDate: string;
  salary?: number;
  bankAccount?: string;
  emergencyContact?: string;
}

interface ParentProfile extends UserProfile {
  role: 'parent';
  children: {
    studentId: number;
    studentName: string;
    relationship: 'father' | 'mother' | 'guardian';
    classId: number;
    className: string;
    sectionId: number;
    sectionName: string;
  }[];
  occupation?: string;
  annualIncome?: number;
  emergencyContact?: string;
}

interface UserListItem {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: string;
  phone?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
  profilePicture?: string;
  additionalInfo?: {
    studentId?: string;
    teacherId?: string;
    className?: string;
    sectionName?: string;
    designation?: string;
  };
}

interface UserState {
  currentUserProfile: UserProfile | StudentProfile | TeacherProfile | ParentProfile | null;
  usersList: UserListItem[];
  studentslist: StudentProfile[];
  teachersList: TeacherProfile[];
  parentsList: ParentProfile[];
  totalUsers: number;
  currentPage: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  searchQuery: string;
  selectedRole: string;
}

interface UserActions {
  loadCurrentUserProfile: () => Promise<void>;
  loadUsersList: (page?: number, limit?: number, role?: string, search?: string) => Promise<void>;
  loadStudents: (classId?: number, sectionId?: number, search?: string) => Promise<void>;
  loadTeachers: (search?: string) => Promise<void>;
  loadParents: (search?: string) => Promise<void>;
  createUser: (userData: Partial<UserProfile>) => Promise<void>;
  updateUserProfile: (userId: number, updates: Partial<UserProfile>) => Promise<void>;
  deleteUser: (userId: number) => Promise<void>;
  updateCurrentUserProfile: (updates: Partial<UserProfile>) => Promise<void>;
  uploadProfilePicture: (userId: number, imageUri: string) => Promise<void>;
  searchUsers: (query: string, role?: string) => Promise<void>;
  setSearchQuery: (query: string) => void;
  setSelectedRole: (role: string) => void;
  refreshData: () => Promise<void>;
  clearError: () => void;
  getUserById: (userId: number) => Promise<UserProfile | null>;
  validateUserData: (userData: Partial<UserProfile>) => { isValid: boolean; errors: string[] };
}

const validator = new SecurityValidator();

export const useUserStore = create<UserState & UserActions>()(
  persist(
    (set, get) => ({
      // State
      currentUserProfile: null,
      usersList: [],
      studentslist: [],
      teachersList: [],
      parentsList: [],
      totalUsers: 0,
      currentPage: 1,
      isLoading: false,
      error: null,
      lastUpdated: null,
      searchQuery: '',
      selectedRole: 'all',

      // Actions
      loadCurrentUserProfile: async () => {
        set({ isLoading: true, error: null });

        try {
          const response = await apiClient.getCurrentUser();

          if (!response.success) {
            throw new Error(response.error || 'Failed to load user profile');
          }

          const userData = response.data;
          const profile: UserProfile = {
            id: userData.id,
            email: userData.email,
            firstName: userData.first_name,
            lastName: userData.last_name,
            fullName: `${userData.first_name} ${userData.last_name}`.trim(),
            role: userData.role,
            phone: userData.phone,
            dateOfBirth: userData.date_of_birth,
            gender: userData.gender,
            address: userData.address,
            profilePicture: userData.profile_picture,
            isActive: userData.is_active,
            emailVerified: userData.email_verified,
            phoneVerified: userData.phone_verified,
            twoFactorEnabled: userData.two_factor_enabled,
            lastLogin: userData.last_login,
            createdAt: userData.created_at,
            updatedAt: userData.updated_at,
            tenantId: userData.tenant_id,
          };

          // Extend profile based on role
          let extendedProfile: UserProfile | StudentProfile | TeacherProfile | ParentProfile = profile;

          if (userData.role === 'student' && userData.student_details) {
            const studentDetails = userData.student_details;
            extendedProfile = {
              ...profile,
              role: 'student',
              studentId: studentDetails.student_id,
              admissionNumber: studentDetails.admission_number,
              rollNumber: studentDetails.roll_number,
              classId: studentDetails.class_id,
              className: studentDetails.class_name,
              sectionId: studentDetails.section_id,
              sectionName: studentDetails.section_name,
              academicYear: studentDetails.academic_year,
              guardianName: studentDetails.guardian_name,
              guardianPhone: studentDetails.guardian_phone,
              guardianEmail: studentDetails.guardian_email,
              emergencyContact: studentDetails.emergency_contact,
              bloodGroup: studentDetails.blood_group,
              allergies: studentDetails.allergies || [],
              medicalConditions: studentDetails.medical_conditions || [],
              transportRoute: studentDetails.transport_route,
              hostelRoom: studentDetails.hostel_room,
            } as StudentProfile;
          } else if (userData.role === 'teacher' && userData.teacher_details) {
            const teacherDetails = userData.teacher_details;
            extendedProfile = {
              ...profile,
              role: 'teacher',
              teacherId: teacherDetails.teacher_id,
              employeeId: teacherDetails.employee_id,
              designation: teacherDetails.designation,
              department: teacherDetails.department,
              qualification: teacherDetails.qualification,
              experience: teacherDetails.experience,
              subjects: teacherDetails.subjects || [],
              classes: teacherDetails.classes || [],
              joiningDate: teacherDetails.joining_date,
              salary: teacherDetails.salary,
              bankAccount: teacherDetails.bank_account,
              emergencyContact: teacherDetails.emergency_contact,
            } as TeacherProfile;
          } else if (userData.role === 'parent' && userData.parent_details) {
            const parentDetails = userData.parent_details;
            extendedProfile = {
              ...profile,
              role: 'parent',
              children: parentDetails.children || [],
              occupation: parentDetails.occupation,
              annualIncome: parentDetails.annual_income,
              emergencyContact: parentDetails.emergency_contact,
            } as ParentProfile;
          }

          set({
            currentUserProfile: extendedProfile,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

        } catch (error: any) {
          console.error('Failed to load user profile:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to load user profile'
          });
          throw error;
        }
      },

      loadUsersList: async (page = 1, limit = 50, role?: string, search?: string) => {
        set({ isLoading: true, error: null });

        try {
          const params: any = { page, limit };
          if (role && role !== 'all') params.role = role;
          if (search) params.search = validator.sanitizeInput(search);

          const response = await apiClient.getUsers(params);

          if (!response.success) {
            throw new Error(response.error || 'Failed to load users');
          }

          const users: UserListItem[] = response.data.users.map((user: any) => ({
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            fullName: `${user.first_name} ${user.last_name}`.trim(),
            role: user.role,
            phone: user.phone,
            isActive: user.is_active,
            lastLogin: user.last_login,
            createdAt: user.created_at,
            profilePicture: user.profile_picture,
            additionalInfo: {
              studentId: user.student_id,
              teacherId: user.teacher_id,
              className: user.class_name,
              sectionName: user.section_name,
              designation: user.designation,
            },
          }));

          set({
            usersList: users,
            totalUsers: response.data.total,
            currentPage: page,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

        } catch (error: any) {
          console.error('Failed to load users:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to load users'
          });
          throw error;
        }
      },

      loadStudents: async (classId?: number, sectionId?: number, search?: string) => {
        set({ isLoading: true, error: null });

        try {
          const params: any = { limit: 1000 };
          if (classId) params.classId = classId;
          if (sectionId) params.sectionId = sectionId;
          if (search) params.search = validator.sanitizeInput(search);

          const response = await apiClient.getStudents(params);

          if (!response.success) {
            throw new Error(response.error || 'Failed to load students');
          }

          const students: StudentProfile[] = response.data.students.map((student: any) => ({
            id: student.user_id,
            email: student.email,
            firstName: student.first_name,
            lastName: student.last_name,
            fullName: `${student.first_name} ${student.last_name}`.trim(),
            role: 'student',
            phone: student.phone,
            dateOfBirth: student.date_of_birth,
            gender: student.gender,
            address: student.address,
            profilePicture: student.profile_picture,
            isActive: student.is_active,
            emailVerified: student.email_verified,
            phoneVerified: student.phone_verified,
            twoFactorEnabled: student.two_factor_enabled,
            lastLogin: student.last_login,
            createdAt: student.created_at,
            updatedAt: student.updated_at,
            tenantId: student.tenant_id,
            studentId: student.student_id,
            admissionNumber: student.admission_number,
            rollNumber: student.roll_number,
            classId: student.class_id,
            className: student.class_name,
            sectionId: student.section_id,
            sectionName: student.section_name,
            academicYear: student.academic_year,
            guardianName: student.guardian_name,
            guardianPhone: student.guardian_phone,
            guardianEmail: student.guardian_email,
            emergencyContact: student.emergency_contact,
            bloodGroup: student.blood_group,
            allergies: student.allergies || [],
            medicalConditions: student.medical_conditions || [],
            transportRoute: student.transport_route,
            hostelRoom: student.hostel_room,
          }));

          set({
            studentslist: students,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

        } catch (error: any) {
          console.error('Failed to load students:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to load students'
          });
          throw error;
        }
      },

      loadTeachers: async (search?: string) => {
        set({ isLoading: true, error: null });

        try {
          const response = await apiClient.getUsers({
            role: 'teacher',
            limit: 1000,
            search: search ? validator.sanitizeInput(search) : undefined
          });

          if (!response.success) {
            throw new Error(response.error || 'Failed to load teachers');
          }

          const teachers: TeacherProfile[] = response.data.users
            .filter((user: any) => user.teacher_details)
            .map((teacher: any) => ({
              id: teacher.id,
              email: teacher.email,
              firstName: teacher.first_name,
              lastName: teacher.last_name,
              fullName: `${teacher.first_name} ${teacher.last_name}`.trim(),
              role: 'teacher',
              phone: teacher.phone,
              dateOfBirth: teacher.date_of_birth,
              gender: teacher.gender,
              address: teacher.address,
              profilePicture: teacher.profile_picture,
              isActive: teacher.is_active,
              emailVerified: teacher.email_verified,
              phoneVerified: teacher.phone_verified,
              twoFactorEnabled: teacher.two_factor_enabled,
              lastLogin: teacher.last_login,
              createdAt: teacher.created_at,
              updatedAt: teacher.updated_at,
              tenantId: teacher.tenant_id,
              teacherId: teacher.teacher_details.teacher_id,
              employeeId: teacher.teacher_details.employee_id,
              designation: teacher.teacher_details.designation,
              department: teacher.teacher_details.department,
              qualification: teacher.teacher_details.qualification,
              experience: teacher.teacher_details.experience,
              subjects: teacher.teacher_details.subjects || [],
              classes: teacher.teacher_details.classes || [],
              joiningDate: teacher.teacher_details.joining_date,
              salary: teacher.teacher_details.salary,
              bankAccount: teacher.teacher_details.bank_account,
              emergencyContact: teacher.teacher_details.emergency_contact,
            }));

          set({
            teachersList: teachers,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

        } catch (error: any) {
          console.error('Failed to load teachers:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to load teachers'
          });
          throw error;
        }
      },

      loadParents: async (search?: string) => {
        set({ isLoading: true, error: null });

        try {
          const response = await apiClient.getUsers({
            role: 'parent',
            limit: 1000,
            search: search ? validator.sanitizeInput(search) : undefined
          });

          if (!response.success) {
            throw new Error(response.error || 'Failed to load parents');
          }

          const parents: ParentProfile[] = response.data.users
            .filter((user: any) => user.parent_details)
            .map((parent: any) => ({
              id: parent.id,
              email: parent.email,
              firstName: parent.first_name,
              lastName: parent.last_name,
              fullName: `${parent.first_name} ${parent.last_name}`.trim(),
              role: 'parent',
              phone: parent.phone,
              dateOfBirth: parent.date_of_birth,
              gender: parent.gender,
              address: parent.address,
              profilePicture: parent.profile_picture,
              isActive: parent.is_active,
              emailVerified: parent.email_verified,
              phoneVerified: parent.phone_verified,
              twoFactorEnabled: parent.two_factor_enabled,
              lastLogin: parent.last_login,
              createdAt: parent.created_at,
              updatedAt: parent.updated_at,
              tenantId: parent.tenant_id,
              children: parent.parent_details.children || [],
              occupation: parent.parent_details.occupation,
              annualIncome: parent.parent_details.annual_income,
              emergencyContact: parent.parent_details.emergency_contact,
            }));

          set({
            parentsList: parents,
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

        } catch (error: any) {
          console.error('Failed to load parents:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to load parents'
          });
          throw error;
        }
      },

      createUser: async (userData: Partial<UserProfile>) => {
        set({ isLoading: true, error: null });

        try {
          // Validate user data
          const validation = get().validateUserData(userData);
          if (!validation.isValid) {
            throw new Error(validation.errors.join(', '));
          }

          // Sanitize input data
          const sanitizedData = {
            email: validator.sanitizeInput(userData.email || ''),
            firstName: validator.sanitizeInput(userData.firstName || ''),
            lastName: validator.sanitizeInput(userData.lastName || ''),
            role: userData.role,
            phone: userData.phone ? validator.sanitizeInput(userData.phone) : undefined,
            dateOfBirth: userData.dateOfBirth,
            gender: userData.gender,
            address: userData.address ? validator.sanitizeInput(userData.address) : undefined,
          };

          const response = await apiClient.createUser(sanitizedData);

          if (!response.success) {
            throw new Error(response.error || 'Failed to create user');
          }

          set({
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

          // Refresh users list
          await get().loadUsersList();

        } catch (error: any) {
          console.error('Failed to create user:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to create user'
          });
          throw error;
        }
      },

      updateUserProfile: async (userId: number, updates: Partial<UserProfile>) => {
        set({ isLoading: true, error: null });

        try {
          if (!userId || userId <= 0) {
            throw new Error('Invalid user ID');
          }

          // Sanitize update data
          const sanitizedUpdates: any = {};
          if (updates.email) sanitizedUpdates.email = validator.sanitizeInput(updates.email);
          if (updates.firstName) sanitizedUpdates.firstName = validator.sanitizeInput(updates.firstName);
          if (updates.lastName) sanitizedUpdates.lastName = validator.sanitizeInput(updates.lastName);
          if (updates.phone) sanitizedUpdates.phone = validator.sanitizeInput(updates.phone);
          if (updates.address) sanitizedUpdates.address = validator.sanitizeInput(updates.address);
          if (updates.dateOfBirth) sanitizedUpdates.dateOfBirth = updates.dateOfBirth;
          if (updates.gender) sanitizedUpdates.gender = updates.gender;

          const response = await apiClient.updateUser(userId, sanitizedUpdates);

          if (!response.success) {
            throw new Error(response.error || 'Failed to update user');
          }

          set({
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

          // Update current user profile if updating self
          const { currentUserProfile } = get();
          if (currentUserProfile?.id === userId) {
            await get().loadCurrentUserProfile();
          }

          // Refresh users list
          await get().loadUsersList();

        } catch (error: any) {
          console.error('Failed to update user:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to update user'
          });
          throw error;
        }
      },

      deleteUser: async (userId: number) => {
        set({ isLoading: true, error: null });

        try {
          if (!userId || userId <= 0) {
            throw new Error('Invalid user ID');
          }

          const response = await apiClient.deleteUser(userId);

          if (!response.success) {
            throw new Error(response.error || 'Failed to delete user');
          }

          set({
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

          // Refresh users list
          await get().loadUsersList();

        } catch (error: any) {
          console.error('Failed to delete user:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to delete user'
          });
          throw error;
        }
      },

      updateCurrentUserProfile: async (updates: Partial<UserProfile>) => {
        const { currentUserProfile } = get();
        if (!currentUserProfile) {
          throw new Error('No current user to update');
        }

        await get().updateUserProfile(currentUserProfile.id, updates);
      },

      uploadProfilePicture: async (userId: number, imageUri: string) => {
        set({ isLoading: true, error: null });

        try {
          if (!userId || userId <= 0) {
            throw new Error('Invalid user ID');
          }

          if (!imageUri) {
            throw new Error('No image provided');
          }

          const response = await apiClient.uploadFile({
            uri: imageUri,
            type: 'image/jpeg',
            name: `profile-${userId}.jpg`,
            category: 'profile_picture'
          });

          if (!response.success) {
            throw new Error(response.error || 'Failed to upload profile picture');
          }

          // Update user with new profile picture URL
          await get().updateUserProfile(userId, {
            profilePicture: response.data.url
          });

          set({
            isLoading: false,
            error: null,
            lastUpdated: new Date()
          });

        } catch (error: any) {
          console.error('Failed to upload profile picture:', error);
          set({
            isLoading: false,
            error: error.message || 'Failed to upload profile picture'
          });
          throw error;
        }
      },

      searchUsers: async (query: string, role?: string) => {
        const sanitizedQuery = validator.sanitizeInput(query);
        set({ searchQuery: sanitizedQuery });
        
        if (sanitizedQuery.length >= 2) {
          await get().loadUsersList(1, 50, role, sanitizedQuery);
        } else {
          await get().loadUsersList(1, 50, role);
        }
      },

      setSearchQuery: (query: string) => {
        set({ searchQuery: validator.sanitizeInput(query) });
      },

      setSelectedRole: (role: string) => {
        set({ selectedRole: role });
      },

      refreshData: async () => {
        const { selectedRole, searchQuery } = get();
        await Promise.all([
          get().loadCurrentUserProfile(),
          get().loadUsersList(1, 50, selectedRole !== 'all' ? selectedRole : undefined, searchQuery || undefined)
        ]);
      },

      clearError: () => {
        set({ error: null });
      },

      getUserById: async (userId: number) => {
        try {
          // First check local cache
          const { usersList, currentUserProfile } = get();
          
          if (currentUserProfile?.id === userId) {
            return currentUserProfile;
          }

          const cachedUser = usersList.find(user => user.id === userId);
          if (cachedUser) {
            return cachedUser as UserProfile;
          }

          // If not in cache, this would need a getUserById API endpoint
          // For now, return null
          return null;

        } catch (error) {
          console.error('Failed to get user by ID:', error);
          return null;
        }
      },

      validateUserData: (userData: Partial<UserProfile>) => {
        const errors: string[] = [];

        if (!userData.email) {
          errors.push('Email is required');
        } else if (!validator.validateEmail(userData.email)) {
          errors.push('Invalid email format');
        }

        if (!userData.firstName || userData.firstName.trim().length === 0) {
          errors.push('First name is required');
        }

        if (!userData.lastName || userData.lastName.trim().length === 0) {
          errors.push('Last name is required');
        }

        if (!userData.role) {
          errors.push('Role is required');
        } else if (!['student', 'parent', 'teacher', 'management', 'admin'].includes(userData.role)) {
          errors.push('Invalid role');
        }

        if (userData.phone && !validator.validatePhone(userData.phone)) {
          errors.push('Invalid phone number format');
        }

        if (userData.dateOfBirth) {
          const birthDate = new Date(userData.dateOfBirth);
          const today = new Date();
          if (birthDate >= today) {
            errors.push('Date of birth must be in the past');
          }
        }

        return {
          isValid: errors.length === 0,
          errors
        };
      }
    }),
    {
      name: 'user-storage',
      storage: createJSONStorage(() => storage),
      partialize: (state) => ({
        currentUserProfile: state.currentUserProfile,
        searchQuery: state.searchQuery,
        selectedRole: state.selectedRole,
        lastUpdated: state.lastUpdated
      }),
    }
  )
);

export default useUserStore;