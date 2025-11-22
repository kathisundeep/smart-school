import { SchoolConfig, UserRole, ModuleItem } from '@/types/config';
import defaultConfig from './schools/default.json';
import velocityConfig from './schools/velocity-high-school.json';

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
        case 'velocity-high-school':
          config = velocityConfig as SchoolConfig;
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
      absenteeism: '📊'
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
   * Get the route for a specific module based on user role
   */
  private getModuleRoute(moduleId: string, userRole: UserRole): string {
    const rolePrefix = userRole === 'super_admin' ? '/super-admin' : `/${userRole}`;
    
    switch (moduleId) {
      case 'dashboard':
        return `${rolePrefix}/dashboard`;
      case 'attendance':
        return `${rolePrefix}/attendance`;
      case 'assignments':
      case 'homework':
        return `${rolePrefix}/assignments`;
      case 'timetable':
        return `${rolePrefix}/timetable`;
      case 'fees':
        return `${rolePrefix}/fees`;
      case 'transport':
        return `${rolePrefix}/transport`;
      case 'notifications':
        return `${rolePrefix}/notifications`;
      case 'profile':
        return `${rolePrefix}/profile`;
      case 'settings':
        return `${rolePrefix}/settings`;
      case 'exams':
      case 'exam_timetable':
        return `${rolePrefix}/exams`;
      case 'results':
        return `${rolePrefix}/results`;
      case 'library':
        return `${rolePrefix}/library`;
      case 'events':
        return `${rolePrefix}/events`;
      case 'leave_request':
        return `${rolePrefix}/leave-requests`;
      case 'circular':
      case 'announcements':
        return `${rolePrefix}/announcements`;
      case 'digital_content':
        return `${rolePrefix}/digital-content`;
      case 'support':
        return `${rolePrefix}/support`;
      case 'calendar':
        return `${rolePrefix}/calendar`;
      case 'online_classes':
        return `${rolePrefix}/online-classes`;
      case 'classwork':
        return `${rolePrefix}/classwork`;
      case 'discipline':
        return `${rolePrefix}/discipline`;
      case 'products':
        return `${rolePrefix}/products`;
      case 'appointments':
        return `${rolePrefix}/appointments`;
      case 'progress_report':
        return `${rolePrefix}/progress-reports`;
      case 'online_exams':
        return `${rolePrefix}/online-exams`;
      case 'menu':
        return `${rolePrefix}/menu`;
      case 'day_care':
        return `${rolePrefix}/day-care`;
      case 'showcase':
        return `${rolePrefix}/showcase`;
      case 'social_media':
        return `${rolePrefix}/social-media`;
      case 'absenteeism':
        return `${rolePrefix}/absenteeism`;
      default:
        return `${rolePrefix}/${moduleId}`;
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