/**
 * MOCK AUTHENTICATION SERVICE
 * For development when backend is not available
 * Password for ALL users: test
 */

interface MockUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  tenantId: number;
  sessionId: string;
  deviceId: string;
  lastLogin: string;
}

interface MockAuthResponse {
  success: boolean;
  data?: {
    user: MockUser;
    accessToken: string;
    refreshToken: string;
  };
  error?: string;
}

const PW = 'test';

const mockUsers = [
  {
    email: 'sundeep@admin.com',
    username: 'sundeep',
    password: PW,
    user: {
      id: 1, email: 'sundeep@admin.com', firstName: 'Sundeep', lastName: '',
      role: 'admin', tenantId: 1, sessionId: 'sess-1', deviceId: 'dev-1', lastLogin: new Date().toISOString(),
    },
  },
  {
    email: 'sundeep@school.com',
    username: 'sundeepa',
    password: PW,
    user: {
      id: 2, email: 'sundeep@school.com', firstName: 'Sundeep', lastName: 'Admin',
      role: 'admin', tenantId: 1, sessionId: 'sess-2', deviceId: 'dev-2', lastLogin: new Date().toISOString(),
    },
  },
  {
    email: 'avinash@school.com',
    username: 'avinash',
    password: PW,
    user: {
      id: 3, email: 'avinash@school.com', firstName: 'Avinash', lastName: '',
      role: 'principal', tenantId: 1, sessionId: 'sess-3', deviceId: 'dev-3', lastLogin: new Date().toISOString(),
    },
  },
  {
    email: 'sundeepm@school.com',
    username: 'sundeepm',
    password: PW,
    user: {
      id: 4, email: 'sundeepm@school.com', firstName: 'Sundeep', lastName: 'M',
      role: 'management', tenantId: 1, sessionId: 'sess-4', deviceId: 'dev-4', lastLogin: new Date().toISOString(),
    },
  },
  {
    email: 'divya@school.com',
    username: 'divya',
    password: PW,
    user: {
      id: 5, email: 'divya@school.com', firstName: 'Divya', lastName: '',
      role: 'teacher', tenantId: 1, sessionId: 'sess-5', deviceId: 'dev-5', lastLogin: new Date().toISOString(),
    },
  },
  {
    email: 'gowthami@school.com',
    username: 'gowthami',
    password: PW,
    user: {
      id: 6, email: 'gowthami@school.com', firstName: 'Gowthami', lastName: '',
      role: 'teacher', tenantId: 1, sessionId: 'sess-6', deviceId: 'dev-6', lastLogin: new Date().toISOString(),
    },
  },
  {
    email: 'aneesha@school.com',
    username: 'aneesha',
    password: PW,
    user: {
      id: 7, email: 'aneesha@school.com', firstName: 'Aneesha', lastName: '',
      role: 'student', tenantId: 1, sessionId: 'sess-7', deviceId: 'dev-7', lastLogin: new Date().toISOString(),
    },
  },
  {
    email: 'shourya@school.com',
    username: 'shourya',
    password: PW,
    user: {
      id: 8, email: 'shourya@school.com', firstName: 'Shourya', lastName: '',
      role: 'student', tenantId: 1, sessionId: 'sess-8', deviceId: 'dev-8', lastLogin: new Date().toISOString(),
    },
  },
  {
    email: 'bhanu@school.com',
    username: 'bhanu',
    password: PW,
    user: {
      id: 9, email: 'bhanu@school.com', firstName: 'Bhanu', lastName: '',
      role: 'parent', tenantId: 1, sessionId: 'sess-9', deviceId: 'dev-9', lastLogin: new Date().toISOString(),
    },
  },
  {
    email: 'sundeepv@school.com',
    username: 'sundeepv',
    password: PW,
    user: {
      id: 10, email: 'sundeepv@school.com', firstName: 'Sundeep', lastName: 'V',
      role: 'vendor', tenantId: 1, sessionId: 'sess-10', deviceId: 'dev-10', lastLogin: new Date().toISOString(),
    },
  },
  {
    email: 'sundeept@school.com',
    username: 'sundeept',
    password: PW,
    user: {
      id: 11, email: 'sundeept@school.com', firstName: 'Sundeep', lastName: 'T',
      role: 'transport', tenantId: 1, sessionId: 'sess-11', deviceId: 'dev-11', lastLogin: new Date().toISOString(),
    },
  },
  {
    email: 'superadmin@smartschool.com',
    username: 'superadmin',
    password: PW,
    user: {
      id: 99, email: 'superadmin@smartschool.com', firstName: 'Super', lastName: 'Admin',
      role: 'super_admin', tenantId: 0, sessionId: 'sess-99', deviceId: 'dev-99', lastLogin: new Date().toISOString(),
    },
  },
];

// Subscription data for schools
export interface SchoolSubscription {
  id: number;
  schoolName: string;
  schoolCode: string;
  tenantId: number;
  plan: 'basic' | 'standard' | 'premium' | 'enterprise';
  status: 'active' | 'inactive' | 'expired' | 'trial';
  studentsCount: number;
  teachersCount: number;
  startDate: string;
  expiryDate: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  monthlyFee: number;
  dbName: string;
}

