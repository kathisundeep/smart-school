export interface SchoolBranding {
  schoolName: string;
  logo: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  cardColor: string;
}

export interface ThemeConfig {
  dark: {
    backgroundColor: string;
    cardColor: string;
    textColor: string;
    primaryColor: string;
    secondaryColor: string;
  };
}

export interface LanguageLabels {
  [key: string]: string;
}

export interface Labels {
  en: LanguageLabels;
  hi?: LanguageLabels;
  te?: LanguageLabels;
}

export interface ModulePermissions {
  [role: string]: string[];
}

export interface ModuleOrder {
  [role: string]: string[];
}

export interface ModulesConfig {
  enabled: string[];
  rolePermissions: ModulePermissions;
  moduleOrder: ModuleOrder;
}

export interface SchoolConfig {
  branding: SchoolBranding;
  labels: Labels;
  modules: ModulesConfig;
  theme?: ThemeConfig;
}

export type UserRole = 'student' | 'parent' | 'teacher' | 'management' | 'admin' | 'super_admin' | 'principal' | 'vendor' | 'transport';

export interface User {
  id: string | number;
  email: string;
  name: string;
  role: UserRole;
  schoolCode?: string;
  tenantId?: number;
  profilePicture?: string;
  preferredLanguage?: string;
  avatar?: string;
  lastLogin?: string;
  isActive?: boolean;
  grade?: string;
  section?: string;
  children?: string[];
  subject?: string;
  classes?: string[];
  position?: string;
}

export interface ModuleItem {
  id: string;
  labelKey: string;
  icon: string;
  route: string;
  color?: string;
  badge?: string | number;
  enabled: boolean;
  order: number;
}