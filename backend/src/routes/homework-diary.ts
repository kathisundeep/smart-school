import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateUser, checkPermission } from '../middleware/auth.multitenant';

const router = express.Router();

// ============================================
// HOMEWORK MANAGEMENT
// ============================================

// Get homework for a class
router.get('/homework', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { classSectionId, subjectId, dueDate, page = 1, limit = 20 } = req.query;

  try {
    const where: any = { schoolId: req.user.schoolId };

    // Filter based on user role
    if (req.user.role.name === 'TEACHER') {
      const teacher = await prisma.teacher.findUnique({
        where: { userId: req.user.id }
      });
      where.teacherId = teacher?.id;
    } else if (req.user.role.name === 'PARENT') {
      // Get parent's children
      const parent = await prisma.parent.findUnique({
        where: { userId: req.user.id }
      });
      
      const children = await prisma.parentStudent.findMany({
        where: { parentId: parent?.id },
        select: { student: { select: { classSectionId: true } } }
      });
      
      where.classSectionId = {
        in: children.map(c => c.student.classSectionId)
      };
    }

    if (classSectionId) {
      where.classSectionId = parseInt(classSectionId as string);
    }

    if (subjectId) {
      where.subjectId = parseInt(subjectId as string);
    }

    if (dueDate) {
      const date = new Date(dueDate as string);
      where.dueDate = {
        gte: new Date(date.setHours(0, 0, 0, 0)),
        lte: new Date(date.setHours(23, 59, 59, 999))
      };
    }

    const [homework, total] = await Promise.all([
      prisma.homework.findMany({
        where,
        include: {
          classSection: {
            include: {
              class: true,
              section: true
            }
          },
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
          },
          _count: {
            select: {
              submissions: true
            }
          }
        },
        skip: (parseInt(page as string) - 1) * parseInt(limit as string),
        take: parseInt(limit as string),
        orderBy: { dueDate: 'desc' }
      }),
      prisma.homework.count({ where })
    ]);

    res.json({
      homework,
      pagination: {
        total,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch homework', error });
  }
});

// Get single homework details
router.get('/homework/:id', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;

  try {
    const homework = await prisma.homework.findFirst({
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
        subject: true,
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
        submissions: {
          include: {
            student: true
          }
        }
      }
    });

    if (!homework) {
      return res.status(404).json({ message: 'Homework not found' });
    }

    res.json(homework);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch homework details', error });
  }
});

// Create homework
router.post('/homework', [
  authenticateUser,
  checkPermission('homework.manage'),
  body('classSectionId').isInt(),
  body('subjectId').isInt(),
  body('title').notEmpty(),
  body('description').notEmpty(),
  body('dueDate').isISO8601()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { classSectionId, subjectId, title, description, dueDate, attachments } = req.body;

  try {
    // Get teacher ID
    const teacher = await prisma.teacher.findUnique({
      where: { userId: req.user.id }
    });

    if (!teacher) {
      return res.status(403).json({ message: 'Only teachers can create homework' });
    }

    // Check if teacher is assigned to this class/subject
    const assignment = await prisma.teacherAssignment.findFirst({
      where: {
        teacherId: teacher.id,
        classSectionId,
        OR: [
          { subjectId },
          { subjectId: null } // Class teacher can assign any subject
        ]
      }
    });

    if (!assignment) {
      return res.status(403).json({ message: 'Not authorized to create homework for this class/subject' });
    }

    const homework = await prisma.homework.create({
      data: {
        schoolId: req.user.schoolId,
        classSectionId,
        subjectId,
        teacherId: teacher.id,
        title,
        description,
        dueDate: new Date(dueDate),
        attachments: attachments || []
      },
      include: {
        classSection: {
          include: {
            class: true,
            section: true
          }
        },
        subject: true
      }
    });

    // Create notification for parents
    const students = await prisma.student.findMany({
      where: {
        classSectionId,
        status: 'active'
      },
      include: {
        parents: {
          include: {
            parent: true
          }
        }
      }
    });

    const parentUserIds = new Set<number>();
    students.forEach(student => {
      student.parents.forEach(ps => {
        parentUserIds.add(ps.parent.userId);
      });
    });

    await Promise.all(
      Array.from(parentUserIds).map(userId =>
        prisma.notification.create({
          data: {
            schoolId: req.user.schoolId,
            userId,
            title: 'New Homework Assigned',
            message: `${title} - Due: ${new Date(dueDate).toLocaleDateString()}`,
            type: 'info',
            category: 'homework',
            metadata: { homeworkId: homework.id }
          }
        })
      )
    );

    res.status(201).json({
      message: 'Homework created successfully',
      homework
    });
  } catch (error) {
    console.error('Error creating homework:', error);
    res.status(500).json({ message: 'Failed to create homework', error });
  }
});

