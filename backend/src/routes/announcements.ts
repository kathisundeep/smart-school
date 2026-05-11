import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Get announcements (filtered by role/class)
router.get('/', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { page = 1, limit = 20, classId, role } = req.query;

    const where: any = { isPublished: true };

    // Filter by target audience based on user role
    const userRole = req.user.role?.name || role;
    if (userRole) {
      where.OR = [
        { targetAudience: 'all' },
        { targetAudience: userRole.toLowerCase() },
      ];
    }

    if (classId) {
      where.OR = [
        ...(where.OR || []),
        { classFilter: String(classId) },
      ];
    }

    const [announcements, total] = await Promise.all([
      prisma.announcement.findMany({
        where,
        include: {
          createdBy: { select: { id: true, name: true } },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.announcement.count({ where }),
    ]);

    res.json({
      success: true,
      data: announcements,
      pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
    });
  } catch (error) {
    console.error('Failed to fetch announcements:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch announcements' });
  }
});

// Get announcements created by a teacher
router.get('/teacher/:teacherId', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const announcements = await prisma.announcement.findMany({
      where: { createdById: Number(req.params.teacherId) },
      include: {
        createdBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: announcements });
  } catch (error) {
    console.error('Failed to fetch teacher announcements:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch announcements' });
  }
});

// Create announcement
router.post('/', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { title, content, targetAudience, classFilter, scheduledFor } = req.body;

    if (!title || !content || !targetAudience) {
      return res.status(400).json({ success: false, error: 'Title, content, and targetAudience are required' });
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        targetAudience,
        classFilter: classFilter || null,
        createdById: req.user.sub,
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
      },
    });

    res.status(201).json({ success: true, data: announcement, message: 'Announcement created successfully.' });
  } catch (error) {
    console.error('Failed to create announcement:', error);
    res.status(500).json({ success: false, error: 'Failed to create announcement' });
  }
});

// Update announcement
router.put('/:id', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { title, content, targetAudience, classFilter, isPublished } = req.body;

    const announcement = await prisma.announcement.update({
      where: { id: Number(req.params.id) },
      data: {
        ...(title !== undefined && { title }),
        ...(content !== undefined && { content }),
        ...(targetAudience !== undefined && { targetAudience }),
        ...(classFilter !== undefined && { classFilter }),
        ...(isPublished !== undefined && { isPublished }),
      },
    });

    res.json({ success: true, data: announcement });
  } catch (error) {
    console.error('Failed to update announcement:', error);
    res.status(500).json({ success: false, error: 'Failed to update announcement' });
  }
});

// Delete announcement
router.delete('/:id', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    await prisma.announcement.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true, message: 'Announcement deleted successfully.' });
  } catch (error) {
    console.error('Failed to delete announcement:', error);
    res.status(500).json({ success: false, error: 'Failed to delete announcement' });
  }
});

export default router;
