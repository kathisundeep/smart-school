import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateUser, checkPermission } from '../middleware/auth.multitenant';

const router = express.Router();

// ============================================
// ACADEMIC YEAR MANAGEMENT
// ============================================

// Get all academic years
router.get('/academic-years', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const academicYears = await prisma.academicYear.findMany({
      where: { schoolId: req.user.schoolId },
      orderBy: { startDate: 'desc' }
    });

    res.json(academicYears);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch academic years', error });
  }
});

// Create academic year
router.post('/academic-years', [
  authenticateUser,
  checkPermission('academic.manage'),
  body('name').notEmpty(),
  body('startDate').isISO8601(),
  body('endDate').isISO8601()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, startDate, endDate } = req.body;

  try {
    // Check if academic year already exists
    const existing = await prisma.academicYear.findFirst({
      where: {
        schoolId: req.user.schoolId,
        name
      }
    });

    if (existing) {
      return res.status(400).json({ message: 'Academic year already exists' });
    }

    const academicYear = await prisma.academicYear.create({
      data: {
        schoolId: req.user.schoolId,
        name,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        isCurrent: false
      }
    });

    res.status(201).json(academicYear);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create academic year', error });
  }
});

// Set current academic year
router.post('/academic-years/:id/set-current', [
  authenticateUser,
  checkPermission('academic.manage')
], async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;

  try {
    // First, unset all current academic years
    await prisma.academicYear.updateMany({
      where: {
        schoolId: req.user.schoolId,
        isCurrent: true
      },
      data: { isCurrent: false }
    });

    // Set the selected one as current
    const academicYear = await prisma.academicYear.update({
      where: {
        id: parseInt(id),
        schoolId: req.user.schoolId
      },
      data: { isCurrent: true }
    });

    res.json(academicYear);
  } catch (error) {
    res.status(500).json({ message: 'Failed to set current academic year', error });
  }
});

// ============================================
// CLASS MANAGEMENT
// ============================================

// Get all classes
router.get('/classes', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { academicYearId } = req.query;

  try {
    const where: any = { schoolId: req.user.schoolId };
    
    if (academicYearId) {
      where.academicYearId = parseInt(academicYearId as string);
    }

    const classes = await prisma.class.findMany({
      where,
      include: {
        academicYear: true,
        classSections: {
          include: {
            section: true,
            _count: {
              select: { students: true }
            }
          }
        }
      },
      orderBy: { order: 'asc' }
    });

    res.json(classes);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch classes', error });
  }
});

// Create class
router.post('/classes', [
  authenticateUser,
  checkPermission('academic.manage'),
  body('name').notEmpty(),
  body('code').notEmpty(),
  body('academicYearId').isInt(),
  body('order').isInt()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, code, academicYearId, order } = req.body;

  try {
    // Check if class code already exists
    const existing = await prisma.class.findFirst({
      where: {
        schoolId: req.user.schoolId,
        academicYearId,
        code
      }
    });

    if (existing) {
      return res.status(400).json({ message: 'Class code already exists for this academic year' });
    }

    const classData = await prisma.class.create({
      data: {
        schoolId: req.user.schoolId,
        academicYearId,
        name,
        code,
        order
      }
    });

    res.status(201).json(classData);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create class', error });
  }
});

// ============================================
// SECTION MANAGEMENT
// ============================================

// Get all sections
router.get('/sections', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const sections = await prisma.section.findMany({
      where: { schoolId: req.user.schoolId },
      orderBy: { name: 'asc' }
    });

    res.json(sections);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch sections', error });
  }
});

// Create section
router.post('/sections', [
  authenticateUser,
  checkPermission('academic.manage'),
  body('name').notEmpty()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name } = req.body;

  try {
    // Check if section already exists
    const existing = await prisma.section.findFirst({
      where: {
        schoolId: req.user.schoolId,
        name
      }
    });

    if (existing) {
      return res.status(400).json({ message: 'Section already exists' });
    }

    const section = await prisma.section.create({
      data: {
        schoolId: req.user.schoolId,
        name
      }
    });

    res.status(201).json(section);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create section', error });
  }
});

// ============================================
// CLASS-SECTION MANAGEMENT
// ============================================

// Create class-section combination
router.post('/class-sections', [
  authenticateUser,
  checkPermission('academic.manage'),
  body('classId').isInt(),
  body('sectionId').isInt(),
  body('maxStrength').optional().isInt()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { classId, sectionId, roomNumber, maxStrength } = req.body;

  try {
    // Check if combination already exists
    const existing = await prisma.classSection.findFirst({
      where: {
        classId,
        sectionId
      }
    });

    if (existing) {
      return res.status(400).json({ message: 'Class-Section combination already exists' });
    }

    const classSection = await prisma.classSection.create({
      data: {
        schoolId: req.user.schoolId,
        classId,
        sectionId,
        roomNumber,
        maxStrength: maxStrength || 40
      },
      include: {
        class: true,
        section: true
      }
    });

    res.status(201).json(classSection);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create class-section', error });
  }
});

