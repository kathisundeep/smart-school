import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateUser, checkPermission } from '../middleware/auth.multitenant';

const router = express.Router();

// ============================================
// PARENT-TEACHER CHAT SYSTEM
// ============================================

// Get chats for current user
router.get('/chats', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { status, page = 1, limit = 20 } = req.query;

  try {
    let where: any = {};

    if (req.user.role.name === 'PARENT') {
      const parent = await prisma.parent.findUnique({
        where: { userId: req.user.id }
      });
      where.parentId = parent?.id;
    } else if (req.user.role.name === 'TEACHER') {
      const teacher = await prisma.teacher.findUnique({
        where: { userId: req.user.id }
      });
      where.teacherId = teacher?.id;
    } else {
      return res.status(403).json({ message: 'Only parents and teachers can access chats' });
    }

    if (status) {
      where.status = status;
    }

    const [chats, total] = await Promise.all([
      prisma.chat.findMany({
        where,
        include: {
          parent: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true
                }
              },
              children: {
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
              }
            }
          },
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
          messages: {
            take: 1,
            orderBy: { createdAt: 'desc' }
          },
          _count: {
            select: {
              messages: {
                where: {
                  isRead: false,
                  senderId: { not: req.user.id }
                }
              }
            }
          }
        },
        skip: (parseInt(page as string) - 1) * parseInt(limit as string),
        take: parseInt(limit as string),
        orderBy: { updatedAt: 'desc' }
      }),
      prisma.chat.count({ where })
    ]);

    res.json({
      chats,
      pagination: {
        total,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch chats', error });
  }
});

// Get single chat with messages
router.get('/chats/:id', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;
  const { page = 1, limit = 50 } = req.query;

  try {
    // Verify user has access to this chat
    const chat = await prisma.chat.findFirst({
      where: {
        id: parseInt(id),
        OR: [
          {
            parent: {
              userId: req.user.id
            }
          },
          {
            teacher: {
              userId: req.user.id
            }
          }
        ]
      },
      include: {
        parent: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
                profilePicture: true
              }
            }
          }
        },
        teacher: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
                profilePicture: true
              }
            }
          }
        }
      }
    });

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Get messages
    const [messages, totalMessages] = await Promise.all([
      prisma.chatMessage.findMany({
        where: { chatId: parseInt(id) },
        include: {
          sender: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              profilePicture: true,
              role: {
                select: { name: true }
              }
            }
          }
        },
        skip: (parseInt(page as string) - 1) * parseInt(limit as string),
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.chatMessage.count({ where: { chatId: parseInt(id) } })
    ]);

    // Mark messages as read
    await prisma.chatMessage.updateMany({
      where: {
        chatId: parseInt(id),
        senderId: { not: req.user.id },
        isRead: false
      },
      data: {
        isRead: true,
        readAt: new Date()
      }
    });

    res.json({
      chat,
      messages: messages.reverse(), // Return in chronological order
      pagination: {
        total: totalMessages,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        pages: Math.ceil(totalMessages / parseInt(limit as string))
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch chat', error });
  }
});

