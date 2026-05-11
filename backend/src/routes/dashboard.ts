import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Student/Parent dashboard stats
router.get('/student', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const userId = req.user.sub;
    const roleName = req.user.role?.name;

    let studentProfileIds: number[] = [];

    if (roleName === 'STUDENT') {
      const profile = await prisma.studentProfile.findUnique({ where: { userId } });
      if (profile) studentProfileIds = [profile.id];
    } else if (roleName === 'PARENT') {
      const mappings = await prisma.parentStudentMapping.findMany({
        where: { parentId: userId },
        select: { studentId: true },
      });
      studentProfileIds = mappings.map((m: any) => m.studentId);
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Run all queries in parallel
    const [
      attendanceRecords,
      totalAttendanceDays,
      pendingHomework,
      unreadNotifications,
      upcomingEvents,
      pendingFees,
    ] = await Promise.all([
      // Attendance this month (present count)
      prisma.attendanceRecord.count({
        where: {
          studentId: { in: studentProfileIds },
          status: 'present',
          session: { date: { gte: startOfMonth } },
        },
      }),
      // Total attendance days this month
      prisma.attendanceRecord.count({
        where: {
          studentId: { in: studentProfileIds },
          session: { date: { gte: startOfMonth } },
        },
      }),
      // Pending homework
      prisma.homework.count({
        where: {
          dueDate: { gte: now },
          class: { students: { some: { id: { in: studentProfileIds } } } },
        },
      }),
      // Unread notifications
      prisma.notification.count({
        where: { userId, isRead: false },
      }),
      // Upcoming events (next 30 days)
      prisma.event.count({
        where: {
          startDate: { gte: now, lte: new Date(now.getTime() + 30 * 86400000) },
        },
      }),
      // Pending fees
      prisma.feeStructure.aggregate({
        where: {
          classId: { in: await prisma.studentProfile.findMany({ where: { id: { in: studentProfileIds } }, select: { classId: true } }).then((p: any[]) => p.map(s => s.classId)) },
          dueDate: { lte: now },
        },
        _sum: { amount: true },
      }),
    ]);

    const totalPaid = await prisma.feePayment.aggregate({
      where: { studentId: { in: studentProfileIds }, status: 'completed' },
      _sum: { amount: true },
    });

    const attendancePercentage = totalAttendanceDays > 0
      ? Math.round((attendanceRecords / totalAttendanceDays) * 100)
      : 0;

    res.json({
      success: true,
      data: {
        attendancePercentage,
        pendingHomework,
        unreadNotifications,
        upcomingEvents,
        totalFeesPending: Math.max(0, (pendingFees._sum.amount || 0) - (totalPaid._sum.amount || 0)),
        childrenCount: studentProfileIds.length,
      },
    });
  } catch (error) {
    console.error('Failed to fetch student dashboard stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch dashboard stats' });
  }
});

// Teacher dashboard stats
router.get('/teacher', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const userId = req.user.sub;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayOfWeek = now.getDay();

    // Get teacher profile
    const teacherProfile = await prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true, classId: true },
    });

    const [
      todaysClasses,
      pendingSubmissions,
      classesWithoutAttendance,
      upcomingExams,
      totalStudents,
      unreadNotifications,
    ] = await Promise.all([
      // Today's timetable slots
      prisma.timetableSlot.findMany({
        where: { teacherId: userId, dayOfWeek, isActive: true },
        include: {
          class: { select: { id: true, name: true, section: true } },
          subject: { select: { name: true } },
        },
        orderBy: { startTime: 'asc' },
      }),
      // Pending homework submissions to grade
      prisma.homeworkSubmission.count({
        where: {
          grade: null,
          homework: { userId },
        },
      }),
      // Classes assigned to teacher that don't have attendance today
      prisma.timetableSlot.findMany({
        where: {
          teacherId: userId,
          dayOfWeek,
          isActive: true,
          class: {
            attendanceSessions: {
              none: { date: { gte: today }, takenById: userId },
            },
          },
        },
        select: { classId: true, class: { select: { name: true, section: true } } },
        distinct: ['classId'],
      }),
      // Upcoming exams (next 30 days)
      prisma.exam.count({
        where: {
          date: { gte: now, lte: new Date(now.getTime() + 30 * 86400000) },
          createdById: userId,
        },
      }),
      // Total students in assigned classes
      teacherProfile?.classId
        ? prisma.studentProfile.count({ where: { classId: teacherProfile.classId } })
        : Promise.resolve(0),
      // Unread notifications
      prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    res.json({
      success: true,
      data: {
        todaysClasses: todaysClasses.map((tc: any) => ({
          classId: tc.classId,
          className: `${tc.class.name} ${tc.class.section || ''}`.trim(),
          subject: tc.subject.name,
          startTime: tc.startTime,
          endTime: tc.endTime,
          room: tc.roomNumber,
        })),
        pendingAssignmentsToGrade: pendingSubmissions,
        classesWithoutAttendance: classesWithoutAttendance.map((c: any) => ({
          classId: c.classId,
          className: `${c.class.name} ${c.class.section || ''}`.trim(),
        })),
        upcomingExams,
        totalStudents,
        messagesCount: unreadNotifications,
      },
    });
  } catch (error) {
    console.error('Failed to fetch teacher dashboard stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch dashboard stats' });
  }
});

export default router;