export const MOCK_SCHOOLS: SchoolSubscription[] = [
  {
    id: 1, schoolName: 'Demo High School - Main Campus', schoolCode: 'DEMO001', tenantId: 1,
    plan: 'premium', status: 'active', studentsCount: 1245, teachersCount: 68,
    startDate: '2025-01-01', expiryDate: '2026-12-31', contactEmail: 'admin@demohighschool.edu',
    contactPhone: '+91 9876543210', address: 'Hyderabad, Telangana', monthlyFee: 25000,
    dbName: 'db_demo_high_school',
  },
  {
    id: 2, schoolName: 'Sunrise International School', schoolCode: 'SIS002', tenantId: 2,
    plan: 'standard', status: 'active', studentsCount: 890, teachersCount: 45,
    startDate: '2025-03-15', expiryDate: '2026-03-14', contactEmail: 'info@sunriseschool.com',
    contactPhone: '+91 9876543211', address: 'Bangalore, Karnataka', monthlyFee: 15000,
    dbName: 'db_sunrise_international',
  },
  {
    id: 3, schoolName: 'Green Valley Public School', schoolCode: 'GVP003', tenantId: 3,
    plan: 'basic', status: 'expired', studentsCount: 450, teachersCount: 25,
    startDate: '2024-06-01', expiryDate: '2025-05-31', contactEmail: 'office@greenvalley.in',
    contactPhone: '+91 9876543212', address: 'Chennai, Tamil Nadu', monthlyFee: 8000,
    dbName: 'db_green_valley',
  },
  {
    id: 4, schoolName: 'St. Mary\'s College', schoolCode: 'SMC004', tenantId: 4,
    plan: 'enterprise', status: 'active', studentsCount: 3200, teachersCount: 150,
    startDate: '2025-01-01', expiryDate: '2027-12-31', contactEmail: 'principal@stmarys.edu',
    contactPhone: '+91 9876543213', address: 'Mumbai, Maharashtra', monthlyFee: 50000,
    dbName: 'db_st_marys_college',
  },
  {
    id: 5, schoolName: 'Velocity High School', schoolCode: 'VHS005', tenantId: 5,
    plan: 'standard', status: 'inactive', studentsCount: 620, teachersCount: 32,
    startDate: '2025-02-01', expiryDate: '2026-01-31', contactEmail: 'admin@velocityhigh.edu',
    contactPhone: '+91 9876543214', address: 'Pune, Maharashtra', monthlyFee: 15000,
    dbName: 'db_velocity_high',
  },
  {
    id: 6, schoolName: 'Little Stars Kindergarten', schoolCode: 'LSK006', tenantId: 6,
    plan: 'basic', status: 'trial', studentsCount: 120, teachersCount: 12,
    startDate: '2026-03-01', expiryDate: '2026-04-30', contactEmail: 'hello@littlestars.com',
    contactPhone: '+91 9876543215', address: 'Delhi, NCR', monthlyFee: 5000,
    dbName: 'db_little_stars',
  },
];

export class MockAuthService {
  private static instance: MockAuthService;

  static getInstance(): MockAuthService {
    if (!MockAuthService.instance) {
      MockAuthService.instance = new MockAuthService();
    }
    return MockAuthService.instance;
  }

  async login(credentials: {
    email: string;
    password: string;
    tenantCode?: string;
    totpCode?: string;
  }): Promise<MockAuthResponse> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 300));

    const { email, password } = credentials;
    const input = email.toLowerCase().trim();

    // Match by email OR username
    const mockUser = mockUsers.find(
      u =>
        (u.email.toLowerCase() === input || u.username.toLowerCase() === input) &&
        u.password === password,
    );

    if (!mockUser) {
      return { success: false, error: 'Invalid email/username or password' };
    }

    // Super admin bypasses subscription check
    if (mockUser.user.role !== 'super_admin') {
      // Check if school subscription is active
      const school = MOCK_SCHOOLS.find(s => s.tenantId === mockUser.user.tenantId);
      if (school && (school.status === 'inactive' || school.status === 'expired')) {
        return { success: false, error: `Your school's subscription is ${school.status}. Please contact the administrator to renew.` };
      }
    }

    return {
      success: true,
      data: {
        user: mockUser.user,
        accessToken: 'mock-token-' + Date.now(),
        refreshToken: 'mock-refresh-' + Date.now(),
      },
    };
  }

  async getCurrentUser(): Promise<MockAuthResponse> {
    await new Promise(resolve => setTimeout(resolve, 100));
    return {
      success: true,
      data: {
        user: mockUsers[0].user,
        accessToken: 'mock-token',
        refreshToken: 'mock-refresh',
      },
    };
  }

  async logout(): Promise<{ success: boolean }> {
    return { success: true };
  }

  isAuthenticated(): boolean {
    return true;
  }

  getCurrentUserData(): MockUser | null {
    return mockUsers[0].user;
  }

  getTenantId(): number | null {
    return 1;
  }
}

export const mockAuthService = MockAuthService.getInstance();
