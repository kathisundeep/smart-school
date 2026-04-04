import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// Get parent's children
router.get('/children', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const userId = req.user!.id;

    // Check if user is a parent
    if (req.user!.role !== 'PARENT') {
      return res.status(403).json({ error: 'Access denied. Parent role required.' });
    }

    const children = await prisma.parentStudentMapping.findMany({
      where: { parentId: userId },
      include: {
        student: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
                phone: true,
                profilePicture: true
              }
            },
            class: {
              include: {
                school: true
              }
            }
          }
        }
      }
    });

    res.json(children);
  } catch (error) {
    console.error('Error fetching children:', error);
    res.status(500).json({ error: 'Failed to fetch children' });
  }
});

// Get child's attendance
router.get('/children/:studentId/attendance', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const studentId = Number(req.params.studentId);
    const { month, year } = req.query;

    // Verify parent has access to this student
    const mapping = await prisma.parentStudentMapping.findFirst({
      where: {
        parentId: req.user!.id,
        studentId
      }
    });

    if (!mapping) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const startDate = month && year 
      ? new Date(Number(year), Number(month) - 1, 1)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);

    const attendanceRecords = await prisma.attendanceRecord.findMany({
      where: {
        studentId,
        session: {
          date: {
            gte: startDate,
            lte: endDate
          }
        }
      },
      include: {
        session: true
      },
      orderBy: {
        session: {
          date: 'desc'
        }
      }
    });

    // Calculate statistics
    const stats = {
      totalDays: attendanceRecords.length,
      present: attendanceRecords.filter(r => r.status === 'present').length,
      absent: attendanceRecords.filter(r => r.status === 'absent').length,
      late: attendanceRecords.filter(r => r.status === 'late').length,
      holiday: attendanceRecords.filter(r => r.status === 'holiday').length,
      leave: attendanceRecords.filter(r => r.status === 'leave').length,
      percentage: 0
    };

    stats.percentage = stats.totalDays > 0 
      ? Math.round(((stats.present + stats.late) / stats.totalDays) * 100)
      : 0;

    res.json({
      records: attendanceRecords,
      stats,
      period: {
        month: startDate.getMonth() + 1,
        year: startDate.getFullYear()
      }
    });
  } catch (error) {
    console.error('Error fetching child attendance:', error);
    res.status(500).json({ error: 'Failed to fetch attendance' });
  }
});

// Get child's fees
router.get('/children/:studentId/fees', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const studentId = Number(req.params.studentId);
    const { academicYear } = req.query;

    // Verify parent has access to this student
    const mapping = await prisma.parentStudentMapping.findFirst({
      where: {
        parentId: req.user!.id,
        studentId
      }
    });

    if (!mapping) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get fee structures for student's class
    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: { class: true }
    });

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const feeStructures = await prisma.feeStructure.findMany({
      where: {
        classId: student.classId,
        academicYear: academicYear as string || '2024-25'
      },
      include: {
        category: true,
        paymentDetails: {
          where: {
            payment: {
              studentId
            }
          },
          include: {
            payment: true
          }
        }
      }
    });

    // Get recent payments
    const payments = await prisma.feePayment.findMany({
      where: { studentId },
      orderBy: { paymentDate: 'desc' },
      take: 10,
      include: {
        paymentDetails: {
          include: {
            feeStructure: {
              include: {
                category: true
              }
            }
          }
        }
      }
    });

    // Calculate summary
    const totalAmount = feeStructures.reduce((sum, fs) => sum + fs.amount, 0);
    const totalPaid = feeStructures.reduce((sum, fs) => {
      const paid = fs.paymentDetails.reduce((pSum, pd) => pSum + pd.amount, 0);
      return sum + paid;
    }, 0);

    res.json({
      student,
      feeStructures: feeStructures.map(fs => ({
        ...fs,
        paid: fs.paymentDetails.reduce((sum, pd) => sum + pd.amount, 0),
        due: fs.amount - fs.paymentDetails.reduce((sum, pd) => sum + pd.amount, 0)
      })),
      payments,
      summary: {
        totalAmount,
        totalPaid,
        totalDue: totalAmount - totalPaid
      }
    });
  } catch (error) {
    console.error('Error fetching child fees:', error);
    res.status(500).json({ error: 'Failed to fetch fees' });
  }
});

// Get child's homework
router.get('/children/:studentId/homework', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const studentId = Number(req.params.studentId);
    const { status, subject } = req.query;

    // Verify parent has access to this student
    const mapping = await prisma.parentStudentMapping.findFirst({
      where: {
        parentId: req.user!.id,
        studentId
      },
      include: {
        student: true
      }
    });

    if (!mapping) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get homework for student's class
    const homework = await prisma.homework.findMany({
      where: {
        classId: mapping.student.classId,
        dueDate: {
          gte: new Date()
        }
      },
      orderBy: { dueDate: 'asc' }
    });

    res.json(homework);
  } catch (error) {
    console.error('Error fetching homework:', error);
    res.status(500).json({ error: 'Failed to fetch homework' });
  }
});

