import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateUser, checkPermission } from '../middleware/auth.multitenant';

const router = express.Router();

// ============================================
// ATTENDANCE MANAGEMENT
// ============================================

// Get attendance for a class on a specific date
router.get('/attendance', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { classSectionId, date } = req.query;

  if (!classSectionId || !date) {
    return res.status(400).json({ message: 'Class section and date are required' });
  }

  try {
    // Check if user has permission to view attendance
    const user = req.user;
    const hasPermission = user.role.permissions.includes('attendance.view') || 
                         user.role.permissions.includes('attendance.manage');

    if (!hasPermission) {
      // Check if teacher is assigned to this class
      if (user.role.name === 'TEACHER') {
        const teacher = await prisma.teacher.findUnique({
          where: { userId: user.id }
        });

        const assignment = await prisma.teacherAssignment.findFirst({
          where: {
            teacherId: teacher?.id,
            classSectionId: parseInt(classSectionId as string)
          }
        });

        if (!assignment) {
          return res.status(403).json({ message: 'Not authorized to view this class attendance' });
        }
      } else {
        return res.status(403).json({ message: 'Not authorized to view attendance' });
      }
    }

    // Get attendance record
    const attendance = await prisma.attendance.findFirst({
      where: {
        classSectionId: parseInt(classSectionId as string),
        date: new Date(date as string)
      },
      include: {
        classSection: {
          include: {
            class: true,
            section: true
          }
        },
        teacher: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        },
        records: {
          include: {
            student: true
          },
          orderBy: {
            student: {
              rollNumber: 'asc'
            }
          }
        }
      }
    });

    if (!attendance) {
      // Get students for the class
      const students = await prisma.student.findMany({
        where: {
          classSectionId: parseInt(classSectionId as string),
          status: 'active'
        },
        orderBy: {
          rollNumber: 'asc'
        }
      });

      return res.json({
        exists: false,
        students,
        classSection: await prisma.classSection.findUnique({
          where: { id: parseInt(classSectionId as string) },
          include: {
            class: true,
            section: true
          }
        })
      });
    }

    res.json({
      exists: true,
      attendance
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch attendance', error });
  }
});

// Create or update attendance
router.post('/attendance', [
  authenticateUser,
  checkPermission('attendance.manage'),
  body('classSectionId').isInt(),
  body('date').isISO8601(),
  body('records').isArray()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { classSectionId, date, records } = req.body;

  try {
    // Get teacher ID
    const teacher = await prisma.teacher.findUnique({
      where: { userId: req.user.id }
    });

    if (!teacher) {
      return res.status(403).json({ message: 'Only teachers can mark attendance' });
    }

    // Check if teacher is assigned to this class
    const assignment = await prisma.teacherAssignment.findFirst({
      where: {
        teacherId: teacher.id,
        classSectionId
      }
    });

    if (!assignment) {
      return res.status(403).json({ message: 'Not authorized to mark attendance for this class' });
    }

    // Get current academic year
    const academicYear = await prisma.academicYear.findFirst({
      where: {
        schoolId: req.user.schoolId,
        isCurrent: true
      }
    });

    if (!academicYear) {
      return res.status(400).json({ message: 'No current academic year found' });
    }

    // Create or update attendance
    const result = await prisma.$transaction(async (tx) => {
      // Check if attendance already exists
      let attendance = await tx.attendance.findFirst({
        where: {
          classSectionId,
          date: new Date(date)
        }
      });

      if (attendance) {
        // Update existing attendance
        attendance = await tx.attendance.update({
          where: { id: attendance.id },
          data: {
            teacherId: teacher.id,
            totalPresent: records.filter((r: any) => r.status === 'present').length,
            totalAbsent: records.filter((r: any) => r.status === 'absent').length,
            totalLate: records.filter((r: any) => r.status === 'late').length,
            updatedAt: new Date()
          }
        });

        // Delete existing records
        await tx.attendanceRecord.deleteMany({
          where: { attendanceId: attendance.id }
        });
      } else {
        // Create new attendance
        attendance = await tx.attendance.create({
          data: {
            schoolId: req.user.schoolId,
            classSectionId,
            academicYearId: academicYear.id,
            date: new Date(date),
            teacherId: teacher.id,
            totalPresent: records.filter((r: any) => r.status === 'present').length,
            totalAbsent: records.filter((r: any) => r.status === 'absent').length,
            totalLate: records.filter((r: any) => r.status === 'late').length
          }
        });
      }

      // Create attendance records
      const attendanceRecords = await Promise.all(
        records.map((record: any) =>
          tx.attendanceRecord.create({
            data: {
              attendanceId: attendance.id,
              studentId: record.studentId,
              status: record.status,
              arrivalTime: record.arrivalTime ? new Date(record.arrivalTime) : null,
              remarks: record.remarks
            }
          })
        )
      );

      return { attendance, records: attendanceRecords };
    });

    res.json({
      message: 'Attendance marked successfully',
      attendance: result.attendance
    });
  } catch (error) {
    console.error('Error marking attendance:', error);
    res.status(500).json({ message: 'Failed to mark attendance', error });
  }
});

