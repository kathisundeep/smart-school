import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    tenantId: number;
    schoolId?: number;
    roleId: number;
    role: string;
    permissions?: string[];
  };
  tenant?: {
    id: number;
    code: string;
    name: string;
  };
}

// Verify JWT token and extract user info
export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret') as any;
    
    // Get user with role and tenant info
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        role: true,
        tenant: true,
        school: true,
        permissions: {
          include: { permission: true }
        }
      }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid or inactive user' });
    }

    // Check if tenant is active
    if (!user.tenant.isActive) {
      return res.status(403).json({ message: 'Tenant account is inactive' });
    }

    // Extract permissions
    const rolePermissions = await prisma.rolePermission.findMany({
      where: { roleId: user.roleId, granted: true },
      include: { permission: true }
    });

    const permissions = new Set<string>();
    
    // Add role permissions
    rolePermissions.forEach(rp => permissions.add(rp.permission.code));
    
    // Add user-specific permissions
    user.permissions
      .filter(up => up.granted)
      .forEach(up => permissions.add(up.permission.code));
    
    // Remove explicitly denied permissions
    user.permissions
      .filter(up => !up.granted)
      .forEach(up => permissions.delete(up.permission.code));

    req.user = {
      id: user.id,
      email: user.email,
      tenantId: user.tenantId,
      schoolId: user.schoolId || undefined,
      roleId: user.roleId,
      role: user.role.code,
      permissions: Array.from(permissions)
    };

    req.tenant = {
      id: user.tenant.id,
      code: user.tenant.code,
      name: user.tenant.name
    };

    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

// Check if user has specific permission
export const authorize = (...requiredPermissions: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Super admin bypass (if user has super admin role)
    if (req.user.role === 'super_admin') {
      return next();
    }

    // Check if user has any of the required permissions
    const hasPermission = requiredPermissions.some(permission => 
      req.user!.permissions?.includes(permission) || 
      req.user!.permissions?.includes('*') || // Wildcard permission
      req.user!.permissions?.includes(permission.split('.')[0] + '.*') // Module wildcard
    );

    if (!hasPermission) {
      return res.status(403).json({ 
        message: 'Insufficient permissions',
        required: requiredPermissions,
        userPermissions: req.user.permissions
      });
    }

    next();
  };
};

// Check if user has specific role
export const requireRole = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'Insufficient role privileges',
        required: roles,
        userRole: req.user.role
      });
    }

    next();
  };
};

// Tenant isolation middleware
export const tenantIsolation = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || !req.tenant) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  // Add tenant filter to all Prisma queries in this request
  // This is a simplified example - in production, you might want to use Prisma middleware
  req.query = {
    ...req.query,
    where: {
      ...((req.query as any)?.where || {}),
      tenantId: req.user.tenantId
    }
  };

  next();
};

// School isolation middleware (for multi-school tenants)
export const schoolIsolation = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || !req.user.schoolId) {
    return res.status(403).json({ message: 'School context required' });
  }

  req.query = {
    ...req.query,
    where: {
      ...((req.query as any)?.where || {}),
      schoolId: req.user.schoolId
    }
  };

  next();
};

// Super admin only middleware
export const superAdminOnly = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret') as any;
    
    // Check if it's a super admin
    const superAdmin = await prisma.superAdmin.findUnique({
      where: { id: decoded.superAdminId }
    });

    if (!superAdmin || !superAdmin.isActive) {
      return res.status(403).json({ message: 'Super admin access required' });
    }

    (req as any).superAdmin = superAdmin;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

// Authenticate user with JWT
export const authenticateUser = async (req: any, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret') as any;
    
    // Get user with role
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        role: true,
        school: true
      }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid or inactive user' });
    }

    // Parse permissions from role
    const permissions = user.role.permissions as string[];

    req.user = {
      id: user.id,
      email: user.email,
      schoolId: user.schoolId,
      roleId: user.roleId,
      role: {
        name: user.role.name,
        permissions
      },
      firstName: user.firstName,
      lastName: user.lastName
    };

    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

// Check if user has specific permission
export const checkPermission = (permission: string) => {
  return (req: any, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const userPermissions = req.user.role.permissions || [];
    
    if (!userPermissions.includes(permission) && !userPermissions.includes('*')) {
      return res.status(403).json({ 
        message: 'Insufficient permissions',
        required: permission,
        userPermissions
      });
    }

    next();
  };
};

// Authenticate super admin
export const authenticateSuperAdmin = superAdminOnly;

// Authenticate school admin
export const authenticateSchoolAdmin = async (req: any, res: Response, next: NextFunction) => {
  await authenticateUser(req, res, () => {
    if (!req.user || !['ADMIN', 'MANAGEMENT'].includes(req.user.role.name)) {
      return res.status(403).json({ message: 'Admin or Management access required' });
    }
    next();
  });
};

// Generate permission list for seeding
export const generatePermissions = () => {
  const modules = [
    'users', 'roles', 'permissions', 'schools', 'departments', 'classes',
    'students', 'teachers', 'staff', 'parents', 'vendors', 'management',
    'enquiries', 'admissions', 'fees', 'attendance', 'timetable', 'exams',
    'homework', 'library', 'transport', 'hostel', 'events', 'notifications',
    'reports', 'settings', 'audit'
  ];

  const actions = ['create', 'read', 'update', 'delete', 'manage'];
  
  const permissions: { code: string; name: string; module: string; action: string }[] = [];
  
  modules.forEach(module => {
    actions.forEach(action => {
      permissions.push({
        code: `${module}.${action}`,
        name: `${action.charAt(0).toUpperCase() + action.slice(1)} ${module}`,
        module,
        action
      });
    });
  });

  // Add special permissions
  permissions.push(
    { code: 'dashboard.view', name: 'View Dashboard', module: 'dashboard', action: 'view' },
    { code: 'reports.export', name: 'Export Reports', module: 'reports', action: 'export' },
    { code: 'bulk.import', name: 'Bulk Import Data', module: 'bulk', action: 'import' },
    { code: 'bulk.export', name: 'Bulk Export Data', module: 'bulk', action: 'export' },
    { code: 'api.access', name: 'API Access', module: 'api', action: 'access' }
  );

  return permissions;
};