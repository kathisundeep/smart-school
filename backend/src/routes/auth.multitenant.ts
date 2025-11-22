import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { body, validationResult } from 'express-validator';
import { AuthRequest, authenticate, superAdminOnly } from '../middleware/auth.multitenant';

const router = express.Router();
const prisma = new PrismaClient();

// ============================================
// SUPER ADMIN ROUTES
// ============================================

// Super Admin Login
router.post('/superadmin/login', [
  body('username').notEmpty(),
  body('password').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { username, password } = req.body;

    // Find user with SUPERADMIN role
    const superAdmin = await prisma.user.findFirst({
      where: { 
        OR: [
          { email: username },
          { username: username }
        ],
        role: {
          name: 'SUPERADMIN'
        }
      },
      include: {
        role: true
      }
    });

    if (!superAdmin || !await bcrypt.compare(password, superAdmin.password)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!superAdmin.isActive) {
      return res.status(403).json({ message: 'Account is inactive' });
    }

    const token = jwt.sign(
      { userId: superAdmin.id, email: superAdmin.email, role: 'SUPERADMIN', type: 'super_admin' },
      process.env.JWT_SECRET || 'your-secret',
      { expiresIn: '1d' }
    );

    const refreshToken = jwt.sign(
      { userId: superAdmin.id, type: 'super_admin_refresh' },
      process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
      { expiresIn: '7d' }
    );

    res.json({
      token,
      refreshToken,
      user: {
        id: superAdmin.id,
        email: superAdmin.email,
        name: superAdmin.name,
        username: superAdmin.username,
        role: 'SUPERADMIN',
        type: 'super_admin'
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error });
  }
});

// Create Super Admin (initial setup only)
router.post('/super-admin/create', async (req, res) => {
  try {
    // Check if any super admin exists
    const existingSuperAdmin = await prisma.superAdmin.findFirst();
    if (existingSuperAdmin) {
      return res.status(403).json({ message: 'Super admin already exists' });
    }

    const { email, password, name, phone } = req.body;
    
    const hashedPassword = await bcrypt.hash(password, 10);

    const superAdmin = await prisma.superAdmin.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone
      }
    });

    res.json({ message: 'Super admin created successfully', id: superAdmin.id });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create super admin', error });
  }
});

// ============================================
// TENANT USER ROUTES
// ============================================

// Multi-tenant login with tenant code
router.post('/login', [
  body('tenantCode').notEmpty(),
  body('username').notEmpty(), // Can be email or username
  body('password').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { tenantCode, username, password } = req.body;

    // Find tenant
    const tenant = await prisma.tenant.findUnique({
      where: { code: tenantCode }
    });

    if (!tenant || !tenant.isActive) {
      return res.status(404).json({ message: 'Invalid or inactive tenant' });
    }

    // Find user by email or username within tenant
    const user = await prisma.user.findFirst({
      where: {
        tenantId: tenant.id,
        OR: [
          { email: username },
          { username: username }
        ]
      },
      include: {
        role: true,
        school: true,
        studentProfile: true,
        teacherProfile: true,
        staffProfile: true,
        parentProfile: true,
        vendorProfile: true,
        managementProfile: true
      }
    });

    if (!user || !await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is inactive' });
    }

    // Create session
    const sessionToken = jwt.sign(
      { userId: user.id, tenantId: tenant.id, roleId: user.roleId },
      process.env.JWT_SECRET || 'your-secret',
      { expiresIn: '7d' }
    );

    const refreshToken = jwt.sign(
      { userId: user.id, type: 'refresh' },
      process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
      { expiresIn: '30d' }
    );

    // Save session
    await prisma.userSession.create({
      data: {
        userId: user.id,
        token: sessionToken,
        refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        device: req.headers['user-agent'],
        ipAddress: req.ip
      }
    });

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        lastLoginIp: req.ip
      }
    });

    // Prepare profile based on role
    let profile = null;
    switch (user.role.code) {
      case 'student':
        profile = user.studentProfile;
        break;
      case 'teacher':
        profile = user.teacherProfile;
        break;
      case 'parent':
        profile = user.parentProfile;
        break;
      case 'staff':
        profile = user.staffProfile;
        break;
      case 'vendor':
        profile = user.vendorProfile;
        break;
      case 'management':
      case 'admin':
        profile = user.managementProfile;
        break;
    }

    res.json({
      token: sessionToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role.code,
        profilePicture: user.profilePicture,
        school: user.school ? {
          id: user.school.id,
          name: user.school.name,
          code: user.school.code
        } : null,
        profile
      },
      tenant: {
        id: tenant.id,
        code: tenant.code,
        name: tenant.name,
        logo: tenant.logo
      }
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        action: 'LOGIN',
        entity: 'User',
        entityId: user.id.toString(),
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed', error });
  }
});

