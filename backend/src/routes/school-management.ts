import express from 'express';
import bcrypt from 'bcrypt';
import { body, validationResult } from 'express-validator';
import { authenticateSuperAdmin, authenticateSchoolAdmin, authenticate } from '../middleware/auth.multitenant';
import { isValidUsername, checkUsername, generateUniqueUsername } from '../lib/username-utils';

const router = express.Router();

// ============================================
// SUPER ADMIN ROUTES - SCHOOL MANAGEMENT
// ============================================

// Get all schools
router.get('/schools', authenticateSuperAdmin, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const schools = await prisma.school.findMany({
      include: {
        _count: {
          select: {
            users: true,
            students: true,
            teachers: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(schools);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch schools', error });
  }
});

// Create new school
router.post('/schools', [
  authenticateSuperAdmin,
  body('code').notEmpty().isAlphanumeric().isUppercase(),
  body('name').notEmpty(),
  body('email').isEmail(),
  body('phone').notEmpty(),
  body('address').notEmpty(),
  body('city').notEmpty(),
  body('state').notEmpty(),
  body('country').notEmpty(),
  body('zipCode').notEmpty(),
  body('adminEmail').isEmail(),
  body('adminPassword').isLength({ min: 8 }),
  body('adminFirstName').notEmpty(),
  body('adminLastName').notEmpty(),
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    code, name, email, phone, address, city, state, country, zipCode,
    logo, primaryColor, secondaryColor, accentColor,
    subscriptionPlan, maxStudents, maxTeachers,
    adminEmail, adminPassword, adminFirstName, adminLastName, adminPhone
  } = req.body;

  try {
    // Check if school code already exists
    const existingSchool = await prisma.school.findUnique({
      where: { code }
    });

    if (existingSchool) {
      return res.status(400).json({ message: 'School code already exists' });
    }

    // Create school with admin user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create school
      const school = await tx.school.create({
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
          logo,
          primaryColor: primaryColor || '#1976d2',
          secondaryColor: secondaryColor || '#424242',
          accentColor: accentColor || '#ff9800',
          subscriptionPlan: subscriptionPlan || 'basic',
          maxStudents: maxStudents || 500,
          maxTeachers: maxTeachers || 50,
          createdById: req.user.superAdminId,
          isTrial: true,
          trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days trial
        }
      });

      // Create default roles for the school
      const adminRole = await tx.role.create({
        data: {
          schoolId: school.id,
          name: 'ADMIN',
          displayName: 'Administrator',
          description: 'Full access to all school features',
          permissions: JSON.stringify([
            'school.manage',
            'users.manage',
            'students.manage',
            'teachers.manage',
            'attendance.manage',
            'homework.manage',
            'events.manage',
            'fees.manage',
            'reports.view'
          ]),
          isSystem: true
        }
      });

      // Create other default roles
      const roles = await Promise.all([
        tx.role.create({
          data: {
            schoolId: school.id,
            name: 'MANAGEMENT',
            displayName: 'Management',
            description: 'Manage academic and administrative tasks',
            permissions: JSON.stringify([
              'students.manage',
              'teachers.view',
              'attendance.view',
              'events.manage',
              'reports.view'
            ]),
            isSystem: true
          }
        }),
        tx.role.create({
          data: {
            schoolId: school.id,
            name: 'TEACHER',
            displayName: 'Teacher',
            description: 'Manage classes and students',
            permissions: JSON.stringify([
              'students.view',
              'attendance.manage',
              'homework.manage',
              'diary.manage',
              'progress.manage',
              'chat.manage'
            ]),
            isSystem: true
          }
        }),
        tx.role.create({
          data: {
            schoolId: school.id,
            name: 'PARENT',
            displayName: 'Parent',
            description: 'View child information',
            permissions: JSON.stringify([
              'children.view',
              'attendance.view',
              'homework.view',
              'diary.view',
              'progress.view',
              'fees.view',
              'chat.create'
            ]),
            isSystem: true
          }
        }),
        tx.role.create({
          data: {
            schoolId: school.id,
            name: 'VENDOR',
            displayName: 'Vendor',
            description: 'Manage vendor services',
            permissions: JSON.stringify([
              'services.manage',
              'invoices.manage'
            ]),
            isSystem: true
          }
        })
      ]);

      // Create default academic year
      const academicYear = await tx.academicYear.create({
        data: {
          schoolId: school.id,
          name: '2024-2025',
          startDate: new Date('2024-04-01'),
          endDate: new Date('2025-03-31'),
          isCurrent: true
        }
      });

      // Create admin user
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      const adminUser = await tx.user.create({
        data: {
          schoolId: school.id,
          email: adminEmail,
          username: await generateUniqueUsername(tx, adminEmail),
          password: hashedPassword,
          firstName: adminFirstName,
          lastName: adminLastName,
          phone: adminPhone,
          roleId: adminRole.id,
          isActive: true,
          emailVerified: true
        }
      });

      // Create admin profile
      await tx.admin.create({
        data: {
          userId: adminUser.id,
          department: 'Administration'
        }
      });

      return { school, adminUser };
    });

    res.status(201).json({
      message: 'School created successfully',
      school: result.school,
      adminUser: {
        email: result.adminUser.email,
        name: `${result.adminUser.firstName} ${result.adminUser.lastName}`
      }
    });

  } catch (error) {
    console.error('Error creating school:', error);
    res.status(500).json({ message: 'Failed to create school', error });
  }
});

