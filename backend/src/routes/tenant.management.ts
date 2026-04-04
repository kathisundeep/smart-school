import express from 'express';
import bcrypt from 'bcrypt';
import { body, validationResult } from 'express-validator';
import { superAdminOnly } from '../middleware/auth.multitenant';
import { generateUniqueUsername } from '../lib/username-utils';
import { getMasterPrisma } from '../lib/prisma-master';

const router = express.Router();
const prisma = getMasterPrisma();

// All routes require super admin authentication
router.use(superAdminOnly);

// ============================================
// TENANT MANAGEMENT
// ============================================

// List all tenants
router.get('/tenants', async (req, res) => {
  try {
    const tenants = await prisma.tenant.findMany({
      include: {
        _count: {
          select: {
            users: true,
            schools: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(tenants);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch tenants', error });
  }
});

// Get tenant details
router.get('/tenants/:id', async (req, res) => {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        schools: true,
        users: {
          where: { role: { code: 'admin' } },
          include: { role: true }
        },
        _count: {
          select: {
            users: true,
            schools: true,
            roles: true
          }
        }
      }
    });

    if (!tenant) {
      return res.status(404).json({ message: 'Tenant not found' });
    }

    res.json(tenant);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch tenant', error });
  }
});

// Create new tenant with initial setup
router.post('/tenants', [
  body('code').notEmpty().matches(/^[A-Z0-9]+$/),
  body('name').notEmpty(),
  body('email').isEmail(),
  body('phone').notEmpty(),
  body('adminEmail').isEmail(),
  body('adminPassword').isLength({ min: 8 }),
  body('adminName').notEmpty(),
  body('subscriptionPlan').isIn(['basic', 'premium', 'enterprise'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const {
      code, name, email, phone, address, city, state, country, zipCode,
      adminEmail, adminPassword, adminName,
      subscriptionPlan, trialDays = 30
    } = req.body;

    const superAdmin = (req as any).superAdmin;

    // Check if tenant code already exists
    const existingTenant = await prisma.tenant.findUnique({
      where: { code }
    });

    if (existingTenant) {
      return res.status(400).json({ message: 'Tenant code already exists' });
    }

    // Start transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create tenant
      const tenant = await tx.tenant.create({
        data: {
          code,
          name,
          email,
          phone,
          address,
          city,
          state,
          country,
          zipCode,
          subscriptionPlan,
          trialEndsAt: new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000),
          createdById: superAdmin.id,
          settings: JSON.stringify({
            dateFormat: 'DD/MM/YYYY',
            timeFormat: '12h',
            currency: 'INR',
            timezone: 'Asia/Kolkata'
          }),
          features: JSON.stringify({
            maxSchools: subscriptionPlan === 'basic' ? 1 : subscriptionPlan === 'premium' ? 5 : -1,
            maxUsers: subscriptionPlan === 'basic' ? 100 : subscriptionPlan === 'premium' ? 500 : -1,
            modules: ['basic', 'attendance', 'fees', 'exams']
          })
        }
      });

      // 2. Create default roles
      const roles = await tx.role.createMany({
        data: [
          {
            tenantId: tenant.id,
            code: 'admin',
            name: 'Administrator',
            description: 'Full system access within tenant',
            level: 1,
            isSystem: true
          },
          {
            tenantId: tenant.id,
            code: 'management',
            name: 'Management',
            description: 'School management and oversight',
            level: 10,
            isSystem: true
          },
          {
            tenantId: tenant.id,
            code: 'teacher',
            name: 'Teacher',
            description: 'Teaching staff with class access',
            level: 20,
            isSystem: true
          },
          {
            tenantId: tenant.id,
            code: 'staff',
            name: 'Staff',
            description: 'Non-teaching staff',
            level: 30,
            isSystem: true
          },
          {
            tenantId: tenant.id,
            code: 'student',
            name: 'Student',
            description: 'Students with limited access',
            level: 40,
            isSystem: true
          },
          {
            tenantId: tenant.id,
            code: 'parent',
            name: 'Parent',
            description: 'Parents with child-specific access',
            level: 50,
            isSystem: true
          },
          {
            tenantId: tenant.id,
            code: 'vendor',
            name: 'Vendor',
            description: 'External vendors and suppliers',
            level: 60,
            isSystem: true
          }
        ]
      });

      // 3. Get the admin role
      const adminRole = await tx.role.findFirst({
        where: { tenantId: tenant.id, code: 'admin' }
      });

      if (!adminRole) {
        throw new Error('Failed to create admin role');
      }

      // 4. Create permissions if they don't exist
      const permissions = generatePermissions();
      
      for (const perm of permissions) {
        await tx.permission.upsert({
          where: { code: perm.code },
          create: {
            code: perm.code,
            name: perm.name,
            module: perm.module,
            action: perm.action,
            isSystem: true
          },
          update: {}
        });
      }

      // 5. Assign all permissions to admin role
      const allPermissions = await tx.permission.findMany();
      
      await tx.rolePermission.createMany({
        data: allPermissions.map(p => ({
          roleId: adminRole.id,
          permissionId: p.id,
          granted: true
        })),
        skipDuplicates: true
      });

      // 6. Create default school (optional)
      const school = await tx.school.create({
        data: {
          tenantId: tenant.id,
          code: 'MAIN',
          name: name + ' - Main Campus',
          type: 'primary',
          email,
          phone,
          address
        }
      });

      // 7. Create admin user
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      
      const adminUser = await tx.user.create({
        data: {
          tenantId: tenant.id,
          schoolId: school.id,
          email: adminEmail,
          username: await generateUniqueUsername(tx, adminEmail),
          password: hashedPassword,
          name: adminName,
          phone,
          roleId: adminRole.id,
          isEmailVerified: true
        }
      });

      // 8. Create management profile for admin
      await tx.managementProfile.create({
        data: {
          userId: adminUser.id,
          designation: 'Administrator',
          department: 'Administration'
        }
      });

      return { tenant, adminUser, school };
    });

    res.json({
      message: 'Tenant created successfully',
      tenant: {
        id: result.tenant.id,
        code: result.tenant.code,
        name: result.tenant.name
      },
      adminUser: {
        id: result.adminUser.id,
        email: result.adminUser.email,
        username: result.adminUser.username
      },
      school: {
        id: result.school.id,
        code: result.school.code,
        name: result.school.name
      }
    });

  } catch (error) {
    console.error('Create tenant error:', error);
    res.status(500).json({ message: 'Failed to create tenant', error });
  }
});