// Get class-sections with details
router.get('/class-sections', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { classId, includeStudents } = req.query;

  try {
    const where: any = { schoolId: req.user.schoolId };
    
    if (classId) {
      where.classId = parseInt(classId as string);
    }

    const classSections = await prisma.classSection.findMany({
      where,
      include: {
        class: true,
        section: true,
        _count: {
          select: {
            students: true,
            teacherAssignments: true
          }
        },
        students: includeStudents === 'true' ? {
          include: {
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
          }
        } : false
      }
    });

    res.json(classSections);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch class-sections', error });
  }
});

// ============================================
// SUBJECT MANAGEMENT
// ============================================

// Get subjects for a class
router.get('/classes/:classId/subjects', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { classId } = req.params;

  try {
    const subjects = await prisma.subject.findMany({
      where: {
        schoolId: req.user.schoolId,
        classId: parseInt(classId)
      },
      orderBy: { name: 'asc' }
    });

    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch subjects', error });
  }
});

// Create subject
router.post('/subjects', [
  authenticateUser,
  checkPermission('academic.manage'),
  body('classId').isInt(),
  body('name').notEmpty(),
  body('code').notEmpty(),
  body('type').isIn(['mandatory', 'optional'])
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { classId, name, code, type } = req.body;

  try {
    // Check if subject code already exists for this class
    const existing = await prisma.subject.findFirst({
      where: {
        schoolId: req.user.schoolId,
        classId,
        code
      }
    });

    if (existing) {
      return res.status(400).json({ message: 'Subject code already exists for this class' });
    }

    const subject = await prisma.subject.create({
      data: {
        schoolId: req.user.schoolId,
        classId,
        name,
        code,
        type
      }
    });

    res.status(201).json(subject);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create subject', error });
  }
});

// ============================================
// TEACHER ASSIGNMENT
// ============================================

// Get teacher assignments
router.get('/teacher-assignments', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { teacherId, classSectionId } = req.query;

  try {
    const where: any = { schoolId: req.user.schoolId };
    
    if (teacherId) {
      where.teacherId = parseInt(teacherId as string);
    }
    
    if (classSectionId) {
      where.classSectionId = parseInt(classSectionId as string);
    }

    const assignments = await prisma.teacherAssignment.findMany({
      where,
      include: {
        teacher: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        },
        classSection: {
          include: {
            class: true,
            section: true
          }
        },
        subject: true
      }
    });

    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch teacher assignments', error });
  }
});

// Assign teacher to class
router.post('/teacher-assignments', [
  authenticateUser,
  checkPermission('teachers.manage'),
  body('teacherId').isInt(),
  body('classSectionId').isInt(),
  body('subjectId').optional().isInt(),
  body('isClassTeacher').optional().isBoolean()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { teacherId, classSectionId, subjectId, isClassTeacher } = req.body;

  try {
    // Check if assignment already exists
    const existing = await prisma.teacherAssignment.findFirst({
      where: {
        teacherId,
        classSectionId,
        subjectId: subjectId || null
      }
    });

    if (existing) {
      return res.status(400).json({ message: 'Teacher assignment already exists' });
    }

    // If assigning as class teacher, remove any existing class teacher
    if (isClassTeacher) {
      await prisma.teacherAssignment.updateMany({
        where: {
          classSectionId,
          isClassTeacher: true
        },
        data: { isClassTeacher: false }
      });
    }

    const assignment = await prisma.teacherAssignment.create({
      data: {
        schoolId: req.user.schoolId,
        teacherId,
        classSectionId,
        subjectId,
        isClassTeacher: isClassTeacher || false
      },
      include: {
        teacher: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        },
        classSection: {
          include: {
            class: true,
            section: true
          }
        },
        subject: true
      }
    });

    res.status(201).json(assignment);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create teacher assignment', error });
  }
});

// Remove teacher assignment
router.delete('/teacher-assignments/:id', [
  authenticateUser,
  checkPermission('teachers.manage')
], async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;

  try {
    await prisma.teacherAssignment.delete({
      where: {
        id: parseInt(id),
        schoolId: req.user.schoolId
      }
    });

    res.json({ message: 'Teacher assignment removed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to remove teacher assignment', error });
  }
});

export default router;