// Update homework
router.put('/homework/:id', [
  authenticateUser,
  checkPermission('homework.manage')
], async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;
  const updates = req.body;

  try {
    // Check if teacher owns this homework
    const teacher = await prisma.teacher.findUnique({
      where: { userId: req.user.id }
    });

    const homework = await prisma.homework.findFirst({
      where: {
        id: parseInt(id),
        teacherId: teacher?.id
      }
    });

    if (!homework) {
      return res.status(403).json({ message: 'Not authorized to update this homework' });
    }

    const updated = await prisma.homework.update({
      where: { id: parseInt(id) },
      data: updates,
      include: {
        classSection: {
          include: {
            class: true,
            section: true
          }
        },
        subject: true
      }
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update homework', error });
  }
});

// Submit homework (for students via parent app)
router.post('/homework/:id/submit', [
  authenticateUser,
  body('studentId').isInt()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;
  const { studentId, content, attachments } = req.body;

  try {
    // Check if parent has access to this student
    if (req.user.role.name === 'PARENT') {
      const parent = await prisma.parent.findUnique({
        where: { userId: req.user.id }
      });

      const link = await prisma.parentStudent.findFirst({
        where: {
          parentId: parent?.id,
          studentId
        }
      });

      if (!link) {
        return res.status(403).json({ message: 'Not authorized for this student' });
      }
    }

    // Check if submission already exists
    const existing = await prisma.homeworkSubmission.findFirst({
      where: {
        homeworkId: parseInt(id),
        studentId
      }
    });

    let submission;
    if (existing) {
      submission = await prisma.homeworkSubmission.update({
        where: { id: existing.id },
        data: {
          content,
          attachments: attachments || [],
          submittedAt: new Date()
        }
      });
    } else {
      submission = await prisma.homeworkSubmission.create({
        data: {
          homeworkId: parseInt(id),
          studentId,
          content,
          attachments: attachments || [],
          submittedAt: new Date()
        }
      });
    }

    res.json({
      message: 'Homework submitted successfully',
      submission
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to submit homework', error });
  }
});

// Grade homework submission
router.put('/homework/:id/submissions/:submissionId/grade', [
  authenticateUser,
  checkPermission('homework.manage'),
  body('grade').notEmpty()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const { submissionId } = req.params;
  const { grade, feedback } = req.body;

  try {
    const submission = await prisma.homeworkSubmission.update({
      where: { id: parseInt(submissionId) },
      data: {
        grade,
        feedback,
        gradedAt: new Date()
      },
      include: {
        student: true,
        homework: {
          include: {
            subject: true
          }
        }
      }
    });

    // Notify parent about grading
    const parents = await prisma.parentStudent.findMany({
      where: { studentId: submission.studentId },
      include: { parent: true }
    });

    await Promise.all(
      parents.map(ps =>
        prisma.notification.create({
          data: {
            schoolId: req.user.schoolId,
            userId: ps.parent.userId,
            title: 'Homework Graded',
            message: `${submission.homework.title} has been graded: ${grade}`,
            type: 'info',
            category: 'homework',
            metadata: { 
              homeworkId: submission.homeworkId,
              submissionId: submission.id,
              grade 
            }
          }
        })
      )
    );

    res.json({
      message: 'Homework graded successfully',
      submission
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to grade homework', error });
  }
});

// ============================================
// DIARY MANAGEMENT
// ============================================

// Get diary entries
router.get('/diary', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { classSectionId, studentId, date, page = 1, limit = 20 } = req.query;

  try {
    const where: any = { schoolId: req.user.schoolId };

    // Filter based on user role
    if (req.user.role.name === 'TEACHER') {
      const teacher = await prisma.teacher.findUnique({
        where: { userId: req.user.id }
      });
      where.teacherId = teacher?.id;
    } else if (req.user.role.name === 'PARENT') {
      // Get parent's children
      const parent = await prisma.parent.findUnique({
        where: { userId: req.user.id }
      });
      
      const children = await prisma.parentStudent.findMany({
        where: { parentId: parent?.id },
        select: { studentId: true }
      });
      
      where.OR = [
        { studentId: { in: children.map(c => c.studentId) } },
        { 
          AND: [
            { studentId: null },
            { 
              classSection: {
                students: {
                  some: {
                    id: { in: children.map(c => c.studentId) }
                  }
                }
              }
            }
          ]
        }
      ];
    }

    if (classSectionId) {
      where.classSectionId = parseInt(classSectionId as string);
    }

    if (studentId) {
      where.studentId = parseInt(studentId as string);
    }

    if (date) {
      const searchDate = new Date(date as string);
      where.date = {
        gte: new Date(searchDate.setHours(0, 0, 0, 0)),
        lte: new Date(searchDate.setHours(23, 59, 59, 999))
      };
    }

    const [entries, total] = await Promise.all([
      prisma.diaryEntry.findMany({
        where,
        include: {
          classSection: {
            include: {
              class: true,
              section: true
            }
          },
          student: true,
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
        },
        skip: (parseInt(page as string) - 1) * parseInt(limit as string),
        take: parseInt(limit as string),
        orderBy: { date: 'desc' }
      }),
      prisma.diaryEntry.count({ where })
    ]);

    res.json({
      entries,
      pagination: {
        total,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch diary entries', error });
  }
});

// Create diary entry
router.post('/diary', [
  authenticateUser,
  checkPermission('diary.manage'),
  body('classSectionId').isInt(),
  body('date').isISO8601(),
  body('content').notEmpty(),
  body('type').isIn(['general', 'specific'])
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { classSectionId, studentId, date, type, content } = req.body;

  try {
    // Get teacher ID
    const teacher = await prisma.teacher.findUnique({
      where: { userId: req.user.id }
    });

    if (!teacher) {
      return res.status(403).json({ message: 'Only teachers can create diary entries' });
    }

    // Check if teacher is assigned to this class
    const assignment = await prisma.teacherAssignment.findFirst({
      where: {
        teacherId: teacher.id,
        classSectionId
      }
    });

    if (!assignment) {
      return res.status(403).json({ message: 'Not authorized to create diary for this class' });
    }

    const diaryEntry = await prisma.diaryEntry.create({
      data: {
        schoolId: req.user.schoolId,
        classSectionId,
        studentId: studentId || null,
        teacherId: teacher.id,
        date: new Date(date),
        type,
        content
      },
      include: {
        classSection: {
          include: {
            class: true,
            section: true
          }
        },
        student: true
      }
    });

    // Notify parents
    if (type === 'specific' && studentId) {
      const parents = await prisma.parentStudent.findMany({
        where: { studentId },
        include: { parent: true }
      });

      await Promise.all(
        parents.map(ps =>
          prisma.notification.create({
            data: {
              schoolId: req.user.schoolId,
              userId: ps.parent.userId,
              title: 'New Diary Entry',
              message: 'A new diary entry has been added for your child',
              type: 'info',
              category: 'diary',
              metadata: { diaryEntryId: diaryEntry.id }
            }
          })
        )
      );
    } else if (type === 'general') {
      // Notify all parents in the class
      const students = await prisma.student.findMany({
        where: {
          classSectionId,
          status: 'active'
        },
        include: {
          parents: {
            include: { parent: true }
          }
        }
      });

      const parentUserIds = new Set<number>();
      students.forEach(student => {
        student.parents.forEach(ps => {
          parentUserIds.add(ps.parent.userId);
        });
      });

      await Promise.all(
        Array.from(parentUserIds).map(userId =>
          prisma.notification.create({
            data: {
              schoolId: req.user.schoolId,
              userId,
              title: 'New Class Diary Entry',
              message: 'A new diary entry has been added for the class',
              type: 'info',
              category: 'diary',
              metadata: { diaryEntryId: diaryEntry.id }
            }
          })
        )
      );
    }

    res.status(201).json({
      message: 'Diary entry created successfully',
      diaryEntry
    });
  } catch (error) {
    console.error('Error creating diary entry:', error);
    res.status(500).json({ message: 'Failed to create diary entry', error });
  }
});

// Mark diary as viewed by parent
router.post('/diary/:id/acknowledge', [
  authenticateUser,
  body('remarks').optional()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;
  const { remarks } = req.body;

  try {
    if (req.user.role.name !== 'PARENT') {
      return res.status(403).json({ message: 'Only parents can acknowledge diary entries' });
    }

    const diaryEntry = await prisma.diaryEntry.update({
      where: { id: parseInt(id) },
      data: {
        viewedByParent: true,
        viewedAt: new Date(),
        parentRemarks: remarks
      }
    });

    res.json({
      message: 'Diary entry acknowledged',
      diaryEntry
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to acknowledge diary entry', error });
  }
});

export default router;