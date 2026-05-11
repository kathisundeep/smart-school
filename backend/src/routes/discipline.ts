import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Get discipline records for a student (or all if admin/teacher)
router.get('/', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { studentId, page = 1, limit = 20, severity, status } = req.query;

    const where: any = {};

    // If student/parent, only show their own records
    const roleName = req.user.role?.name;
    if (roleName === 'STUDENT') {
      where.studentId = req.user.sub;
    } else if (roleName === 'PARENT') {
      // Get children IDs
      const mappings = await prisma.parentStudentMapping.findMany({
        where: { parentId: req.user.sub },
        select: { student: { select: { userId: true } } },
      });
      where.studentId = { in: mappings.map((m: any) => m.student.userId) };
    } else if (studentId) {
      where.studentId = Number(studentId);
    }

    if (severity) where.severity = severity;
    if (status) where.status = status;

    const [records, total] = await Promise.all([
      prisma.disciplineRecord.findMany({
        where,
        include: {
          student: { select: { id: true, name: true } },
          recordedBy: { select: { id: true, name: true } },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { date: 'desc' },
      }),
      prisma.disciplineRecord.count({ where }),
    ]);

    res.json({
      success: true,
      data: records,
      pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
    });
  } catch (error) {
    console.error('Failed to fetch discipline records:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch records' });
  }
});

// Create discipline record
router.post('/', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { studentId, type, description, severity, action } = req.body;

    if (!studentId || !type || !description) {
      return res.status(400).json({ success: false, error: 'studentId, type, and description are required' });
    }

    const record = await prisma.disciplineRecord.create({
      data: {
        studentId: Number(studentId),
        type,
        description,
        severity: severity || 'Minor',
        action: action || null,
        recordedById: req.user.sub,
      },
      include: {
        student: { select: { id: true, name: true } },
        recordedBy: { select: { id: true, name: true } },
      },
    });

    res.status(201).json({ success: true, data: record });
  } catch (error) {
    console.error('Failed to create discipline record:', error);
    res.status(500).json({ success: false, error: 'Failed to create record' });
  }
});

// Update discipline record
router.put('/:id', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { type, description, severity, action, status, parentNotified } = req.body;

    const record = await prisma.disciplineRecord.update({
      where: { id: Number(req.params.id) },
      data: {
        ...(type !== undefined && { type }),
        ...(description !== undefined && { description }),
        ...(severity !== undefined && { severity }),
        ...(action !== undefined && { action }),
        ...(status !== undefined && { status }),
        ...(parentNotified !== undefined && { parentNotified }),
      },
    });

    res.json({ success: true, data: record });
  } catch (error) {
    console.error('Failed to update discipline record:', error);
    res.status(500).json({ success: false, error: 'Failed to update record' });
  }
});

export default router;