// Update tenant
router.put('/tenants/:id', async (req, res) => {
  try {
    const tenant = await prisma.tenant.update({
      where: { id: parseInt(req.params.id) },
      data: {
        name: req.body.name,
        email: req.body.email,
        phone: req.body.phone,
        address: req.body.address,
        city: req.body.city,
        state: req.body.state,
        country: req.body.country,
        zipCode: req.body.zipCode,
        logo: req.body.logo,
        website: req.body.website
      }
    });

    res.json(tenant);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update tenant', error });
  }
});

// Update tenant subscription
router.put('/tenants/:id/subscription', async (req, res) => {
  try {
    const { subscriptionPlan, subscriptionEnd } = req.body;

    const tenant = await prisma.tenant.update({
      where: { id: parseInt(req.params.id) },
      data: {
        subscriptionPlan,
        subscriptionEnd: subscriptionEnd ? new Date(subscriptionEnd) : undefined,
        isTrial: false
      }
    });

    res.json({
      message: 'Subscription updated successfully',
      tenant
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update subscription', error });
  }
});

// Toggle tenant status
router.put('/tenants/:id/toggle-status', async (req, res) => {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: parseInt(req.params.id) }
    });

    if (!tenant) {
      return res.status(404).json({ message: 'Tenant not found' });
    }

    const updatedTenant = await prisma.tenant.update({
      where: { id: tenant.id },
      data: { isActive: !tenant.isActive }
    });

    res.json({
      message: `Tenant ${updatedTenant.isActive ? 'activated' : 'deactivated'} successfully`,
      tenant: updatedTenant
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to toggle tenant status', error });
  }
});

// Get tenant statistics
router.get('/tenants/:id/stats', async (req, res) => {
  try {
    const tenantId = parseInt(req.params.id);

    const stats = await prisma.$transaction([
      prisma.user.count({ where: { tenantId } }),
      prisma.school.count({ where: { tenantId } }),
      prisma.user.count({ where: { tenantId, role: { code: 'student' } } }),
      prisma.user.count({ where: { tenantId, role: { code: 'teacher' } } }),
      prisma.user.count({ where: { tenantId, role: { code: 'parent' } } }),
      prisma.auditLog.count({ where: { tenantId } })
    ]);

    res.json({
      totalUsers: stats[0],
      totalSchools: stats[1],
      totalStudents: stats[2],
      totalTeachers: stats[3],
      totalParents: stats[4],
      totalAuditLogs: stats[5]
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch tenant statistics', error });
  }
});

// Get tenant audit logs
router.get('/tenants/:id/audit-logs', async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const logs = await prisma.auditLog.findMany({
      where: { tenantId: parseInt(req.params.id) },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: Number(limit)
    });

    const total = await prisma.auditLog.count({
      where: { tenantId: parseInt(req.params.id) }
    });

    res.json({
      logs,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch audit logs', error });
  }
});

// ============================================
// ROLE & PERMISSION MANAGEMENT FOR TENANTS
// ============================================

// Assign permissions to tenant roles
router.post('/tenants/:tenantId/roles/:roleId/permissions', async (req, res) => {
  try {
    const { tenantId, roleId } = req.params;
    const { permissions } = req.body; // Array of permission codes

    // Verify role belongs to tenant
    const role = await prisma.role.findFirst({
      where: {
        id: parseInt(roleId),
        tenantId: parseInt(tenantId)
      }
    });

    if (!role) {
      return res.status(404).json({ message: 'Role not found' });
    }

    // Get permission IDs
    const permissionRecords = await prisma.permission.findMany({
      where: { code: { in: permissions } }
    });

    // Clear existing permissions
    await prisma.rolePermission.deleteMany({
      where: { roleId: role.id }
    });

    // Assign new permissions
    await prisma.rolePermission.createMany({
      data: permissionRecords.map(p => ({
        roleId: role.id,
        permissionId: p.id,
        granted: true
      }))
    });

    res.json({
      message: 'Permissions updated successfully',
      roleId: role.id,
      permissions: permissions.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update permissions', error });
  }
});

export default router;