// Update school
router.put('/schools/:id', authenticateSuperAdmin, async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;
  const updates = req.body;

  try {
    const school = await prisma.school.update({
      where: { id: parseInt(id) },
      data: updates
    });

    res.json(school);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update school', error });
  }
});

// Toggle school status
router.post('/schools/:id/toggle-status', authenticateSuperAdmin, async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;

  try {
    const school = await prisma.school.findUnique({
      where: { id: parseInt(id) }
    });

    if (!school) {
      return res.status(404).json({ message: 'School not found' });
    }

    const updatedSchool = await prisma.school.update({
      where: { id: parseInt(id) },
      data: { isActive: !school.isActive }
    });

    res.json(updatedSchool);
  } catch (error) {
    res.status(500).json({ message: 'Failed to toggle school status', error });
  }
});

// Get school dashboard stats
router.get('/schools/:id/stats', authenticateSuperAdmin, async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;

  try {
    const [users, students, teachers, classes] = await Promise.all([
      prisma.user.count({ where: { schoolId: parseInt(id) } }),
      prisma.student.count({ where: { schoolId: parseInt(id) } }),
      prisma.teacher.count({ where: { schoolId: parseInt(id) } }),
      prisma.class.count({ where: { schoolId: parseInt(id) } })
    ]);

    res.json({ users, students, teachers, classes });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch school stats', error });
  }
});

// ============================================
// SCHOOL ADMIN ROUTES - USER MANAGEMENT
// ============================================

// Get all users in school
router.get('/:schoolId/users', authenticateSchoolAdmin, async (req, res) => {
  const prisma = (req as any).prisma;
  const { schoolId } = req.params;
  const { role, search, page = 1, limit = 20 } = req.query;

  try {
    const where: any = { schoolId: parseInt(schoolId) };
    
    if (role) {
      where.role = { name: role };
    }
    
    if (search) {
      where.OR = [
        { email: { contains: search as string } },
        { firstName: { contains: search as string } },
        { lastName: { contains: search as string } }
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          role: true,
          adminProfile: true,
          managementProfile: true,
          teacherProfile: true,
          parentProfile: {
            include: {
              children: {
                include: {
                  student: true
                }
              }
            }
          },
          vendorProfile: true
        },
        skip: (parseInt(page as string) - 1) * parseInt(limit as string),
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where })
    ]);

    res.json({
      users,
      pagination: {
        total,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch users', error });
  }
});

// Check username availability + suggestions
router.get('/:schoolId/check-username/:username', authenticate, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const { username } = req.params;
    const lowerUsername = username.toLowerCase();

    // Validate format
    const validation = isValidUsername(lowerUsername);
    if (!validation.valid) {
      return res.status(400).json({ available: false, error: validation.error });
    }

    // Check availability
    const result = await checkUsername(prisma, lowerUsername);
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Failed to check username', error });
  }
});