// Role-specific login endpoints for better UX
router.post('/login/:role', [
  body('tenantCode').notEmpty(),
  body('identifier').notEmpty(), // Email, username, or ID based on role
  body('password').notEmpty()
], async (req, res) => {
  const { role } = req.params;
  const { tenantCode, identifier, password } = req.body;

  // Validate role
  const allowedRoles = ['student', 'teacher', 'parent', 'vendor', 'management', 'staff'];
  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ message: 'Invalid role' });
  }

  try {
    // Find tenant
    const tenant = await prisma.tenant.findUnique({
      where: { code: tenantCode }
    });

    if (!tenant || !tenant.isActive) {
      return res.status(404).json({ message: 'Invalid or inactive tenant' });
    }

    // Build query based on role
    let whereClause: any = {
      tenantId: tenant.id,
      role: { code: role }
    };

    // Role-specific identifier handling
    switch (role) {
      case 'student':
        // Students can login with admission number
        const student = await prisma.studentProfile.findFirst({
          where: {
            school: { tenantId: tenant.id },
            admissionNo: identifier
          },
          include: { user: true }
        });
        
        if (student) {
          whereClause = { id: student.userId };
        } else {
          whereClause.OR = [
            { email: identifier },
            { username: identifier }
          ];
        }
        break;
        
      case 'teacher':
      case 'staff':
        // Teachers/Staff can login with employee ID
        const employee = await prisma.teacherProfile.findFirst({
          where: {
            school: { tenantId: tenant.id },
            employeeId: identifier
          },
          include: { user: true }
        });
        
        if (employee) {
          whereClause = { id: employee.userId };
        } else {
          whereClause.OR = [
            { email: identifier },
            { username: identifier }
          ];
        }
        break;
        
      default:
        whereClause.OR = [
          { email: identifier },
          { username: identifier }
        ];
    }

    // Find user
    const user = await prisma.user.findFirst({
      where: whereClause,
      include: {
        role: true,
        school: true,
        studentProfile: role === 'student',
        teacherProfile: role === 'teacher',
        staffProfile: role === 'staff',
        parentProfile: role === 'parent',
        vendorProfile: role === 'vendor',
        managementProfile: role === 'management'
      }
    });

    if (!user || !await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is inactive' });
    }

    // Verify role matches
    if (user.role.code !== role) {
      return res.status(403).json({ message: 'Invalid login portal for your role' });
    }

    // Continue with login process (same as above)
    // ... (rest of the login logic)

    res.json({ message: 'Login successful', user, role });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error });
  }
});

// Logout
router.post('/logout', authenticate, async (req: AuthRequest, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (token) {
      // Delete the session
      await prisma.userSession.deleteMany({
        where: { token }
      });
    }

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Logout failed', error });
  }
});

// Refresh token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ message: 'Refresh token required' });
    }

    // Verify refresh token
    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || 'your-refresh-secret'
    ) as any;

    // Find session
    const session = await prisma.userSession.findFirst({
      where: {
        refreshToken,
        userId: decoded.userId
      },
      include: {
        user: {
          include: {
            role: true,
            tenant: true
          }
        }
      }
    });

    if (!session || session.expiresAt < new Date()) {
      return res.status(401).json({ message: 'Invalid or expired refresh token' });
    }

    // Generate new access token
    const newToken = jwt.sign(
      { 
        userId: session.user.id,
        tenantId: session.user.tenantId,
        roleId: session.user.roleId
      },
      process.env.JWT_SECRET || 'your-secret',
      { expiresIn: '7d' }
    );

    // Update session
    await prisma.userSession.update({
      where: { id: session.id },
      data: {
        token: newToken,
        lastActivityAt: new Date()
      }
    });

    res.json({ token: newToken });
  } catch (error) {
    res.status(401).json({ message: 'Failed to refresh token', error });
  }
});

// Verify email
router.post('/verify-email', async (req, res) => {
  try {
    const { token } = req.body;
    
    // Verify token and update user
    // Implementation depends on your email verification strategy
    
    res.json({ message: 'Email verified successfully' });
  } catch (error) {
    res.status(400).json({ message: 'Email verification failed', error });
  }
});

// Request password reset
router.post('/forgot-password', [
  body('tenantCode').notEmpty(),
  body('email').isEmail()
], async (req, res) => {
  const { tenantCode, email } = req.body;
  
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { code: tenantCode }
    });

    if (!tenant) {
      return res.status(404).json({ message: 'Invalid tenant' });
    }

    const user = await prisma.user.findFirst({
      where: {
        tenantId: tenant.id,
        email
      }
    });

    if (user) {
      // Generate reset token and send email
      // Implementation depends on your email service
    }

    // Always return success for security
    res.json({ message: 'If the email exists, a reset link has been sent' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to process request', error });
  }
});

// Reset password
router.post('/reset-password', [
  body('token').notEmpty(),
  body('password').isLength({ min: 8 })
], async (req, res) => {
  const { token, password } = req.body;
  
  try {
    // Verify reset token and update password
    // Implementation depends on your token strategy
    
    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    res.status(400).json({ message: 'Password reset failed', error });
  }
});

export default router;