import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { authenticate, requirePermission, AuthRequest } from '../middleware/auth';

const router = Router();

// Get attendance sessions for a class
router.get('/sessions', authenticate, requirePermission('attendance.view'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { classId, date, status, page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {};
    if (classId) where.classId = Number(classId);
    if (date) {
      const dateObj = new Date(date as string);
      dateObj.setHours(0, 0, 0, 0);
      const nextDay = new Date(dateObj);
      nextDay.setDate(nextDay.getDate() + 1);
      where.date = {
        gte: dateObj,
        lt: nextDay
      };
    }
    if (status) where.status = status;

    const [sessions, total] = await Promise.all([
      prisma.attendanceSession.findMany({
        where,
        include: {
          class: {
            include: {
              school: true
            }
          },
          takenBy: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          _count: {
            select: {
              attendanceRecords: true
            }
          }
        },
        orderBy: { date: 'desc' },
        skip,
        take: Number(limit)
      }),
      prisma.attendanceSession.count({ where })
    ]);

    res.json({
      data: sessions,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching attendance sessions:', error);
    res.status(500).json({ error: 'Failed to fetch attendance sessions' });
  }
});

// Create new attendance session
router.post('/sessions', authenticate, requirePermission('attendance.create'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { classId, date } = req.body;
    const userId = req.user!.id;

    // Check if session already exists
    const existingSession = await prisma.attendanceSession.findFirst({
      where: {
        classId: Number(classId),
        date: new Date(date)
      }
    });

    if (existingSession) {
      return res.status(400).json({ error: 'Attendance session already exists for this class and date' });
    }

    // Get all students in the class
    const students = await prisma.studentProfile.findMany({
      where: { classId: Number(classId) },
      select: { id: true }
    });

    // Create session with default records
    const session = await prisma.attendanceSession.create({
      data: {
        classId: Number(classId),
        date: new Date(date),
        takenById: userId,
        status: 'in-progress',
        attendanceRecords: {
          create: students.map(student => ({
            studentId: student.id,
            status: 'present',
            timeIn: new Date()
          }))
        }
      },
      include: {
        class: true,
        takenBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        attendanceRecords: {
          include: {
            student: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    profilePicture: true
                  }
                }
              }
            }
          }
        }
      }
    });

    res.status(201).json(session);
  } catch (error) {
    console.error('Error creating attendance session:', error);
    res.status(500).json({ error: 'Failed to create attendance session' });
  }
});

// Get attendance session details
router.get('/sessions/:id', authenticate, requirePermission('attendance.view'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const session = await prisma.attendanceSession.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        class: {
          include: {
            school: true
          }
        },
        takenBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        attendanceRecords: {
          include: {
            student: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    profilePicture: true,
                    phone: true
                  }
                }
              }
            }
          },
          orderBy: [
            { student: { user: { name: 'asc' } } }
          ]
        }
      }
    });

    if (!session) {
      return res.status(404).json({ error: 'Attendance session not found' });
    }

    res.json(session);
  } catch (error) {
    console.error('Error fetching attendance session:', error);
    res.status(500).json({ error: 'Failed to fetch attendance session' });
  }
});

// Update attendance record
router.put('/records/:id', authenticate, requirePermission('attendance.update'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { status, remarks, timeIn } = req.body;

    const record = await prisma.attendanceRecord.update({
      where: { id: Number(req.params.id) },
      data: {
        status,
        remarks,
        timeIn: timeIn ? new Date(timeIn) : undefined
      },
      include: {
        student: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profilePicture: true
              }
            }
          }
        }
      }
    });

    // Update session counts
    const sessionId = record.sessionId;
    const counts = await prisma.attendanceRecord.groupBy({
      by: ['status'],
      where: { sessionId },
      _count: true
    });

    const totalPresent = counts.find(c => c.status === 'present')?._count || 0;
    const totalAbsent = counts.find(c => c.status === 'absent')?._count || 0;
    const totalLate = counts.find(c => c.status === 'late')?._count || 0;

    await prisma.attendanceSession.update({
      where: { id: sessionId },
      data: {
        totalPresent,
        totalAbsent,
        totalLate
      }
    });

    res.json(record);
  } catch (error) {
    console.error('Error updating attendance record:', error);
    res.status(500).json({ error: 'Failed to update attendance record' });
  }
});

