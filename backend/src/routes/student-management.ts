import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateUser, checkPermission } from '../middleware/auth.multitenant';
import bcrypt from 'bcrypt';
import { generateUniqueUsername } from '../lib/username-utils';

const router = express.Router();

// ============================================
// STUDENT MANAGEMENT
// ============================================

// Get all students
router.get('/students', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { classSectionId, academicYearId, search, status, page = 1, limit = 20 } = req.query;

  try {
    const where: any = { schoolId: req.user.schoolId };
    
    if (classSectionId) {
      where.classSectionId = parseInt(classSectionId as string);
    }
    
    if (academicYearId) {
      where.academicYearId = parseInt(academicYearId as string);
    }
    
    if (status) {
      where.status = status;
    }
    
    if (search) {
      where.OR = [
        { firstName: { contains: search as string, mode: 'insensitive' } },
        { lastName: { contains: search as string, mode: 'insensitive' } },
        { admissionNumber: { contains: search as string } },
        { rollNumber: { contains: search as string } }
      ];
    }

    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
        include: {
          classSection: {
            include: {
              class: true,
              section: true
            }
          },
          parents: {
            include: {
              parent: {
                include: {
                  user: {
                    select: {
                      firstName: true,
                      lastName: true,
                      email: true,
                      phone: true
                    }
                  }
                }
              }
            }
          }
        },
        skip: (parseInt(page as string) - 1) * parseInt(limit as string),
        take: parseInt(limit as string),
        orderBy: [
          { classSection: { class: { order: 'asc' } } },
          { rollNumber: 'asc' }
        ]
      }),
      prisma.student.count({ where })
    ]);

    res.json({
      students,
      pagination: {
        total,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch students', error });
  }
});