// Get child's exam results
router.get('/children/:studentId/results', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const studentId = Number(req.params.studentId);

    // Verify parent has access to this student
    const mapping = await prisma.parentStudentMapping.findFirst({
      where: {
        parentId: req.user!.id,
        studentId
      }
    });

    if (!mapping) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const results = await prisma.examResult.findMany({
      where: { studentId },
      include: {
        exam: true
      },
      orderBy: {
        exam: {
          date: 'desc'
        }
      }
    });

    res.json(results);
  } catch (error) {
    console.error('Error fetching exam results:', error);
    res.status(500).json({ error: 'Failed to fetch exam results' });
  }
});

// Get child's teachers
router.get('/children/:studentId/teachers', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const studentId = Number(req.params.studentId);

    // Verify parent has access to this student
    const mapping = await prisma.parentStudentMapping.findFirst({
      where: {
        parentId: req.user!.id,
        studentId
      },
      include: {
        student: true
      }
    });

    if (!mapping) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get teachers for student's class
    const teachers = await prisma.teacherProfile.findMany({
      where: {
        classId: mapping.student.classId
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            phone: true,
            profilePicture: true
          }
        }
      }
    });

    res.json(teachers);
  } catch (error) {
    console.error('Error fetching teachers:', error);
    res.status(500).json({ error: 'Failed to fetch teachers' });
  }
});

// Get notifications
router.get('/notifications', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { isRead, page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {
      userId: req.user!.id
    };
    
    if (isRead !== undefined) {
      where.isRead = isRead === 'true';
    }

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: Number(limit)
      }),
      prisma.notification.count({ where })
    ]);

    res.json({
      data: notifications,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// Mark notification as read
router.put('/notifications/:id/read', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const notification = await prisma.notification.update({
      where: {
        id: Number(req.params.id),
        userId: req.user!.id
      },
      data: {
        isRead: true
      }
    });

    res.json(notification);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

// Send message to teacher
router.post('/messages', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { recipientId, subject, message, studentId } = req.body;

    // Verify parent has access to this student
    const mapping = await prisma.parentStudentMapping.findFirst({
      where: {
        parentId: req.user!.id,
        studentId: Number(studentId)
      }
    });

    if (!mapping) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // This would be implemented with a messaging system
    // For now, create a notification
    await prisma.notification.create({
      data: {
        title: subject,
        message: `Message from ${req.user!.name}: ${message}`,
        type: 'info',
        userId: Number(recipientId)
      }
    });

    res.json({ message: 'Message sent successfully' });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Get school announcements
router.get('/announcements', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const announcements = await prisma.noticeBoard.findMany({
      orderBy: { id: 'desc' },
      take: 10,
      include: {
        school: {
          select: {
            name: true
          }
        }
      }
    });

    res.json(announcements);
  } catch (error) {
    console.error('Error fetching announcements:', error);
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
});

// Get parent dashboard summary
router.get('/dashboard', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    // Get all children
    const children = await prisma.parentStudentMapping.findMany({
      where: { parentId: req.user!.id },
      include: {
        student: {
          include: {
            user: true,
            class: true
          }
        }
      }
    });

    // Get today's attendance for all children
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayAttendance = await Promise.all(
      children.map(async (child) => {
        const record = await prisma.attendanceRecord.findFirst({
          where: {
            studentId: child.studentId,
            session: {
              date: {
                gte: today,
                lt: tomorrow
              }
            }
          },
          include: {
            session: true
          }
        });
        return {
          studentId: child.studentId,
          studentName: child.student.user.name,
          status: record?.status || 'not-marked'
        };
      })
    );

    // Get pending fees for all children
    const pendingFees = await Promise.all(
      children.map(async (child) => {
        const student = await prisma.studentProfile.findUnique({
          where: { id: child.studentId }
        });

        if (!student) return { studentId: child.studentId, amount: 0 };

        const feeStructures = await prisma.feeStructure.findMany({
          where: {
            classId: student.classId,
            academicYear: '2024-25',
            dueDate: { lte: new Date() }
          },
          include: {
            paymentDetails: {
              where: {
                payment: {
                  studentId: child.studentId
                }
              }
            }
          }
        });

        const totalDue = feeStructures.reduce((sum, fs) => {
          const paid = fs.paymentDetails.reduce((pSum, pd) => pSum + pd.amount, 0);
          return sum + (fs.amount - paid);
        }, 0);

        return {
          studentId: child.studentId,
          studentName: child.student.user.name,
          amount: totalDue
        };
      })
    );

    // Get upcoming homework
    const upcomingHomework = await prisma.homework.findMany({
      where: {
        classId: {
          in: children.map(c => c.student.classId)
        },
        dueDate: {
          gte: new Date(),
          lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Next 7 days
        }
      },
      orderBy: { dueDate: 'asc' },
      take: 5
    });

    // Get recent notifications
    const recentNotifications = await prisma.notification.findMany({
      where: {
        userId: req.user!.id,
        isRead: false
      },
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    res.json({
      children,
      todayAttendance,
      pendingFees,
      upcomingHomework,
      recentNotifications,
      summary: {
        totalChildren: children.length,
        totalPendingFees: pendingFees.reduce((sum, f) => sum + f.amount, 0),
        unreadNotifications: recentNotifications.length
      }
    });
  } catch (error) {
    console.error('Error fetching parent dashboard:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

export default router;