// Bulk update attendance records
router.put('/sessions/:id/bulk-update', authenticate, requirePermission('attendance.update'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const sessionId = Number(req.params.id);
    const { records } = req.body; // Array of { recordId, status, remarks, timeIn }

    // Update all records
    await Promise.all(
      records.map((record: any) =>
        prisma.attendanceRecord.update({
          where: { id: record.recordId },
          data: {
            status: record.status,
            remarks: record.remarks,
            timeIn: record.timeIn ? new Date(record.timeIn) : undefined
          }
        })
      )
    );

    // Update session counts
    const counts = await prisma.attendanceRecord.groupBy({
      by: ['status'],
      where: { sessionId },
      _count: true
    });

    const totalPresent = counts.find(c => c.status === 'present')?._count || 0;
    const totalAbsent = counts.find(c => c.status === 'absent')?._count || 0;
    const totalLate = counts.find(c => c.status === 'late')?._count || 0;

    await prisma.attendanceSession.update({
      where: { id: sessionId },
      data: {
        totalPresent,
        totalAbsent,
        totalLate
      }
    });

    res.json({ message: 'Attendance records updated successfully' });
  } catch (error) {
    console.error('Error bulk updating attendance:', error);
    res.status(500).json({ error: 'Failed to update attendance records' });
  }
});

// Complete attendance session
router.put('/sessions/:id/complete', authenticate, requirePermission('attendance.update'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const session = await prisma.attendanceSession.update({
      where: { id: Number(req.params.id) },
      data: {
        status: 'completed'
      }
    });

    res.json(session);
  } catch (error) {
    console.error('Error completing attendance session:', error);
    res.status(500).json({ error: 'Failed to complete attendance session' });
  }
});

// Get student attendance report
router.get('/students/:studentId/report', authenticate, requirePermission('attendance.view'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const studentId = Number(req.params.studentId);
    const { startDate, endDate } = req.query;

    const where: any = { studentId };
    if (startDate && endDate) {
      where.session = {
        date: {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string)
        }
      };
    }

    const records = await prisma.attendanceRecord.findMany({
      where,
      include: {
        session: {
          include: {
            class: true
          }
        }
      },
      orderBy: {
        session: {
          date: 'desc'
        }
      }
    });

    // Calculate statistics
    const stats = records.reduce((acc, record) => {
      acc.total++;
      acc[record.status] = (acc[record.status] || 0) + 1;
      return acc;
    }, { total: 0, present: 0, absent: 0, late: 0, holiday: 0, leave: 0 } as any);

    stats.percentage = stats.total > 0 
      ? Math.round(((stats.present + stats.late) / stats.total) * 100) 
      : 0;

    res.json({
      records,
      stats
    });
  } catch (error) {
    console.error('Error fetching student attendance report:', error);
    res.status(500).json({ error: 'Failed to fetch attendance report' });
  }
});

// Get class attendance report
router.get('/classes/:classId/report', authenticate, requirePermission('attendance.view'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const classId = Number(req.params.classId);
    const { month, year } = req.query;

    const startDate = new Date(Number(year || new Date().getFullYear()), Number(month || new Date().getMonth()), 1);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);

    const sessions = await prisma.attendanceSession.findMany({
      where: {
        classId,
        date: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        attendanceRecords: {
          include: {
            student: {
              include: {
                user: {
                  select: {
                    name: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: { date: 'asc' }
    });

    // Calculate per-student statistics
    const studentStats: any = {};
    sessions.forEach(session => {
      session.attendanceRecords.forEach(record => {
        const studentId = record.studentId;
        if (!studentStats[studentId]) {
          studentStats[studentId] = {
            studentId,
            name: record.student.user.name,
            total: 0,
            present: 0,
            absent: 0,
            late: 0,
            percentage: 0
          };
        }
        studentStats[studentId].total++;
        if (record.status === 'present') studentStats[studentId].present++;
        else if (record.status === 'absent') studentStats[studentId].absent++;
        else if (record.status === 'late') studentStats[studentId].late++;
      });
    });

    // Calculate percentages
    Object.values(studentStats).forEach((stat: any) => {
      stat.percentage = stat.total > 0 
        ? Math.round(((stat.present + stat.late) / stat.total) * 100)
        : 0;
    });

    res.json({
      sessions,
      studentStats: Object.values(studentStats),
      summary: {
        totalSessions: sessions.length,
        avgAttendance: sessions.length > 0
          ? Math.round(sessions.reduce((sum, s) => sum + ((s.totalPresent + s.totalLate) / (s.attendanceRecords.length || 1) * 100), 0) / sessions.length)
          : 0
      }
    });
  } catch (error) {
    console.error('Error fetching class attendance report:', error);
    res.status(500).json({ error: 'Failed to fetch attendance report' });
  }
});

export default router;