import { SchoolConfig, UserRole, ModuleItem } from '@/types/config';
import defaultConfig from './schools/default.json';
import demoConfig from './schools/demo-high-school.json';

export class ConfigManager {
  private static instance: ConfigManager;
  private currentConfig: SchoolConfig = defaultConfig;
  private schoolCode: string = 'default';

  private constructor() {}

  static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  /**
   * Load configuration for a specific school
   */
  async loadSchoolConfig(schoolCode: string): Promise<void> {
    this.schoolCode = schoolCode;
    
    try {
      let config: SchoolConfig;
      
      switch (schoolCode) {
        case 'demo-high-school':
        case 'DEMO2024':
        case 'demo':
          config = demoConfig as SchoolConfig;
          break;
        case 'velocity-high-school':
        case 'VHS2024':
          // Legacy support - redirect to demo config
          config = demoConfig as SchoolConfig;
          break;
        case 'default':
        default:
          config = defaultConfig as SchoolConfig;
          break;
      }
      
      this.currentConfig = config;
    } catch (error) {
      console.warn(`Failed to load config for school: ${schoolCode}, falling back to default`);
      this.currentConfig = defaultConfig as SchoolConfig;
    }
  }

  /**
   * Get the current school configuration
   */
  getConfig(): SchoolConfig {
    return this.currentConfig;
  }

  /**
   * Get school branding information
   */
  getBranding() {
    return this.currentConfig.branding;
  }

  /**
   * Get label for a specific key in the user's preferred language
   */
  getLabel(key: string, language: string = 'en'): string {
    const labels = this.currentConfig.labels[language as keyof typeof this.currentConfig.labels];
    return labels?.[key] || this.currentConfig.labels.en[key] || key;
  }

  /**
   * Get all labels for a specific language
   */
  getLabels(language: string = 'en') {
    const labels = this.currentConfig.labels[language as keyof typeof this.currentConfig.labels];
    return labels || this.currentConfig.labels.en;
  }

  /**
   * Check if a user has permission for a specific action
   */
  hasPermission(userRole: UserRole, permission: string): boolean {
    const rolePermissions = this.currentConfig.modules.rolePermissions[userRole] || [];
    
    // Check for exact permission match
    if (rolePermissions.includes(permission)) {
      return true;
    }
    
    // Check for wildcard permissions
    if (rolePermissions.includes('*.*')) {
      return true;
    }
    
    // Check for module wildcard (e.g., "attendance.*")
    const module = permission.split('.')[0];
    if (rolePermissions.includes(`${module}.*`)) {
      return true;
    }
    
    // Check for action wildcard (e.g., "*.view")
    const action = permission.split('.')[1];
    if (rolePermissions.includes(`*.${action}`)) {
      return true;
    }
    
    return false;
  }

  /**
   * Get enabled modules for a specific role with proper ordering
   */
  getModulesForRole(userRole: UserRole, language: string = 'en'): ModuleItem[] {
    // Return empty array if config not loaded yet
    if (!this.currentConfig || !this.currentConfig.modules) {
      return [];
    }
    
    const moduleOrder = this.currentConfig.modules.moduleOrder[userRole] || [];
    const enabledModules = this.currentConfig.modules.enabled;
    const rolePermissions = this.currentConfig.modules.rolePermissions[userRole] || [];
    
    const moduleIcons: { [key: string]: string } = {
      dashboard: '📊',
      attendance: '📋',
      assignments: '📝',
      homework: '📚',
      timetable: '🕐',
      fees: '💰',
      transport: '🚌',
      notifications: '🔔',
      profile: '👤',
      settings: '⚙️',
      exams: '📄',
      exam_timetable: '📄',
      results: '📊',
      library: '📖',
      events: '🎉',
      leave_request: '📅',
      circular: '📢',
      announcements: '📢',
      digital_content: '💻',
      support: '🎧',
      calendar: '📅',
      online_classes: '💻',
      classwork: '📋',
      discipline: '⚖️',
      products: '🛒',
      appointments: '📅',
      progress_report: '📈',
      online_exams: '💻',
      menu: '🍽️',
      day_care: '👶',
      showcase: '🖼️',
      social_media: '📱',
      absenteeism: '📊',
      hostel: '🏨',
      teacher_hub: '👨‍🏫',
      messages: '💬'
    };

    const modules: ModuleItem[] = [];
    
    moduleOrder.forEach((moduleId, index) => {
      if (enabledModules.includes(moduleId)) {
        // Check if user has at least one permission for this module
        const hasModuleAccess = rolePermissions.some(permission => 
          permission.startsWith(`${moduleId}.`) || 
          permission === '*.*' ||
          permission.startsWith('*.') ||
          permission.endsWith('.*')
        );

        if (hasModuleAccess || userRole === 'super_admin') {
          modules.push({
            id: moduleId,
            labelKey: moduleId,
            icon: moduleIcons[moduleId] || '📱',
            route: this.getModuleRoute(moduleId, userRole),
            enabled: true,
            order: index
          });
        }
      }
    });

    return modules.sort((a, b) => a.order - b.order);
  }

  /**
   * Get the route for a specific module - map to existing routes
   */
  private getModuleRoute(moduleId: string, userRole: UserRole): string {
    // Map modules to their respective tab routes
    switch (moduleId) {
      case 'dashboard':
        return '/(tabs)/dashboard';

      case 'attendance':
      case 'classwork':
      case 'absenteeism':
        return '/(tabs)/attendance';

      case 'discipline':
        return '/(tabs)/discipline';

      case 'hostel':
        return '/(tabs)/hostel';

      case 'teacher_hub':
        return '/(tabs)/teacher-hub';

      case 'school_management':
        return '/(tabs)/school-management';

      case 'fees':
        return '/(tabs)/fees';

      case 'notifications':
      case 'circular':
      case 'announcements':
        return '/(tabs)/notifications';

      case 'assignments':
      case 'homework':
        return '/(tabs)/assignments';

      case 'profile':
      case 'settings':
        return '/(tabs)/profile';

      case 'events':
        return '/(tabs)/events';

      case 'transport':
        return '/(tabs)/transport';

      case 'results':
      case 'progress_report':
        return '/(tabs)/results';

      case 'timetable':
      case 'exams':
      case 'exam_timetable':
      case 'calendar':
        return '/(tabs)/timetable';

      case 'leave_request':
        return '/(tabs)/leave-request';

      case 'messages':
        return '/(tabs)/messages';

      case 'support':
        return '/(tabs)/support';

      case 'appointments':
        return '/(tabs)/appointments';

      case 'digital_content':
      case 'library':
      case 'online_classes':
        return '/(tabs)/digital-content';

      // Modules that don't have dedicated screens yet - route to dashboard
      case 'products':
      case 'online_exams':
      case 'menu':
      case 'day_care':
      case 'showcase':
      case 'social_media':
      default:
        return '/(tabs)/dashboard';
    }
  }

  /**
   * Get theme configuration
   */
  getTheme() {
    return this.currentConfig.theme;
  }

  /**
   * Get current school code
   */
  getSchoolCode(): string {
    return this.schoolCode;
  }
}

export const configManager = ConfigManager.getInstance();