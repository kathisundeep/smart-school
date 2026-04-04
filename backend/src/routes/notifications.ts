import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';

const router = Router();

// Get notifications for the current user
router.get('/', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { page = 1, limit = 20, isRead, type, channel, startDate, endDate } = req.query;
    
    const where: any = {
      userId: req.user.sub
    };
    
    if (isRead !== undefined) {
      where.isRead = isRead === 'true';
    }
    
    if (type) {
      where.type = type;
    }
    
    if (channel) {
      where.channel = channel;
    }
    
    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              profilePicture: true
            }
          }
        }
      }),
      prisma.notification.count({ where })
    ]);
    
    // Get unread count
    const unreadCount = await prisma.notification.count({
      where: {
        userId: req.user.sub,
        isRead: false
      }
    });
    
    res.json({
      success: true,
      data: notifications,
      unreadCount,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get single notification
router.get('/:id', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const notification = await prisma.notification.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            profilePicture: true
          }
        }
      }
    });
    
    if (!notification) {
      return res.status(404).json({ error: 'Notification not found', success: false });
    }
    
    // Verify ownership
    if (notification.userId !== req.user.sub) {
      return res.status(403).json({ error: 'Access denied', success: false });
    }
    
    res.json({ success: true, data: notification });
  } catch (error) {
    console.error('Error fetching notification:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create notification (bulk send)
router.post('/send', authMiddleware, requirePermission('notification.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { 
      title, 
      message, 
      type = 'info', 
      channel = 'in-app',
      recipients,
      recipientType,
      filters
    } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required', success: false });
    }
    
    let userIds: number[] = [];
    
    // Determine recipients based on type
    if (recipientType === 'all') {
      // Send to all active users
      const users = await prisma.user.findMany({
        where: { isActive: true },
        select: { id: true }
      });
      userIds = users.map(u => u.id);
    } else if (recipientType === 'role') {
      // Send to users with specific roles
      const users = await prisma.user.findMany({
        where: {
          isActive: true,
          role: {
            name: { in: filters.roles }
          }
        },
        select: { id: true }
      });
      userIds = users.map(u => u.id);
    } else if (recipientType === 'class') {
      // Send to students in specific classes
      const students = await prisma.studentProfile.findMany({
        where: {
          classId: { in: filters.classIds },
          user: { isActive: true }
        },
        select: { userId: true }
      });
      userIds = students.map(s => s.userId);
    } else if (recipientType === 'specific') {
      // Send to specific users
      userIds = recipients || [];
    }
    
    if (userIds.length === 0) {
      return res.status(400).json({ error: 'No recipients found', success: false });
    }
    
    // Create notifications
    const notifications = await prisma.notification.createMany({
      data: userIds.map(userId => ({
        title,
        message,
        type,
        channel,
        userId,
        scheduledFor: req.body.scheduledFor ? new Date(req.body.scheduledFor) : undefined,
        metadata: req.body.metadata || {}
      }))
    });
    
    // Create notification log
    await prisma.notificationLog.create({
      data: {
        title,
        message,
        type,
        channel,
        recipientCount: userIds.length,
        sentBy: req.user.sub,
        status: 'sent',
        metadata: {
          recipientType,
          filters,
          recipients: recipientType === 'specific' ? recipients : undefined
        }
      }
    });
    
    // If email or SMS channel, queue for external sending
    if (channel === 'email' || channel === 'sms') {
      // TODO: Integrate with email/SMS service
      // For now, just log
      console.log(`Queuing ${channel} notifications for ${userIds.length} recipients`);
    }
    
    res.status(201).json({
      success: true,
      message: `Notifications sent to ${userIds.length} recipients`,
      data: {
        recipientCount: userIds.length,
        channel,
        type
      }
    });
  } catch (error) {
    console.error('Error creating notifications:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Mark notification as read
router.put('/:id/read', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const notification = await prisma.notification.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!notification) {
      return res.status(404).json({ error: 'Notification not found', success: false });
    }
    
    // Verify ownership
    if (notification.userId !== req.user.sub) {
      return res.status(403).json({ error: 'Access denied', success: false });
    }
    
    const updated = await prisma.notification.update({
      where: { id: Number(req.params.id) },
      data: { 
        isRead: true,
        readAt: new Date()
      }
    });
    
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Mark all notifications as read
router.put('/mark-all-read', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const result = await prisma.notification.updateMany({
      where: {
        userId: req.user.sub,
        isRead: false
      },
      data: {
        isRead: true,
        readAt: new Date()
      }
    });
    
    res.json({
      success: true,
      message: `Marked ${result.count} notifications as read`
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Delete notification
router.delete('/:id', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const notification = await prisma.notification.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!notification) {
      return res.status(404).json({ error: 'Notification not found', success: false });
    }
    
    // Verify ownership
    if (notification.userId !== req.user.sub) {
      return res.status(403).json({ error: 'Access denied', success: false });
    }
    
    await prisma.notification.delete({
      where: { id: Number(req.params.id) }
    });
    
    res.json({ success: true, message: 'Notification deleted' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get notification history/logs (admin only)
router.get('/logs/history', authMiddleware, requirePermission('notification.admin'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { page = 1, limit = 20, startDate, endDate } = req.query;
    
    const where: any = {};
    
    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [logs, total] = await Promise.all([
      prisma.notificationLog.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          sentByUser: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      }),
      prisma.notificationLog.count({ where })
    ]);
    
    res.json({
      success: true,
      data: logs,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching notification logs:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get notification templates
router.get('/templates', authMiddleware, requirePermission('notification.create'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const templates = await prisma.notificationTemplate.findMany({
      orderBy: { name: 'asc' }
    });
    
    res.json({ success: true, data: templates });
  } catch (error) {
    console.error('Error fetching notification templates:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create notification template
router.post('/templates', authMiddleware, requirePermission('notification.admin'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { name, title, message, type = 'info', channel = 'in-app', variables } = req.body;
    
    if (!name || !message) {
      return res.status(400).json({ 
        error: 'Name and message are required', 
        success: false 
      });
    }
    
    const template = await prisma.notificationTemplate.create({
      data: {
        name,
        title,
        message,
        type,
        channel,
        variables: variables || [],
        createdBy: req.user.sub
      }
    });
    
    res.status(201).json({ success: true, data: template });
  } catch (error) {
    console.error('Error creating notification template:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

export default router;