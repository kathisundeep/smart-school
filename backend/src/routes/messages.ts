import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Get conversations for current user
// Uses Notification model as a simple message store with metadata
router.get('/conversations', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const userId = req.user.sub;
    const roleName = req.user.role?.name;

    // Get all message-type notifications involving this user
    const messages = await prisma.notification.findMany({
      where: {
        OR: [
          { userId, type: 'message' },
          { metadata: { contains: String(userId) }, type: 'message' },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    // Group messages into conversations by the other participant
    const conversationMap = new Map<number, any>();

    for (const msg of messages) {
      let metadata: any = {};
      try { metadata = typeof msg.metadata === 'string' ? JSON.parse(msg.metadata) : msg.metadata || {}; } catch {}

      const otherId = msg.userId === userId ? metadata.recipientId : msg.userId;
      const senderId = metadata.senderId || msg.userId;

      if (!otherId) continue;

      if (!conversationMap.has(otherId)) {
        // Fetch the other user's info
        const otherUser = await prisma.user.findUnique({
          where: { id: otherId },
          select: { id: true, name: true, role: { select: { name: true } } },
        });

        conversationMap.set(otherId, {
          userId: otherId,
          userName: otherUser?.name || 'Unknown',
          userRole: otherUser?.role?.name || '',
          messages: [],
          lastMessage: msg.message,
          lastMessageTime: msg.createdAt,
          unreadCount: 0,
        });
      }

      const conv = conversationMap.get(otherId);
      conv.messages.push({
        id: msg.id,
        text: msg.message,
        sender: senderId === userId ? 'user' : 'other',
        timestamp: msg.createdAt,
        isRead: msg.isRead,
      });

      if (!msg.isRead && msg.userId === userId) {
        conv.unreadCount++;
      }
    }

    const conversations = Array.from(conversationMap.values());

    res.json({ success: true, data: conversations });
  } catch (error) {
    console.error('Failed to fetch conversations:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch conversations' });
  }
});

// Send a message to another user
router.post('/send', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { recipientId, message, subject } = req.body;

    if (!recipientId || !message) {
      return res.status(400).json({ success: false, error: 'recipientId and message are required' });
    }

    const recipient = await prisma.user.findUnique({
      where: { id: Number(recipientId) },
      select: { id: true, name: true },
    });

    if (!recipient) {
      return res.status(404).json({ success: false, error: 'Recipient not found' });
    }

    // Create notification as message for recipient
    const notification = await prisma.notification.create({
      data: {
        userId: Number(recipientId),
        title: subject || `Message from ${req.user.name || 'User'}`,
        message,
        type: 'message',
        channel: 'in-app',
        metadata: JSON.stringify({
          senderId: req.user.sub,
          senderName: req.user.name,
          recipientId: Number(recipientId),
        }),
      },
    });

    res.status(201).json({
      success: true,
      messageId: notification.id,
      timestamp: notification.createdAt,
    });
  } catch (error) {
    console.error('Failed to send message:', error);
    res.status(500).json({ success: false, error: 'Failed to send message' });
  }
});

// Get messages with a specific user
router.get('/with/:userId', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const currentUserId = req.user.sub;
    const otherUserId = Number(req.params.userId);

    const messages = await prisma.notification.findMany({
      where: {
        type: 'message',
        OR: [
          // Messages sent TO current user FROM other user
          { userId: currentUserId, metadata: { contains: String(otherUserId) } },
          // Messages sent TO other user FROM current user
          { userId: otherUserId, metadata: { contains: String(currentUserId) } },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });

    const formatted = messages.map((msg: any) => {
      let metadata: any = {};
      try { metadata = typeof msg.metadata === 'string' ? JSON.parse(msg.metadata) : msg.metadata || {}; } catch {}

      return {
        id: msg.id,
        text: msg.message,
        sender: metadata.senderId === currentUserId ? 'user' : 'other',
        timestamp: msg.createdAt,
        isRead: msg.isRead,
      };
    });

    // Mark messages as read
    await prisma.notification.updateMany({
      where: {
        userId: currentUserId,
        type: 'message',
        metadata: { contains: String(otherUserId) },
        isRead: false,
      },
      data: { isRead: true, readAt: new Date() },
    });

    res.json({ success: true, data: formatted });
  } catch (error) {
    console.error('Failed to fetch messages:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch messages' });
  }
});

// Get teachers for a student (for parent messaging)
router.get('/teachers/:studentId', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const studentProfile = await prisma.studentProfile.findFirst({
      where: {
        OR: [
          { userId: Number(req.params.studentId) },
          { id: Number(req.params.studentId) },
        ],
      },
      select: { classId: true },
    });

    if (!studentProfile) {
      return res.json({ success: true, data: [] });
    }

    // Get teachers assigned to the student's class via timetable
    const timetableSlots = await prisma.timetableSlot.findMany({
      where: { classId: studentProfile.classId, isActive: true },
      select: {
        teacherId: true,
        teacher: { select: { id: true, name: true } },
        subject: { select: { name: true } },
      },
      distinct: ['teacherId'],
    });

    // Also get class teacher
    const classTeacher = await prisma.teacherProfile.findFirst({
      where: { classId: studentProfile.classId },
      include: { user: { select: { id: true, name: true } } },
    });

    const teachers = timetableSlots
      .filter((t: any) => t.teacherId)
      .map((t: any) => ({
        teacherId: t.teacherId,
        teacherName: t.teacher?.name || 'Unknown',
        subject: t.subject?.name || '',
        isClassTeacher: classTeacher?.userId === t.teacherId,
      }));

    res.json({ success: true, data: teachers });
  } catch (error) {
    console.error('Failed to fetch teachers:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch teachers' });
  }
});

export default router;
