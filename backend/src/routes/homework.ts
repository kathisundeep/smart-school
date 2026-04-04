import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';

const router = Router();

// Configure multer for homework attachments
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = path.join(process.cwd(), 'uploads', 'homework');
    await fs.mkdir(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'hw-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max file size
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx|xls|xlsx|ppt|pptx|txt/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// Get all homework assignments
router.get('/', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { 
      page = 1, 
      limit = 20, 
      classId, 
      subjectId,
      status,
      dueDate,
      search,
      sortBy = 'dueDate',
      sortOrder = 'asc'
    } = req.query;
    
    const where: any = {};
    
    // Role-based filtering
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      include: { 
        role: true,
        studentProfile: true,
        teacherProfile: true
      }
    });
    
    if (user?.role.name === 'STUDENT') {
      // Students see only their class homework
      if (user.studentProfile) {
        where.classId = user.studentProfile.classId;
      }
    } else if (user?.role.name === 'TEACHER') {
      // Teachers see homework they created or for their assigned classes
      if (user.teacherProfile) {
        where.OR = [
          { createdById: req.user.sub },
          { classId: user.teacherProfile.classId }
        ];
      }
    } else if (user?.role.name === 'PARENT') {
      // Parents see homework for their children's classes
      const children = await prisma.parentStudentMapping.findMany({
        where: { parentId: req.user.sub },
        include: { student: true }
      });
      const classIds = [...new Set(children.map(c => c.student.classId))];
      where.classId = { in: classIds };
    }
    
    if (classId) {
      where.classId = Number(classId);
    }
    
    if (subjectId) {
      where.subjectId = Number(subjectId);
    }
    
    if (status) {
      if (status === 'upcoming') {
        where.dueDate = { gte: new Date() };
      } else if (status === 'overdue') {
        where.dueDate = { lt: new Date() };
      }
    }
    
    if (dueDate) {
      const date = new Date(dueDate as string);
      const nextDay = new Date(date);
      nextDay.setDate(date.getDate() + 1);
      
      where.dueDate = {
        gte: date,
        lt: nextDay
      };
    }
    
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { details: { contains: search } }
      ];
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [homework, total] = await Promise.all([
      prisma.homework.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          class: {
            select: {
              id: true,
              name: true,
              section: true
            }
          },
          subject: true,
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          attachments: true,
          submissions: user?.role.name === 'STUDENT' ? {
            where: { studentId: user.studentProfile?.id }
          } : undefined,
          _count: {
            select: {
              submissions: true
            }
          }
        },
        orderBy: { [sortBy]: sortOrder }
      }),
      prisma.homework.count({ where })
    ]);
    
    res.json({
      success: true,
      data: homework,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching homework:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get single homework with submissions
router.get('/:id', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const homework = await prisma.homework.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        class: true,
        subject: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            profilePicture: true
          }
        },
        attachments: true,
        submissions: {
          include: {
            student: {
              include: {
                user: {
                  select: {
                    name: true,
                    email: true,
                    profilePicture: true
                  }
                }
              }
            },
            attachments: true,
            feedback: {
              include: {
                gradedBy: {
                  select: {
                    name: true,
                    email: true
                  }
                }
              }
            }
          },
          orderBy: { submittedAt: 'desc' }
        }
      }
    });
    
    if (!homework) {
      return res.status(404).json({ error: 'Homework not found', success: false });
    }
    
    // Filter submissions based on role
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      include: { role: true, studentProfile: true }
    });
    
    if (user?.role.name === 'STUDENT' && homework.submissions) {
      // Students see only their own submission
      homework.submissions = homework.submissions.filter(
        s => s.studentId === user.studentProfile?.id
      );
    }
    
    res.json({ success: true, data: homework });
  } catch (error) {
    console.error('Error fetching homework:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create homework assignment
router.post('/', authMiddleware, requirePermission('homework.create'), upload.array('attachments', 5), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      title,
      details,
      dueDate,
      classId,
      subjectId,
      points = 100,
      type = 'assignment',
      instructions
    } = req.body;
    
    if (!title || !dueDate || !classId) {
      return res.status(400).json({ 
        error: 'Title, due date, and class are required', 
        success: false 
      });
    }
    
    // Validate due date is in future
    if (new Date(dueDate) <= new Date()) {
      return res.status(400).json({ 
        error: 'Due date must be in the future', 
        success: false 
      });
    }
    
    // Create homework
    const homework = await prisma.homework.create({
      data: {
        title,
        details,
        dueDate: new Date(dueDate),
        classId: Number(classId),
        subjectId: subjectId ? Number(subjectId) : undefined,
        points: Number(points),
        type,
        instructions,
        createdById: req.user.sub
      },
      include: {
        class: true,
        subject: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    // Handle attachments
    if (req.files && Array.isArray(req.files)) {
      await Promise.all(req.files.map(async (file: any) => {
        return prisma.homeworkAttachment.create({
          data: {
            homeworkId: homework.id,
            fileName: file.filename,
            originalName: file.originalname,
            filePath: `/uploads/homework/${file.filename}`,
            fileSize: file.size,
            mimeType: file.mimetype
          }
        });
      }));
    }
    
    // Send notifications to students
    const students = await prisma.studentProfile.findMany({
      where: { classId: Number(classId) },
      include: { user: true }
    });
    
    if (students.length > 0) {
      await prisma.notification.createMany({
        data: students.map(student => ({
          userId: student.userId,
          title: 'New Homework Assignment',
          message: `New ${type}: ${title} - Due ${new Date(dueDate).toLocaleDateString()}`,
          type: 'info',
          channel: 'in-app',
          metadata: {
            homeworkId: homework.id,
            classId,
            dueDate
          }
        }))
      });
    }
    
    res.status(201).json({ 
      success: true, 
      data: homework,
      message: 'Homework assignment created successfully'
    });
  } catch (error) {
    console.error('Error creating homework:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Update homework
router.put('/:id', authMiddleware, requirePermission('homework.update'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const homework = await prisma.homework.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!homework) {
      return res.status(404).json({ error: 'Homework not found', success: false });
    }
    
    // Check if user can update (creator or admin)
    if (homework.createdById !== req.user.sub && !req.user.permissions?.includes('homework.admin')) {
      return res.status(403).json({ error: 'Access denied', success: false });
    }
    
    const {
      title,
      details,
      dueDate,
      points,
      instructions
    } = req.body;
    
    const updated = await prisma.homework.update({
      where: { id: Number(req.params.id) },
      data: {
        title,
        details,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        points: points ? Number(points) : undefined,
        instructions,
        updatedAt: new Date()
      },
      include: {
        class: true,
        subject: true
      }
    });
    
    res.json({ 
      success: true, 
      data: updated,
      message: 'Homework updated successfully'
    });
  } catch (error) {
    console.error('Error updating homework:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Submit homework (student)
router.post('/:id/submit', authMiddleware, upload.array('attachments', 5), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { content, notes } = req.body;
    
    // Get student profile
    const student = await prisma.studentProfile.findUnique({
      where: { userId: req.user.sub }
    });
    
    if (!student) {
      return res.status(403).json({ 
        error: 'Only students can submit homework', 
        success: false 
      });
    }
    
    const homework = await prisma.homework.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!homework) {
      return res.status(404).json({ error: 'Homework not found', success: false });
    }
    
    // Check if already submitted
    const existingSubmission = await prisma.homeworkSubmission.findUnique({
      where: {
        homeworkId_studentId: {
          homeworkId: Number(req.params.id),
          studentId: student.id
        }
      }
    });
    
    if (existingSubmission && existingSubmission.status === 'submitted') {
      return res.status(400).json({ 
        error: 'Homework already submitted', 
        success: false 
      });
    }
    
    // Create or update submission
    const submission = await prisma.homeworkSubmission.upsert({
      where: {
        homeworkId_studentId: {
          homeworkId: Number(req.params.id),
          studentId: student.id
        }
      },
      update: {
        content,
        notes,
        status: 'submitted',
        submittedAt: new Date()
      },
      create: {
        homeworkId: Number(req.params.id),
        studentId: student.id,
        content,
        notes,
        status: 'submitted',
        submittedAt: new Date(),
        isLate: new Date() > homework.dueDate
      }
    });
    
    // Handle attachments
    if (req.files && Array.isArray(req.files)) {
      await Promise.all(req.files.map(async (file: any) => {
        return prisma.submissionAttachment.create({
          data: {
            submissionId: submission.id,
            fileName: file.filename,
            originalName: file.originalname,
            filePath: `/uploads/homework/${file.filename}`,
            fileSize: file.size,
            mimeType: file.mimetype
          }
        });
      }));
    }
    
    // Notify teacher
    await prisma.notification.create({
      data: {
        userId: homework.createdById,
        title: 'Homework Submission',
        message: `${req.user.name} submitted homework: ${homework.title}`,
        type: 'info',
        channel: 'in-app',
        metadata: {
          homeworkId: homework.id,
          submissionId: submission.id,
          studentName: req.user.name
        }
      }
    });
    
    res.json({ 
      success: true, 
      data: submission,
      message: 'Homework submitted successfully'
    });
  } catch (error) {
    console.error('Error submitting homework:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Grade homework submission
router.post('/:id/submissions/:submissionId/grade', authMiddleware, requirePermission('homework.grade'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { score, feedback, comments } = req.body;
    
    const submission = await prisma.homeworkSubmission.findUnique({
      where: { id: Number(req.params.submissionId) },
      include: {
        homework: true,
        student: {
          include: { user: true }
        }
      }
    });
    
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found', success: false });
    }
    
    if (!score || score < 0 || score > submission.homework.points) {
      return res.status(400).json({ 
        error: `Score must be between 0 and ${submission.homework.points}`, 
        success: false 
      });
    }
    
    // Update submission status
    await prisma.homeworkSubmission.update({
      where: { id: Number(req.params.submissionId) },
      data: {
        status: 'graded',
        gradedAt: new Date()
      }
    });
    
    // Create or update feedback
    const gradeFeedback = await prisma.homeworkFeedback.upsert({
      where: { submissionId: Number(req.params.submissionId) },
      update: {
        score: Number(score),
        feedback,
        comments,
        gradedById: req.user.sub,
        gradedAt: new Date()
      },
      create: {
        submissionId: Number(req.params.submissionId),
        score: Number(score),
        feedback,
        comments,
        gradedById: req.user.sub,
        gradedAt: new Date()
      }
    });
    
    // Calculate grade percentage
    const percentage = (score / submission.homework.points) * 100;
    let letterGrade = 'F';
    if (percentage >= 90) letterGrade = 'A';
    else if (percentage >= 80) letterGrade = 'B';
    else if (percentage >= 70) letterGrade = 'C';
    else if (percentage >= 60) letterGrade = 'D';
    
    // Notify student
    await prisma.notification.create({
      data: {
        userId: submission.student.userId,
        title: 'Homework Graded',
        message: `Your homework "${submission.homework.title}" has been graded: ${score}/${submission.homework.points} (${letterGrade})`,
        type: 'success',
        channel: 'in-app',
        metadata: {
          homeworkId: submission.homeworkId,
          score,
          letterGrade,
          percentage
        }
      }
    });
    
    res.json({ 
      success: true, 
      data: gradeFeedback,
      message: 'Homework graded successfully'
    });
  } catch (error) {
    console.error('Error grading homework:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get homework statistics (teacher view)
router.get('/:id/statistics', authMiddleware, requirePermission('homework.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const homework = await prisma.homework.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        class: {
          include: {
            _count: {
              select: { students: true }
            }
          }
        },
        submissions: {
          include: {
            feedback: true
          }
        }
      }
    });
    
    if (!homework) {
      return res.status(404).json({ error: 'Homework not found', success: false });
    }
    
    const totalStudents = homework.class._count.students;
    const submissions = homework.submissions;
    const submitted = submissions.filter(s => s.status === 'submitted' || s.status === 'graded').length;
    const graded = submissions.filter(s => s.status === 'graded').length;
    const late = submissions.filter(s => s.isLate).length;
    
    const scores = submissions
      .filter(s => s.feedback?.score !== undefined)
      .map(s => s.feedback!.score);
    
    const statistics = {
      totalStudents,
      submitted,
      pending: totalStudents - submitted,
      graded,
      ungraded: submitted - graded,
      late,
      onTime: submitted - late,
      submissionRate: totalStudents > 0 ? (submitted / totalStudents) * 100 : 0,
      averageScore: scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
      highestScore: scores.length > 0 ? Math.max(...scores) : 0,
      lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
      scoreDistribution: {
        A: scores.filter(s => (s / homework.points) * 100 >= 90).length,
        B: scores.filter(s => (s / homework.points) * 100 >= 80 && (s / homework.points) * 100 < 90).length,
        C: scores.filter(s => (s / homework.points) * 100 >= 70 && (s / homework.points) * 100 < 80).length,
        D: scores.filter(s => (s / homework.points) * 100 >= 60 && (s / homework.points) * 100 < 70).length,
        F: scores.filter(s => (s / homework.points) * 100 < 60).length
      }
    };
    
    res.json({ success: true, data: statistics });
  } catch (error) {
    console.error('Error fetching homework statistics:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

export default router;