import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    sub: number;
    role: string;
    roleId: number;
    email: string;
    name?: string;
    permissions?: string[];
  };
}

export async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const auth = req.headers.authorization;
    if (!auth) {
      return res.status(401).json({ error: 'Missing token', success: false });
    }

    const parts = auth.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({ error: 'Invalid authorization format', success: false });
    }

    const payload: any = jwt.verify(parts[1], JWT_SECRET);
    
    // Load user permissions
    const rolePermissions = await prisma.rolePermission.findMany({
      where: { roleId: payload.roleId },
      include: { permission: true }
    });
    
    const permissions = rolePermissions.map(rp => rp.permission.name);
    
    req.user = {
      id: payload.sub,
      ...payload,
      permissions
    };
    
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token', success: false });
  }
}

// Export with alias for consistency
export const authenticate = authMiddleware;

export function requirePermission(permissionName: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized', success: false });
    }
    
    // Super admin has all permissions
    if (req.user.role === 'SUPER_ADMIN') {
      return next();
    }
    
    if (!req.user.permissions?.includes(permissionName)) {
      return res.status(403).json({ 
        error: 'Forbidden',
        message: `You don't have permission to ${permissionName}`,
        success: false 
      });
    }
    
    next();
  };
}

export function requireRole(roles: string | string[]) {
  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized', success: false });
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Forbidden',
        message: `This action requires one of the following roles: ${allowedRoles.join(', ')}`,
        success: false 
      });
    }
    
    next();
  };
}