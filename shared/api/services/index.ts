export * from './auth.service';
export * from './user.service';
export * from './student.service';
export * from './parent.service';

// Re-export the API client for direct use if needed
export { apiClient } from '../client';
export { API_ENDPOINTS } from '../config';