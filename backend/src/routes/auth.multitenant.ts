import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { getMasterPrisma } from '../lib/prisma-master';
import { tenantRegistry } from '../lib/tenant-registry';
import { authenticate, AuthRequest } from '../middleware/auth.multitenant';

const router = express.Router();

// ============================================
// SUPER ADMIN LOGIN (uses master DB)
// ============================================

router.post('/superadmin/login', [
  body('username').notEmpty(),
  body('password').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { username, password } = req.body;
    const master = getMasterPrisma();

    const superAdmin = await master.superAdmin.findFirst({
      where: { OR: [{ email: username }, { name: username }] },
    });

    if (!superAdmin || !await bcrypt.compare(password, superAdmin.password)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!superAdmin.isActive) {
      return res.status(403).json({ message: 'Account is inactive' });
    }

    const token = jwt.sign(
      { superAdminId: superAdmin.id, email: superAdmin.email, type: 'super_admin' },
      process.env.JWT_SECRET || 'your-secret',
      { expiresIn: '1d' },
    );

    res.json({
      token,
      user: {
        id: superAdmin.id,
        email: superAdmin.email,
        name: superAdmin.name,
        role: 'SUPERADMIN',
        type: 'super_admin',
      },
    });
  } catch (error) {
    console.error('Super admin login error:', error);
    res.status(500).json({ message: 'Login failed' });
  }
});

// Create Super Admin (initial setup only)
router.post('/super-admin/create', async (req, res) => {
  try {
    const master = getMasterPrisma();
    const existing = await master.superAdmin.findFirst();
    if (existing) {
      return res.status(403).json({ message: 'Super admin already exists' });
    }

    const { email, password, name, phone } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const superAdmin = await master.superAdmin.create({
      data: { email, password: hashedPassword, name, phone },
    });

    res.json({ message: 'Super admin created successfully', id: superAdmin.id });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create super admin', error });
  }
});

// ============================================
// TENANT USER LOGIN (resolves school DB)
// ============================================

router.post('/login', [
  body('tenantCode').notEmpty(),
  body('username').notEmpty(),
  body('password').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { tenantCode, username, password } = req.body;

    // 1. Check tenant exists in master DB
    const tenantInfo = tenantRegistry.getTenantInfo(tenantCode);
    if (!tenantInfo) {
      return res.status(404).json({ message: 'Invalid school code' });
    }

    // 2. Get school-specific PrismaClient
    const schoolPrisma = tenantRegistry.getClient(tenantCode);

    // 3. Find user by email or username in school DB
    const user = await schoolPrisma.user.findFirst({
      where: {
        OR: [
          { email: username },
          { username: username },
        ],
      },
      include: {
        role: true,
        school: true,
        studentProfile: true,
        teacherProfile: true,
        staffProfile: true,
        parentProfile: true,
        vendorProfile: true,
        managementProfile: true,
      },
    });

    if (!user || !await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is inactive' });
    }

    // 4. Create JWT with tenantCode embedded
    const token = jwt.sign(
      { userId: user.id, tenantCode: tenantInfo.code, roleId: user.roleId },
      process.env.JWT_SECRET || 'your-secret',
      { expiresIn: '7d' },
    );

    const refreshToken = jwt.sign(
      { userId: user.id, tenantCode: tenantInfo.code, type: 'refresh' },
      process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
      { expiresIn: '30d' },
    );

    // 5. Save session in school DB
    await schoolPrisma.userSession.create({
      data: {
        userId: user.id,
        token,
        refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        device: req.headers['user-agent'],
        ipAddress: req.ip,
      },
    });

    // 6. Update last login
    await schoolPrisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), lastLoginIp: req.ip },
    });

    // 7. Build profile based on role
    const roleCode = user.role.code || user.role.name.toLowerCase();
    let profile = null;
    switch (roleCode) {
      case 'student': profile = user.studentProfile; break;
      case 'teacher': profile = user.teacherProfile; break;
      case 'parent': profile = user.parentProfile; break;
      case 'staff': profile = user.staffProfile; break;
      case 'vendor': profile = user.vendorProfile; break;
      case 'management':
      case 'admin':
      case 'principal':
        profile = user.managementProfile; break;
    }

    res.json({
      token,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: roleCode,
        profilePicture: user.profilePicture,
        school: user.school ? { id: user.school.id, name: user.school.name } : null,
        profile,
      },
      tenant: {
        id: tenantInfo.id,
        code: tenantInfo.code,
        name: tenantInfo.name,
      },
    });

    // 8. Audit log
    await schoolPrisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'LOGIN',
        entity: 'User',
        entityId: user.id.toString(),
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed' });
  }
});

// ============================================
// LOGOUT
// ============================================

router.post('/logout', authenticate, async (req: AuthRequest, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token && req.prisma) {
      await req.prisma.userSession.deleteMany({ where: { token } });
    }
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Logout failed' });
  }
});

// ============================================
// REFRESH TOKEN
// ============================================

router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ message: 'Refresh token required' });

    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
    ) as any;

    const schoolPrisma = tenantRegistry.getClient(decoded.tenantCode);

    const session = await schoolPrisma.userSession.findFirst({
      where: { refreshToken, userId: decoded.userId },
    });

    if (!session || session.expiresAt < new Date()) {
      return res.status(401).json({ message: 'Invalid or expired refresh token' });
    }

    const newToken = jwt.sign(
      { userId: decoded.userId, tenantCode: decoded.tenantCode, roleId: decoded.roleId },
      process.env.JWT_SECRET || 'your-secret',
      { expiresIn: '7d' },
    );

    await schoolPrisma.userSession.update({
      where: { id: session.id },
      data: { token: newToken, lastActivityAt: new Date() },
    });

    res.json({ token: newToken });
  } catch (error) {
    res.status(401).json({ message: 'Failed to refresh token' });
  }
});

// ============================================
// FORGOT / RESET PASSWORD (stubs)
// ============================================

router.post('/forgot-password', async (_req, res) => {
  res.json({ message: 'If the email exists, a reset link has been sent' });
});

router.post('/reset-password', async (_req, res) => {
  res.json({ message: 'Password reset successfully' });
});

export default router;
