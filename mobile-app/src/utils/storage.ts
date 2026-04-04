import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Mobile-first storage implementation
export const mobileStorage = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      return await AsyncStorage.getItem(key);
    } catch (error) {
      console.warn('AsyncStorage getItem error:', error);
      return null;
    }
  },
  
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      await AsyncStorage.setItem(key, value);
    } catch (error) {
      console.warn('AsyncStorage setItem error:', error);
    }
  },
  
  removeItem: async (key: string): Promise<void> => {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.warn('AsyncStorage removeItem error:', error);
    }
  },
};

// In-memory fallback storage for web or when AsyncStorage fails
let memoryStorage: { [key: string]: string } = {};

const fallbackStorage = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      return memoryStorage[key] || null;
    } catch (error) {
      console.warn('Memory storage error:', error);
      return null;
    }
  },
  
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      memoryStorage[key] = value;
    } catch (error) {
      console.warn('Memory storage error:', error);
    }
  },
  
  removeItem: async (key: string): Promise<void> => {
    try {
      delete memoryStorage[key];
    } catch (error) {
      console.warn('Memory storage error:', error);
    }
  },
};

// Export the appropriate storage based on platform
export const storage = Platform.OS === 'web' ? fallbackStorage : mobileStorage;