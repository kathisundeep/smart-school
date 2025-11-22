export interface ApiConfig {
  baseURL: string;
  timeout?: number;
  headers?: Record<string, string>;
}

export const getApiConfig = (): ApiConfig => {
  // Detect platform and environment
  const isWeb = typeof window !== 'undefined' && !(window as any).Capacitor;
  const isMobile = typeof window !== 'undefined' && (window as any).Capacitor;
  
  let baseURL = 'http://localhost:4000/api';
  
  if (isWeb && typeof process !== 'undefined' && process.env) {
    // Nuxt environment
    baseURL = process.env.NUXT_PUBLIC_API_BASE || baseURL;
  } else if (isMobile && typeof process !== 'undefined' && process.env) {
    // Mobile environment - use actual server URL in production
    baseURL = process.env.VUE_APP_API_BASE || baseURL;
  } else if (typeof window !== 'undefined') {
    // Browser environment - check for runtime config
    const nuxtApp = (window as any).$nuxt;
    if (nuxtApp && nuxtApp.$config && nuxtApp.$config.public) {
      baseURL = nuxtApp.$config.public.apiBase || baseURL;
    }
  }
  
  return {
    baseURL,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
    }
  };
};

export const API_ENDPOINTS = {
  // Auth endpoints
  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    refresh: '/auth/refresh',
  },
  // User endpoints
  user: {
    profile: '/users/profile',
    update: '/users/profile',
  },
  // School endpoints
  school: {
    branding: '/schools/branding',
    settings: '/schools/settings',
  },
  // Student endpoints
  student: {
    dashboard: '/students/dashboard',
    homework: '/students/homework',
    attendance: '/students/attendance',
    exams: '/students/exams',
    fees: '/students/fees',
    notices: '/students/notices',
  },
  // Parent endpoints
  parent: {
    children: '/parents/children',
    fees: '/parents/fees',
  },
  // Teacher endpoints
  teacher: {
    classes: '/teachers/classes',
    students: '/teachers/students',
    homework: '/teachers/homework',
    attendance: '/teachers/attendance',
  },
  // Admin endpoints
  admin: {
    users: '/admin/users',
    schools: '/admin/schools',
    reports: '/admin/reports',
  },
} as const;