// Finalize attendance (lock for editing)
router.post('/attendance/:id/finalize', [
  authenticateUser,
  checkPermission('attendance.manage')
], async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;

  try {
    const attendance = await prisma.attendance.update({
      where: {
        id: parseInt(id),
        schoolId: req.user.schoolId
      },
      data: {
        isFinalized: true
      }
    });

    res.json({
      message: 'Attendance finalized successfully',
      attendance
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to finalize attendance', error });
  }
});

// Get attendance summary for a student
router.get('/students/:studentId/attendance-summary', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { studentId } = req.params;
  const { startDate, endDate } = req.query;

  try {
    // Check permissions
    const user = req.user;
    if (user.role.name === 'PARENT') {
      // Check if parent has access to this student
      const parent = await prisma.parent.findUnique({
        where: { userId: user.id }
      });

      const link = await prisma.parentStudent.findFirst({
        where: {
          parentId: parent?.id,
          studentId: parseInt(studentId)
        }
      });

      if (!link) {
        return res.status(403).json({ message: 'Not authorized to view this student' });
      }
    }

    const where: any = {
      studentId: parseInt(studentId)
    };

    if (startDate && endDate) {
      where.attendance = {
        date: {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string)
        }
      };
    }

    const records = await prisma.attendanceRecord.findMany({
      where,
      include: {
        attendance: true
      },
      orderBy: {
        attendance: {
          date: 'desc'
        }
      }
    });

    // Calculate summary
    const summary = {
      totalDays: records.length,
      present: records.filter(r => r.status === 'present').length,
      absent: records.filter(r => r.status === 'absent').length,
      late: records.filter(r => r.status === 'late').length,
      leave: records.filter(r => r.status === 'leave').length,
      holiday: records.filter(r => r.status === 'holiday').length,
      attendancePercentage: 0
    };

    const attendableDays = summary.totalDays - summary.holiday;
    if (attendableDays > 0) {
      summary.attendancePercentage = Math.round(
        ((summary.present + summary.late) / attendableDays) * 100
      );
    }

    res.json({
      summary,
      records
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch attendance summary', error });
  }
});

// Get monthly attendance report for a class
router.get('/class-sections/:classSectionId/monthly-report', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { classSectionId } = req.params;
  const { month, year } = req.query;

  if (!month || !year) {
    return res.status(400).json({ message: 'Month and year are required' });
  }

  try {
    const startDate = new Date(parseInt(year as string), parseInt(month as string) - 1, 1);
    const endDate = new Date(parseInt(year as string), parseInt(month as string), 0);

    // Get all students in the class
    const students = await prisma.student.findMany({
      where: {
        classSectionId: parseInt(classSectionId),
        status: 'active'
      },
      orderBy: {
        rollNumber: 'asc'
      }
    });

    // Get all attendance records for the month
    const attendanceRecords = await prisma.attendanceRecord.findMany({
      where: {
        student: {
          classSectionId: parseInt(classSectionId)
        },
        attendance: {
          date: {
            gte: startDate,
            lte: endDate
          }
        }
      },
      include: {
        attendance: true
      }
    });

    // Group records by student
    const studentAttendance = students.map(student => {
      const records = attendanceRecords.filter(r => r.studentId === student.id);
      const summary = {
        present: records.filter(r => r.status === 'present').length,
        absent: records.filter(r => r.status === 'absent').length,
        late: records.filter(r => r.status === 'late').length,
        leave: records.filter(r => r.status === 'leave').length,
        holiday: records.filter(r => r.status === 'holiday').length
      };

      const totalDays = records.length;
      const attendableDays = totalDays - summary.holiday;
      const attendancePercentage = attendableDays > 0
        ? Math.round(((summary.present + summary.late) / attendableDays) * 100)
        : 0;

      return {
        student,
        summary,
        attendancePercentage,
        records: records.map(r => ({
          date: r.attendance.date,
          status: r.status,
          remarks: r.remarks
        }))
      };
    });

    res.json({
      classSection: await prisma.classSection.findUnique({
        where: { id: parseInt(classSectionId) },
        include: {
          class: true,
          section: true
        }
      }),
      month: parseInt(month as string),
      year: parseInt(year as string),
      students: studentAttendance
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate monthly report', error });
  }
});

// Bulk update attendance (for corrections)
router.put('/attendance/:id/bulk-update', [
  authenticateUser,
  checkPermission('attendance.manage'),
  body('updates').isArray()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const { id } = req.params;
  const { updates } = req.body;

  try {
    // Check if attendance is finalized
    const attendance = await prisma.attendance.findUnique({
      where: {
        id: parseInt(id),
        schoolId: req.user.schoolId
      }
    });

    if (!attendance) {
      return res.status(404).json({ message: 'Attendance not found' });
    }

    if (attendance.isFinalized) {
      return res.status(400).json({ message: 'Cannot update finalized attendance' });
    }

    // Update records
    const result = await prisma.$transaction(async (tx) => {
      const updatedRecords = await Promise.all(
        updates.map((update: any) =>
          tx.attendanceRecord.update({
            where: {
              id: update.recordId
            },
            data: {
              status: update.status,
              remarks: update.remarks,
              arrivalTime: update.arrivalTime ? new Date(update.arrivalTime) : null
            }
          })
        )
      );

      // Recalculate totals
      const allRecords = await tx.attendanceRecord.findMany({
        where: { attendanceId: parseInt(id) }
      });

      const updatedAttendance = await tx.attendance.update({
        where: { id: parseInt(id) },
        data: {
          totalPresent: allRecords.filter(r => r.status === 'present').length,
          totalAbsent: allRecords.filter(r => r.status === 'absent').length,
          totalLate: allRecords.filter(r => r.status === 'late').length
        }
      });

      return { attendance: updatedAttendance, records: updatedRecords };
    });

    res.json({
      message: 'Attendance updated successfully',
      attendance: result.attendance
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update attendance', error });
  }
});

export default router;