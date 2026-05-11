import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Get digital content (filtered by subject/type)
router.get('/', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { page = 1, limit = 20, subject, type, classId, search } = req.query;

    const where: any = { isPublished: true };

    if (subject) where.subject = subject;
    if (type) where.type = type;
    if (classId) where.classId = Number(classId);
    if (search) {
      where.OR = [
        { title: { contains: search as string } },
        { description: { contains: search as string } },
      ];
    }

    const [content, total] = await Promise.all([
      prisma.digitalContent.findMany({
        where,
        include: {
          createdBy: { select: { id: true, name: true } },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.digitalContent.count({ where }),
    ]);

    res.json({
      success: true,
      data: content,
      pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
    });
  } catch (error) {
    console.error('Failed to fetch digital content:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch content' });
  }
});

// Create digital content
router.post('/', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { title, description, subject, type, contentUrl, thumbnailUrl, duration, pages, questions, lessons, classId } = req.body;

    if (!title || !subject || !type) {
      return res.status(400).json({ success: false, error: 'Title, subject, and type are required' });
    }

    const content = await prisma.digitalContent.create({
      data: {
        title,
        description: description || null,
        subject,
        type,
        contentUrl: contentUrl || null,
        thumbnailUrl: thumbnailUrl || null,
        duration: duration || null,
        pages: pages ? Number(pages) : null,
        questions: questions ? Number(questions) : null,
        lessons: lessons ? Number(lessons) : null,
        classId: classId ? Number(classId) : null,
        createdById: req.user.sub,
      },
    });

    res.status(201).json({ success: true, data: content });
  } catch (error) {
    console.error('Failed to create content:', error);
    res.status(500).json({ success: false, error: 'Failed to create content' });
  }
});

// Update digital content
router.put('/:id', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const content = await prisma.digitalContent.update({
      where: { id: Number(req.params.id) },
      data: req.body,
    });
    res.json({ success: true, data: content });
  } catch (error) {
    console.error('Failed to update content:', error);
    res.status(500).json({ success: false, error: 'Failed to update content' });
  }
});

// Delete digital content
router.delete('/:id', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    await prisma.digitalContent.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true, message: 'Content deleted successfully.' });
  } catch (error) {
    console.error('Failed to delete content:', error);
    res.status(500).json({ success: false, error: 'Failed to delete content' });
  }
});

export default router;
