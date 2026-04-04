import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateUser, checkPermission } from '../middleware/auth.multitenant';

const router = express.Router();

// ============================================
// PROGRESS REPORT MANAGEMENT
// ============================================

// Get progress reports for a student
router.get('/students/:studentId/progress', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { studentId } = req.params;
  const { term, academicYear } = req.query;

  try {
    // Check authorization
    if (req.user.role.name === 'PARENT') {
      const parent = await prisma.parent.findUnique({
        where: { userId: req.user.id }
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

    const where: any = { studentId: parseInt(studentId) };

    if (term) {
      where.term = term;
    }

    if (academicYear) {
      where.academicYear = academicYear;
    }

    const reports = await prisma.progressReport.findMany({
      where,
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
        },
        subject: true,
        teacher: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      },
      orderBy: [
        { academicYear: 'desc' },
        { term: 'asc' },
        { subject: { name: 'asc' } }
      ]
    });

    // Group by term and academic year
    const grouped = reports.reduce((acc: any, report) => {
      const key = `${report.academicYear}-${report.term}`;
      if (!acc[key]) {
        acc[key] = {
          academicYear: report.academicYear,
          term: report.term,
          student: report.student,
          reports: []
        };
      }
      acc[key].reports.push(report);
      return acc;
    }, {});

    res.json({
      student: reports[0]?.student || null,
      progressReports: Object.values(grouped)
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch progress reports', error });
  }
});

// Get progress reports for a class (teacher view)
router.get('/class-sections/:classSectionId/progress', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { classSectionId } = req.params;
  const { subjectId, term, academicYear } = req.query;

  try {
    // Check if teacher has access to this class
    if (req.user.role.name === 'TEACHER') {
      const teacher = await prisma.teacher.findUnique({
        where: { userId: req.user.id }
      });

      const assignment = await prisma.teacherAssignment.findFirst({
        where: {
          teacherId: teacher?.id,
          classSectionId: parseInt(classSectionId)
        }
      });

      if (!assignment) {
        return res.status(403).json({ message: 'Not authorized for this class' });
      }

      // If teacher is subject teacher, only show their subject
      if (assignment.subjectId && !assignment.isClassTeacher) {
        if (subjectId && parseInt(subjectId as string) !== assignment.subjectId) {
          return res.status(403).json({ message: 'Not authorized for this subject' });
        }
      }
    }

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

    const where: any = {
      student: {
        classSectionId: parseInt(classSectionId)
      }
    };

    if (subjectId) {
      where.subjectId = parseInt(subjectId as string);
    }

    if (term) {
      where.term = term;
    }

    if (academicYear) {
      where.academicYear = academicYear;
    } else {
      // Default to current academic year
      const currentAcademicYear = await prisma.academicYear.findFirst({
        where: {
          schoolId: req.user.schoolId,
          isCurrent: true
        }
      });
      where.academicYear = currentAcademicYear?.name;
    }

    const reports = await prisma.progressReport.findMany({
      where,
      include: {
        subject: true,
        student: true
      }
    });

    // Group by student
    const studentReports = students.map(student => {
      const studentProgress = reports.filter(r => r.studentId === student.id);
      
      // Calculate overall performance
      const validReports = studentProgress.filter(r => r.overallGrade);
      const avgPerformance = validReports.length > 0
        ? validReports.reduce((sum, r) => {
            const score = (r.writtenWork || 0) + (r.performance || 0) + (r.behavior || 0);
            return sum + score / 3;
          }, 0) / validReports.length
        : null;

      return {
        student,
        reports: studentProgress,
        summary: {
          totalSubjects: studentProgress.length,
          graded: validReports.length,
          averagePerformance: avgPerformance ? Math.round(avgPerformance) : null
        }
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
      term: term || 'all',
      academicYear: where.academicYear,
      students: studentReports
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch class progress reports', error });
  }
});

// Create or update progress report
router.post('/progress-reports', [
  authenticateUser,
  checkPermission('progress.manage'),
  body('studentId').isInt(),
  body('subjectId').isInt(),
  body('term').notEmpty(),
  body('academicYear').notEmpty()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    studentId, subjectId, term, academicYear,
    writtenWork, performance, behavior, overallGrade, remarks
  } = req.body;

  try {
    // Get teacher ID
    const teacher = await prisma.teacher.findUnique({
      where: { userId: req.user.id }
    });

    if (!teacher) {
      return res.status(403).json({ message: 'Only teachers can create progress reports' });
    }

    // Verify teacher teaches this subject to this student
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: { classSection: true }
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const assignment = await prisma.teacherAssignment.findFirst({
      where: {
        teacherId: teacher.id,
        classSectionId: student.classSectionId,
        OR: [
          { subjectId },
          { isClassTeacher: true }
        ]
      }
    });

    if (!assignment) {
      return res.status(403).json({ message: 'Not authorized to grade this student' });
    }

    // Check if report already exists
    const existing = await prisma.progressReport.findFirst({
      where: {
        studentId,
        subjectId,
        term,
        academicYear
      }
    });

    let report;
    if (existing) {
      // Update existing report
      report = await prisma.progressReport.update({
        where: { id: existing.id },
        data: {
          teacherId: teacher.id,
          writtenWork,
          performance,
          behavior,
          overallGrade,
          remarks,
          updatedAt: new Date()
        }
      });
    } else {
      // Create new report
      report = await prisma.progressReport.create({
        data: {
          studentId,
          teacherId: teacher.id,
          subjectId,
          term,
          academicYear,
          writtenWork,
          performance,
          behavior,
          overallGrade,
          remarks
        }
      });
    }

    // Notify parents
    const parents = await prisma.parentStudent.findMany({
      where: { studentId },
      include: { parent: true }
    });

    const subject = await prisma.subject.findUnique({
      where: { id: subjectId }
    });

    await Promise.all(
      parents.map(ps =>
        prisma.notification.create({
          data: {
            schoolId: req.user.schoolId,
            userId: ps.parent.userId,
            title: 'Progress Report Updated',
            message: `${subject?.name} progress report for ${term} has been updated`,
            type: 'info',
            category: 'progress',
            metadata: { 
              progressReportId: report.id,
              studentId,
              term,
              subject: subject?.name
            }
          }
        })
      )
    );

    res.status(201).json({
      message: 'Progress report saved successfully',
      report
    });
  } catch (error) {
    console.error('Error saving progress report:', error);
    res.status(500).json({ message: 'Failed to save progress report', error });
  }
});

// Bulk create/update progress reports
router.post('/progress-reports/bulk', [
  authenticateUser,
  checkPermission('progress.manage'),
  body('classSectionId').isInt(),
  body('subjectId').isInt(),
  body('term').notEmpty(),
  body('academicYear').notEmpty(),
  body('reports').isArray()
], async (req, res) => {
  const prisma = (req as any).prisma;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { classSectionId, subjectId, term, academicYear, reports } = req.body;

  try {
    // Get teacher ID
    const teacher = await prisma.teacher.findUnique({
      where: { userId: req.user.id }
    });

    if (!teacher) {
      return res.status(403).json({ message: 'Only teachers can create progress reports' });
    }

    // Verify teacher teaches this subject in this class
    const assignment = await prisma.teacherAssignment.findFirst({
      where: {
        teacherId: teacher.id,
        classSectionId,
        OR: [
          { subjectId },
          { isClassTeacher: true }
        ]
      }
    });

    if (!assignment) {
      return res.status(403).json({ message: 'Not authorized for this class/subject' });
    }

    // Process all reports in transaction
    const results = await prisma.$transaction(async (tx) => {
      const savedReports = [];

      for (const reportData of reports) {
        const { studentId, writtenWork, performance, behavior, overallGrade, remarks } = reportData;

        // Check if report exists
        const existing = await tx.progressReport.findFirst({
          where: {
            studentId,
            subjectId,
            term,
            academicYear
          }
        });

        let report;
        if (existing) {
          report = await tx.progressReport.update({
            where: { id: existing.id },
            data: {
              teacherId: teacher.id,
              writtenWork,
              performance,
              behavior,
              overallGrade,
              remarks
            }
          });
        } else {
          report = await tx.progressReport.create({
            data: {
              studentId,
              teacherId: teacher.id,
              subjectId,
              term,
              academicYear,
              writtenWork,
              performance,
              behavior,
              overallGrade,
              remarks
            }
          });
        }

        savedReports.push(report);
      }

      return savedReports;
    });

    res.json({
      message: `${results.length} progress reports saved successfully`,
      reports: results
    });
  } catch (error) {
    console.error('Error saving bulk progress reports:', error);
    res.status(500).json({ message: 'Failed to save progress reports', error });
  }
});

// Generate report card for a student
router.get('/students/:studentId/report-card', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { studentId } = req.params;
  const { term, academicYear } = req.query;

  try {
    // Check authorization
    if (req.user.role.name === 'PARENT') {
      const parent = await prisma.parent.findUnique({
        where: { userId: req.user.id }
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

    const student = await prisma.student.findUnique({
      where: { id: parseInt(studentId) },
      include: {
        classSection: {
          include: {
            class: true,
            section: true
          }
        },
        school: true
      }
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const where: any = { studentId: parseInt(studentId) };

    if (term) {
      where.term = term;
    }

    if (academicYear) {
      where.academicYear = academicYear;
    } else {
      // Default to current academic year
      const currentAcademicYear = await prisma.academicYear.findFirst({
        where: {
          schoolId: student.schoolId,
          isCurrent: true
        }
      });
      where.academicYear = currentAcademicYear?.name;
    }

    const progressReports = await prisma.progressReport.findMany({
      where,
      include: {
        subject: true,
        teacher: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      },
      orderBy: {
        subject: { name: 'asc' }
      }
    });

    // Calculate attendance
    const attendanceSummary = await prisma.attendanceRecord.aggregate({
      where: {
        studentId: parseInt(studentId),
        attendance: {
          academicYear: {
            name: where.academicYear
          }
        }
      },
      _count: {
        _all: true
      }
    });

    const presentCount = await prisma.attendanceRecord.count({
      where: {
        studentId: parseInt(studentId),
        status: { in: ['present', 'late'] },
        attendance: {
          academicYear: {
            name: where.academicYear
          }
        }
      }
    });

    // Calculate overall performance
    const validReports = progressReports.filter(r => r.overallGrade);
    const totalScore = validReports.reduce((sum, r) => {
      const score = (r.writtenWork || 0) + (r.performance || 0) + (r.behavior || 0);
      return sum + score / 3;
    }, 0);

    const averageScore = validReports.length > 0 ? totalScore / validReports.length : 0;
    const attendancePercentage = attendanceSummary._count._all > 0
      ? Math.round((presentCount / attendanceSummary._count._all) * 100)
      : 0;

    // Get class teacher remarks
    const classTeacher = await prisma.teacherAssignment.findFirst({
      where: {
        classSectionId: student.classSectionId,
        isClassTeacher: true
      },
      include: {
        teacher: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    res.json({
      student,
      academicYear: where.academicYear,
      term: term || 'All Terms',
      progressReports,
      summary: {
        totalSubjects: progressReports.length,
        averageScore: Math.round(averageScore),
        attendancePercentage,
        totalDays: attendanceSummary._count._all,
        presentDays: presentCount,
        overallGrade: getOverallGrade(averageScore)
      },
      classTeacher: classTeacher?.teacher
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate report card', error });
  }
});

// Helper function to determine overall grade
function getOverallGrade(score: number): string {
  if (score >= 90) return 'A+';
  if (score >= 80) return 'A';
  if (score >= 70) return 'B+';
  if (score >= 60) return 'B';
  if (score >= 50) return 'C';
  if (score >= 40) return 'D';
  return 'F';
}

// Get performance analytics for a class
router.get('/analytics/class-performance', authenticateUser, async (req, res) => {
  const prisma = (req as any).prisma;
  const { classSectionId, term, academicYear } = req.query;

  try {
    if (!req.user.role.permissions.includes('reports.view')) {
      return res.status(403).json({ message: 'Not authorized to view analytics' });
    }

    const where: any = {};

    if (classSectionId) {
      where.student = { classSectionId: parseInt(classSectionId as string) };
    }

    if (term) {
      where.term = term;
    }

    if (academicYear) {
      where.academicYear = academicYear;
    }

    const reports = await prisma.progressReport.findMany({
      where,
      include: {
        subject: true,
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
    });

    // Group by subject and calculate averages
    const subjectAnalytics = reports.reduce((acc: any, report) => {
      const subjectId = report.subjectId;
      if (!acc[subjectId]) {
        acc[subjectId] = {
          subject: report.subject,
          totalStudents: 0,
          totalScore: 0,
          gradeDistribution: { 'A+': 0, 'A': 0, 'B+': 0, 'B': 0, 'C': 0, 'D': 0, 'F': 0 }
        };
      }

      if (report.overallGrade) {
        acc[subjectId].totalStudents++;
        const score = ((report.writtenWork || 0) + (report.performance || 0) + (report.behavior || 0)) / 3;
        acc[subjectId].totalScore += score;
        acc[subjectId].gradeDistribution[report.overallGrade]++;
      }

      return acc;
    }, {});

    const analytics = Object.values(subjectAnalytics).map((data: any) => ({
      subject: data.subject,
      averageScore: data.totalStudents > 0 ? Math.round(data.totalScore / data.totalStudents) : 0,
      totalStudents: data.totalStudents,
      gradeDistribution: data.gradeDistribution
    }));

    res.json({
      term: term || 'All Terms',
      academicYear: academicYear || 'Current',
      analytics
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch performance analytics', error });
  }
});

export default router;