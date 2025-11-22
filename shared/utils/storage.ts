export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  clear(): Promise<void>;
}

class WebStorageAdapter implements StorageAdapter {
  async getItem(key: string): Promise<string | null> {
    return localStorage.getItem(key);
  }

  async setItem(key: string, value: string): Promise<void> {
    localStorage.setItem(key, value);
  }

  async removeItem(key: string): Promise<void> {
    localStorage.removeItem(key);
  }

  async clear(): Promise<void> {
    localStorage.clear();
  }
}

class CapacitorStorageAdapter implements StorageAdapter {
  private Preferences: any = null;

  async getItem(key: string): Promise<string | null> {
    if (!this.Preferences) {
      await this.loadPreferences();
    }
    if (!this.Preferences) return null;
    const { value } = await this.Preferences.get({ key });
    return value;
  }

  async setItem(key: string, value: string): Promise<void> {
    if (!this.Preferences) {
      await this.loadPreferences();
    }
    if (!this.Preferences) return;
    await this.Preferences.set({ key, value });
  }

  async removeItem(key: string): Promise<void> {
    if (!this.Preferences) {
      await this.loadPreferences();
    }
    if (!this.Preferences) return;
    await this.Preferences.remove({ key });
  }

  async clear(): Promise<void> {
    if (!this.Preferences) {
      await this.loadPreferences();
    }
    if (!this.Preferences) return;
    await this.Preferences.clear();
  }

  private async loadPreferences() {
    if (typeof window !== 'undefined' && (window as any).Capacitor) {
      try {
        // Use Capacitor's global plugin registry if available
        if ((window as any).Capacitor.Plugins && (window as any).Capacitor.Plugins.Preferences) {
          this.Preferences = (window as any).Capacitor.Plugins.Preferences;
        } else {
          // For mobile builds, the preferences will be loaded through Capacitor's plugin system
          console.log('Capacitor Preferences will be loaded by the native runtime');
        }
      } catch (e) {
        console.warn('Capacitor Preferences not available');
      }
    }
  }
}

// Storage factory
export function createStorage(): StorageAdapter {
  if (typeof window !== 'undefined') {
    if (window.Capacitor) {
      return new CapacitorStorageAdapter();
    } else {
      return new WebStorageAdapter();
    }
  }
  
  // Server-side or unknown environment
  return {
    async getItem() { return null; },
    async setItem() { },
    async removeItem() { },
    async clear() { },
  };
}

// Default storage instance
export const storage = createStorage();

// Storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  USER_PROFILE: 'user_profile',
  SCHOOL_BRANDING: 'school_branding',
  THEME: 'theme',
  LANGUAGE: 'language',
  OFFLINE_QUEUE: 'offline_queue',
} as const;