// Create user (Admin/Management can create any user type)
router.post('/:schoolId/users', [
  authenticateSchoolAdmin,
  body('email').isEmail(),
  body('firstName').notEmpty(),
  body('lastName').notEmpty(),
  body('roleId').isInt(),
  body('password').isLength({ min: 8 })
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { schoolId } = req.params;
  const {
    email, firstName, lastName, phone, roleId, password,
    // Role-specific data
    employeeId, department, designation, qualification, specialization, experience,
    occupation, companyName, vendorType
  } = req.body;

  try {
    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        schoolId: parseInt(schoolId),
        email
      }
    });

    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // Get role details
    const role = await prisma.role.findUnique({
      where: { id: roleId }
    });

    if (!role || role.schoolId !== parseInt(schoolId)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    // Handle username: validate if provided, auto-generate if not
    let finalUsername = req.body.username?.toLowerCase();
    if (finalUsername) {
      const validation = isValidUsername(finalUsername);
      if (!validation.valid) {
        return res.status(400).json({ message: validation.error });
      }
      const availability = await checkUsername(prisma, finalUsername);
      if (!availability.available) {
        return res.status(409).json({
          message: 'Username already taken',
          suggestions: availability.suggestions,
        });
      }
    } else {
      finalUsername = await generateUniqueUsername(prisma, email);
    }

    // Create user with role-specific profile
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await prisma.$transaction(async (tx: any) => {
      const user = await tx.user.create({
        data: {
          schoolId: parseInt(schoolId),
          email,
          username: finalUsername,
          password: hashedPassword,
          name: `${firstName} ${lastName}`.trim(),
          phone,
          roleId,
          isActive: true
        }
      });

      // Create role-specific profile
      let profile;
      switch (role.name) {
        case 'MANAGEMENT':
          profile = await tx.management.create({
            data: {
              userId: user.id,
              employeeId: employeeId || `MGT${Date.now()}`,
              department: department || 'Administration',
              designation: designation || 'Manager',
              joiningDate: new Date()
            }
          });
          break;

        case 'TEACHER':
          profile = await tx.teacher.create({
            data: {
              userId: user.id,
              schoolId: parseInt(schoolId),
              employeeId: employeeId || `TCH${Date.now()}`,
              qualification: qualification || '',
              specialization: specialization || [],
              experience: experience || 0,
              joiningDate: new Date()
            }
          });
          break;

        case 'PARENT':
          profile = await tx.parent.create({
            data: {
              userId: user.id,
              schoolId: parseInt(schoolId),
              occupation
            }
          });
          break;

        case 'VENDOR':
          profile = await tx.vendor.create({
            data: {
              userId: user.id,
              schoolId: parseInt(schoolId),
              vendorType: vendorType || 'general',
              companyName: companyName || ''
            }
          });
          break;
      }

      return { user, profile };
    });

    res.status(201).json({
      message: 'User created successfully',
      user: result.user
    });

  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ message: 'Failed to create user', error });
  }
});

// Update user
router.put('/:schoolId/users/:userId', authenticateSchoolAdmin, async (req, res) => {
  const prisma = (req as any).prisma;
  const { schoolId, userId } = req.params;
  const updates = req.body;

  try {
    // Remove password from updates if present (use separate endpoint for password change)
    delete updates.password;

    const user = await prisma.user.update({
      where: {
        id: parseInt(userId),
        schoolId: parseInt(schoolId)
      },
      data: updates
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update user', error });
  }
});

// Toggle user status
router.post('/:schoolId/users/:userId/toggle-status', authenticateSchoolAdmin, async (req, res) => {
  const prisma = (req as any).prisma;
  const { schoolId, userId } = req.params;

  try {
    const user = await prisma.user.findFirst({
      where: {
        id: parseInt(userId),
        schoolId: parseInt(schoolId)
      }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: parseInt(userId) },
      data: { isActive: !user.isActive }
    });

    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ message: 'Failed to toggle user status', error });
  }
});

export default router;