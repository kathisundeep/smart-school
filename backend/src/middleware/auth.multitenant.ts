import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getMasterPrisma } from '../lib/prisma-master';
import { tenantRegistry, SchoolPrismaClient } from '../lib/tenant-registry';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    tenantCode: string;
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
  prisma?: SchoolPrismaClient; // School-specific Prisma client
}

/**
 * Authenticate a tenant user.
 * Decodes JWT → resolves tenant → attaches school PrismaClient to req.prisma
 */
export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret') as any;

    const tenantCode = decoded.tenantCode;
    if (!tenantCode) {
      return res.status(401).json({ message: 'Invalid token: missing tenant' });
    }

    // Get school-specific PrismaClient
    const schoolPrisma = tenantRegistry.getClient(tenantCode);
    req.prisma = schoolPrisma;

    // Query user from school DB
    const user = await schoolPrisma.user.findUnique({
      where: { id: decoded.userId },
      include: { role: true, school: true },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid or inactive user' });
    }

    const tenantInfo = tenantRegistry.getTenantInfo(tenantCode);

    req.user = {
      id: user.id,
      email: user.email,
      tenantCode,
      schoolId: user.schoolId || undefined,
      roleId: user.roleId,
      role: user.role.code || user.role.name.toLowerCase(),
    };

    req.tenant = tenantInfo
      ? { id: tenantInfo.id, code: tenantInfo.code, name: tenantInfo.name }
      : undefined;

    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

/**
 * Super admin only — validates against master DB.
 */
export const superAdminOnly = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret') as any;
    if (decoded.type !== 'super_admin') {
      return res.status(403).json({ message: 'Super admin access required' });
    }

    const master = getMasterPrisma();
    const superAdmin = await master.superAdmin.findUnique({
      where: { id: decoded.superAdminId },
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

/**
 * Check if user has specific role.
 */
export const requireRole = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient role privileges' });
    }
    next();
  };
};

/**
 * Alias for authenticate — used in existing route files.
 */
export const authenticateUser = authenticate;
export const authenticateSuperAdmin = superAdminOnly;

export const authenticateSchoolAdmin = async (req: any, res: Response, next: NextFunction) => {
  await authenticate(req, res, () => {
    if (!req.user || !['admin', 'management', 'ADMIN', 'MANAGEMENT'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Admin or Management access required' });
    }
    next();
  });
};

export const authorize = (...requiredPermissions: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ message: 'Authentication required' });
    // For now allow all authenticated users — permissions can be enforced later
    next();
  };
};

export const checkPermission = authorize;
export const tenantIsolation = (_req: Request, _res: Response, next: NextFunction) => next();
export const schoolIsolation = (_req: Request, _res: Response, next: NextFunction) => next();