// Get single student details
router.get('/students/:id', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;

  try {
    const student = await prisma.student.findFirst({
      where: {
        id: parseInt(id),
        schoolId: req.user.schoolId
      },
      include: {
        classSection: {
          include: {
            class: true,
            section: true
          }
        },
        academicYear: true,
        parents: {
          include: {
            parent: {
              include: {
                user: true
              }
            }
          }
        },
        attendances: {
          take: 30,
          orderBy: { attendance: { date: 'desc' } },
          include: {
            attendance: true
          }
        },
        homeworkSubmissions: {
          take: 10,
          orderBy: { homework: { dueDate: 'desc' } },
          include: {
            homework: {
              include: {
                subject: true,
                teacher: {
                  include: {
                    user: {
                      select: {
                        firstName: true,
                        lastName: true
                      }
                    }
                  }
                }
              }
            }
          }
        },
        progressReports: {
          include: {
            subject: true,
            teacher: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch student details', error });
  }
});

// Create student (Admission)
router.post('/students', [
  authenticateUser,
  checkPermission('students.manage'),
  body('firstName').notEmpty(),
  body('lastName').notEmpty(),
  body('dateOfBirth').isISO8601(),
  body('gender').isIn(['Male', 'Female', 'Other']),
  body('classSectionId').isInt(),
  body('academicYearId').isInt(),
  body('rollNumber').notEmpty(),
  body('address').notEmpty(),
  body('city').notEmpty(),
  body('state').notEmpty(),
  body('zipCode').notEmpty()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    firstName, lastName, dateOfBirth, gender, bloodGroup,
    classSectionId, academicYearId, rollNumber,
    email, phone, address, city, state, zipCode,
    // Parent details
    parentEmail, parentFirstName, parentLastName, parentPhone,
    relationship, occupation
  } = req.body;

  try {
    // Generate admission number
    const lastStudent = await prisma.student.findFirst({
      where: { schoolId: req.user.schoolId },
      orderBy: { admissionNumber: 'desc' }
    });

    const year = new Date().getFullYear();
    const sequence = lastStudent 
      ? parseInt(lastStudent.admissionNumber.slice(-4)) + 1 
      : 1;
    const admissionNumber = `ADM${year}${sequence.toString().padStart(4, '0')}`;

    // Check if roll number already exists in class
    const existingRoll = await prisma.student.findFirst({
      where: {
        schoolId: req.user.schoolId,
        academicYearId,
        classSectionId,
        rollNumber
      }
    });

    if (existingRoll) {
      return res.status(400).json({ message: 'Roll number already exists in this class' });
    }

    // Create student with parent in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create student
      const student = await tx.student.create({
        data: {
          schoolId: req.user.schoolId,
          academicYearId,
          classSectionId,
          admissionNumber,
          rollNumber,
          firstName,
          lastName,
          dateOfBirth: new Date(dateOfBirth),
          gender,
          bloodGroup,
          email,
          phone,
          address,
          city,
          state,
          zipCode,
          joiningDate: new Date()
        }
      });

      // Create or find parent
      let parentUser;
      let parent;

      if (parentEmail) {
        // Check if parent already exists
        parentUser = await tx.user.findFirst({
          where: {
            schoolId: req.user.schoolId,
            email: parentEmail
          }
        });

        if (!parentUser) {
          // Get parent role
          const parentRole = await tx.role.findFirst({
            where: {
              schoolId: req.user.schoolId,
              name: 'PARENT'
            }
          });

          if (!parentRole) {
            throw new Error('Parent role not found');
          }

          // Create parent user
          const hashedPassword = await bcrypt.hash(`${parentFirstName}@123`, 10);
          parentUser = await tx.user.create({
            data: {
              schoolId: req.user.schoolId,
              email: parentEmail,
              username: await generateUniqueUsername(tx, parentEmail),
              password: hashedPassword,
              firstName: parentFirstName,
              lastName: parentLastName,
              phone: parentPhone,
              roleId: parentRole.id,
              isActive: true
            }
          });

          // Create parent profile
          parent = await tx.parent.create({
            data: {
              userId: parentUser.id,
              schoolId: req.user.schoolId,
              occupation
            }
          });
        } else {
          // Get existing parent profile
          parent = await tx.parent.findUnique({
            where: { userId: parentUser.id }
          });
        }

        // Link parent to student
        await tx.parentStudent.create({
          data: {
            parentId: parent.id,
            studentId: student.id,
            relationship: relationship || 'Parent',
            isPrimary: true
          }
        });
      }

      return { student, parentUser };
    });

    res.status(201).json({
      message: 'Student admitted successfully',
      student: result.student,
      parent: result.parentUser ? {
        email: result.parentUser.email,
        temporaryPassword: `${parentFirstName}@123`
      } : null
    });

  } catch (error) {
    console.error('Error creating student:', error);
    res.status(500).json({ message: 'Failed to create student', error });
  }
});

// Update student
router.put('/students/:id', [
  authenticateUser,
  checkPermission('students.manage')
], async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;
  const updates = req.body;

  try {
    // Don't allow changing admission number
    delete updates.admissionNumber;
    delete updates.schoolId;

    const student = await prisma.student.update({
      where: {
        id: parseInt(id),
        schoolId: req.user.schoolId
      },
      data: updates,
      include: {
        classSection: {
          include: {
            class: true,
            section: true
          }
        }
      }
    });

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update student', error });
  }
});