// Start new chat (parent initiates)
router.post('/chats', [
  authenticateUser,
  body('teacherId').isInt(),
  body('subject').notEmpty()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { teacherId, subject, initialMessage } = req.body;

  try {
    if (req.user.role.name !== 'PARENT') {
      return res.status(403).json({ message: 'Only parents can initiate chats' });
    }

    const parent = await prisma.parent.findUnique({
      where: { userId: req.user.id }
    });

    if (!parent) {
      return res.status(404).json({ message: 'Parent profile not found' });
    }

    // Check if teacher exists and get their assignments
    const teacher = await prisma.teacher.findUnique({
      where: { id: teacherId },
      include: {
        assignments: {
          include: {
            classSection: {
              include: {
                students: {
                  where: {
                    parents: {
                      some: {
                        parentId: parent.id
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    // Verify parent has a child in teacher's class
    const hasChildInClass = teacher.assignments.some(assignment => 
      assignment.classSection.students.length > 0
    );

    if (!hasChildInClass) {
      return res.status(403).json({ message: 'You can only chat with your child\'s teachers' });
    }

    // Check if chat already exists
    const existingChat = await prisma.chat.findFirst({
      where: {
        parentId: parent.id,
        teacherId,
        subject
      }
    });

    if (existingChat) {
      return res.status(400).json({ 
        message: 'Chat already exists',
        chatId: existingChat.id 
      });
    }

    // Create chat and initial message
    const chat = await prisma.$transaction(async (tx) => {
      const newChat = await tx.chat.create({
        data: {
          schoolId: req.user.schoolId,
          parentId: parent.id,
          teacherId,
          subject,
          status: 'active'
        }
      });

      if (initialMessage) {
        await tx.chatMessage.create({
          data: {
            chatId: newChat.id,
            senderId: req.user.id,
            message: initialMessage
          }
        });

        // Create notification for teacher
        await tx.notification.create({
          data: {
            schoolId: req.user.schoolId,
            userId: teacher.userId,
            title: 'New Chat Request',
            message: `${req.user.firstName} ${req.user.lastName} started a chat: ${subject}`,
            type: 'info',
            category: 'chat',
            metadata: { chatId: newChat.id }
          }
        });
      }

      return newChat;
    });

    res.status(201).json({
      message: 'Chat created successfully',
      chat
    });
  } catch (error) {
    console.error('Error creating chat:', error);
    res.status(500).json({ message: 'Failed to create chat', error });
  }
});

// Send message
router.post('/chats/:id/messages', [
  authenticateUser,
  body('message').notEmpty()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;
  const { message, attachments } = req.body;

  try {
    // Verify user has access to this chat
    const chat = await prisma.chat.findFirst({
      where: {
        id: parseInt(id),
        OR: [
          {
            parent: {
              userId: req.user.id
            }
          },
          {
            teacher: {
              userId: req.user.id
            }
          }
        ]
      },
      include: {
        parent: true,
        teacher: true
      }
    });

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (chat.status !== 'active') {
      return res.status(400).json({ message: 'Chat is closed' });
    }

    // Create message
    const chatMessage = await prisma.chatMessage.create({
      data: {
        chatId: parseInt(id),
        senderId: req.user.id,
        message,
        attachments: attachments || []
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profilePicture: true,
            role: {
              select: { name: true }
            }
          }
        }
      }
    });

    // Update chat's updatedAt
    await prisma.chat.update({
      where: { id: parseInt(id) },
      data: { updatedAt: new Date() }
    });

    // Create notification for recipient
    const recipientUserId = req.user.id === chat.parent.userId 
      ? chat.teacher.userId 
      : chat.parent.userId;

    await prisma.notification.create({
      data: {
        schoolId: req.user.schoolId,
        userId: recipientUserId,
        title: 'New Message',
        message: `${req.user.firstName} ${req.user.lastName}: ${message.substring(0, 50)}${message.length > 50 ? '...' : ''}`,
        type: 'info',
        category: 'chat',
        metadata: { 
          chatId: chat.id,
          messageId: chatMessage.id 
        }
      }
    });

    res.status(201).json({
      message: 'Message sent successfully',
      chatMessage
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send message', error });
  }
});

// Close chat
router.post('/chats/:id/close', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;

  try {
    // Verify user has access to this chat
    const chat = await prisma.chat.findFirst({
      where: {
        id: parseInt(id),
        OR: [
          {
            parent: {
              userId: req.user.id
            }
          },
          {
            teacher: {
              userId: req.user.id
            }
          }
        ]
      }
    });

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    const updatedChat = await prisma.chat.update({
      where: { id: parseInt(id) },
      data: { status: 'closed' }
    });

    res.json({
      message: 'Chat closed successfully',
      chat: updatedChat
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to close chat', error });
  }
});

// Get available teachers for parent to chat
router.get('/available-teachers', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    if (req.user.role.name !== 'PARENT') {
      return res.status(403).json({ message: 'Only parents can access this endpoint' });
    }

    const parent = await prisma.parent.findUnique({
      where: { userId: req.user.id }
    });

    if (!parent) {
      return res.status(404).json({ message: 'Parent profile not found' });
    }

    // Get all children's teachers
    const children = await prisma.parentStudent.findMany({
      where: { parentId: parent.id },
      include: {
        student: {
          include: {
            classSection: {
              include: {
                teacherAssignments: {
                  include: {
                    teacher: {
                      include: {
                        user: {
                          select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                            profilePicture: true
                          }
                        }
                      }
                    },
                    subject: true
                  }
                }
              }
            }
          }
        }
      }
    });

    // Extract unique teachers
    const teachersMap = new Map();
    
    children.forEach(ps => {
      ps.student.classSection.teacherAssignments.forEach(assignment => {
        const teacher = assignment.teacher;
        if (!teachersMap.has(teacher.id)) {
          teachersMap.set(teacher.id, {
            ...teacher,
            subjects: [],
            isClassTeacher: false,
            students: []
          });
        }
        
        const teacherData = teachersMap.get(teacher.id);
        
        if (assignment.subject) {
          teacherData.subjects.push(assignment.subject);
        }
        
        if (assignment.isClassTeacher) {
          teacherData.isClassTeacher = true;
        }
        
        if (!teacherData.students.find((s: any) => s.id === ps.student.id)) {
          teacherData.students.push({
            id: ps.student.id,
            name: `${ps.student.firstName} ${ps.student.lastName}`,
            class: `${ps.student.classSection.class.name} ${ps.student.classSection.section.name}`
          });
        }
      });
    });

    const teachers = Array.from(teachersMap.values());

    res.json(teachers);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch available teachers', error });
  }
});

// Mark messages as read
router.put('/chats/:id/messages/read', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;
  const { messageIds } = req.body;

  try {
    await prisma.chatMessage.updateMany({
      where: {
        chatId: parseInt(id),
        id: { in: messageIds },
        senderId: { not: req.user.id }
      },
      data: {
        isRead: true,
        readAt: new Date()
      }
    });

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to mark messages as read', error });
  }
});

// Get unread message count
router.get('/chats/unread-count', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    let where: any = {
      isRead: false,
      senderId: { not: req.user.id }
    };

    if (req.user.role.name === 'PARENT') {
      const parent = await prisma.parent.findUnique({
        where: { userId: req.user.id }
      });
      where.chat = { parentId: parent?.id };
    } else if (req.user.role.name === 'TEACHER') {
      const teacher = await prisma.teacher.findUnique({
        where: { userId: req.user.id }
      });
      where.chat = { teacherId: teacher?.id };
    }

    const unreadCount = await prisma.chatMessage.count({ where });

    res.json({ unreadCount });
  } catch (error) {
    res.status(500).json({ message: 'Failed to get unread count', error });
  }
});

export default router;