// Promote students to next class
router.post('/students/promote', [
  authenticateUser,
  checkPermission('students.manage'),
  body('studentIds').isArray(),
  body('toClassSectionId').isInt(),
  body('toAcademicYearId').isInt()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { studentIds, toClassSectionId, toAcademicYearId } = req.body;

  try {
    // Update all selected students
    const result = await prisma.student.updateMany({
      where: {
        id: { in: studentIds },
        schoolId: req.user.schoolId
      },
      data: {
        classSectionId: toClassSectionId,
        academicYearId: toAcademicYearId
      }
    });

    res.json({
      message: `${result.count} students promoted successfully`
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to promote students', error });
  }
});

// ============================================
// PARENT-STUDENT LINKING
// ============================================

// Link existing parent to student
router.post('/students/:studentId/parents', [
  authenticateUser,
  checkPermission('students.manage'),
  body('parentEmail').isEmail(),
  body('relationship').notEmpty()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { studentId } = req.params;
  const { parentEmail, relationship, isPrimary } = req.body;

  try {
    // Find parent user
    const parentUser = await prisma.user.findFirst({
      where: {
        schoolId: req.user.schoolId,
        email: parentEmail,
        role: { name: 'PARENT' }
      },
      include: {
        parentProfile: true
      }
    });

    if (!parentUser || !parentUser.parentProfile) {
      return res.status(404).json({ message: 'Parent not found' });
    }

    // Check if already linked
    const existing = await prisma.parentStudent.findFirst({
      where: {
        parentId: parentUser.parentProfile.id,
        studentId: parseInt(studentId)
      }
    });

    if (existing) {
      return res.status(400).json({ message: 'Parent already linked to this student' });
    }

    // If setting as primary, unset other primary parents
    if (isPrimary) {
      await prisma.parentStudent.updateMany({
        where: {
          studentId: parseInt(studentId),
          isPrimary: true
        },
        data: { isPrimary: false }
      });
    }

    // Create link
    const link = await prisma.parentStudent.create({
      data: {
        parentId: parentUser.parentProfile.id,
        studentId: parseInt(studentId),
        relationship,
        isPrimary: isPrimary || false
      },
      include: {
        parent: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
                phone: true
              }
            }
          }
        }
      }
    });

    res.status(201).json(link);
  } catch (error) {
    res.status(500).json({ message: 'Failed to link parent to student', error });
  }
});

// Get parent's children (for parent portal)
router.get('/parents/children', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    // Check if user is a parent
    const parent = await prisma.parent.findUnique({
      where: { userId: req.user.id }
    });

    if (!parent) {
      return res.status(403).json({ message: 'Not a parent user' });
    }

    const children = await prisma.parentStudent.findMany({
      where: { parentId: parent.id },
      include: {
        student: {
          include: {
            classSection: {
              include: {
                class: true,
                section: true
              }
            },
            academicYear: true,
            attendances: {
              where: {
                attendance: {
                  date: {
                    gte: new Date(new Date().setDate(new Date().getDate() - 30))
                  }
                }
              },
              include: {
                attendance: true
              }
            }
          }
        }
      }
    });

    res.json(children);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch children', error });
  }
});

// Add child by admission number (for parent self-service)
router.post('/parents/add-child', [
  authenticateUser,
  body('admissionNumber').notEmpty(),
  body('relationship').notEmpty()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { admissionNumber, dateOfBirth, relationship } = req.body;

  try {
    // Check if user is a parent
    const parent = await prisma.parent.findUnique({
      where: { userId: req.user.id }
    });

    if (!parent) {
      return res.status(403).json({ message: 'Not a parent user' });
    }

    // Find student by admission number
    const student = await prisma.student.findFirst({
      where: {
        schoolId: req.user.schoolId,
        admissionNumber
      }
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Verify date of birth for security
    if (dateOfBirth) {
      const studentDob = new Date(student.dateOfBirth).toISOString().split('T')[0];
      const providedDob = new Date(dateOfBirth).toISOString().split('T')[0];
      
      if (studentDob !== providedDob) {
        return res.status(400).json({ message: 'Invalid student details' });
      }
    }

    // Check if already linked
    const existing = await prisma.parentStudent.findFirst({
      where: {
        parentId: parent.id,
        studentId: student.id
      }
    });

    if (existing) {
      return res.status(400).json({ message: 'Child already linked to your account' });
    }

    // Create link
    const link = await prisma.parentStudent.create({
      data: {
        parentId: parent.id,
        studentId: student.id,
        relationship,
        isPrimary: false
      },
      include: {
        student: {
          include: {
            classSection: {
              include: {
                class: true,
                section: true
              }
            }
          }
        }
      }
    });

    res.status(201).json({
      message: 'Child added successfully',
      child: link.student
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add child', error });
  }
});

export default router;