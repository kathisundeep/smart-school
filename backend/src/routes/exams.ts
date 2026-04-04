import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';

const router = Router();

// Get all exams
router.get('/', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { 
      page = 1, 
      limit = 20, 
      classId, 
      type,
      status,
      startDate,
      endDate,
      search,
      academicYear
    } = req.query;
    
    const where: any = {};
    
    // Role-based filtering
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      include: { 
        role: true,
        studentProfile: true,
        teacherProfile: true
      }
    });
    
    if (user?.role.name === 'STUDENT') {
      // Students see only their class exams
      if (user.studentProfile) {
        where.classId = user.studentProfile.classId;
      }
    } else if (user?.role.name === 'PARENT') {
      // Parents see their children's exams
      const children = await prisma.parentStudentMapping.findMany({
        where: { parentId: req.user.sub },
        include: { student: true }
      });
      const classIds = [...new Set(children.map(c => c.student.classId))];
      where.classId = { in: classIds };
    }
    
    if (classId) {
      where.classId = Number(classId);
    }
    
    if (type) {
      where.type = type;
    }
    
    if (academicYear) {
      where.academicYear = academicYear;
    }
    
    if (status) {
      const now = new Date();
      if (status === 'upcoming') {
        where.date = { gt: now };
      } else if (status === 'ongoing') {
        where.AND = [
          { date: { lte: now } },
          { endDate: { gte: now } }
        ];
      } else if (status === 'completed') {
        where.endDate = { lt: now };
      }
    }
    
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } }
      ];
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [exams, total] = await Promise.all([
      prisma.exam.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          class: {
            select: {
              id: true,
              name: true,
              section: true
            }
          },
          subjects: {
            include: {
              subject: true,
              _count: {
                select: {
                  results: true
                }
              }
            }
          },
          _count: {
            select: {
              results: true
            }
          }
        },
        orderBy: { date: 'desc' }
      }),
      prisma.exam.count({ where })
    ]);
    
    res.json({
      success: true,
      data: exams,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching exams:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get single exam with details
router.get('/:id', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const exam = await prisma.exam.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        class: {
          include: {
            _count: {
              select: { students: true }
            }
          }
        },
        subjects: {
          include: {
            subject: true,
            results: {
              include: {
                student: {
                  include: {
                    user: {
                      select: {
                        name: true,
                        email: true
                      }
                    }
                  }
                }
              },
              orderBy: { score: 'desc' }
            }
          }
        }
      }
    });
    
    if (!exam) {
      return res.status(404).json({ error: 'Exam not found', success: false });
    }
    
    // Filter results based on role
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      include: { role: true, studentProfile: true }
    });
    
    if (user?.role.name === 'STUDENT') {
      // Students see only their own results
      exam.subjects.forEach(subject => {
        subject.results = subject.results.filter(
          r => r.studentId === user.studentProfile?.id
        );
      });
    } else if (user?.role.name === 'PARENT') {
      // Parents see only their children's results
      const children = await prisma.parentStudentMapping.findMany({
        where: { parentId: req.user.sub },
        select: { studentId: true }
      });
      const studentIds = children.map(c => c.studentId);
      
      exam.subjects.forEach(subject => {
        subject.results = subject.results.filter(
          r => studentIds.includes(r.studentId)
        );
      });
    }
    
    res.json({ success: true, data: exam });
  } catch (error) {
    console.error('Error fetching exam:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create exam
router.post('/', authMiddleware, requirePermission('exam.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      name,
      description,
      type = 'term',
      date,
      endDate,
      classId,
      subjects,
      totalMarks,
      passingMarks,
      academicYear,
      term
    } = req.body;
    
    if (!name || !date || !classId || !subjects || subjects.length === 0) {
      return res.status(400).json({ 
        error: 'Name, date, class, and subjects are required', 
        success: false 
      });
    }
    
    // Create exam with subjects
    const exam = await prisma.exam.create({
      data: {
        name,
        description,
        type,
        date: new Date(date),
        endDate: endDate ? new Date(endDate) : new Date(date),
        classId: Number(classId),
        totalMarks: totalMarks || 100,
        passingMarks: passingMarks || 35,
        academicYear: academicYear || new Date().getFullYear().toString(),
        term,
        createdById: req.user.sub
      }
    });
    
    // Create exam subjects
    await prisma.examSubject.createMany({
      data: subjects.map((subject: any) => ({
        examId: exam.id,
        subjectId: subject.subjectId,
        date: new Date(subject.date || date),
        startTime: subject.startTime,
        endTime: subject.endTime,
        maxMarks: subject.maxMarks || 100,
        passingMarks: subject.passingMarks || 35,
        examiner: subject.examiner,
        room: subject.room
      }))
    });
    
    // Get complete exam data
    const createdExam = await prisma.exam.findUnique({
      where: { id: exam.id },
      include: {
        class: true,
        subjects: {
          include: {
            subject: true
          }
        }
      }
    });
    
    // Send notifications to students
    const students = await prisma.studentProfile.findMany({
      where: { classId: Number(classId) },
      include: { user: true }
    });
    
    if (students.length > 0) {
      await prisma.notification.createMany({
        data: students.map(student => ({
          userId: student.userId,
          title: 'New Exam Scheduled',
          message: `${name} has been scheduled for ${new Date(date).toLocaleDateString()}`,
          type: 'info',
          channel: 'in-app',
          metadata: {
            examId: exam.id,
            examName: name,
            examDate: date
          }
        }))
      });
    }
    
    res.status(201).json({ 
      success: true, 
      data: createdExam,
      message: 'Exam created successfully'
    });
  } catch (error) {
    console.error('Error creating exam:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Update exam
router.put('/:id', authMiddleware, requirePermission('exam.update'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const exam = await prisma.exam.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!exam) {
      return res.status(404).json({ error: 'Exam not found', success: false });
    }
    
    const {
      name,
      description,
      date,
      endDate,
      totalMarks,
      passingMarks,
      subjects
    } = req.body;
    
    // Update exam
    const updated = await prisma.exam.update({
      where: { id: Number(req.params.id) },
      data: {
        name,
        description,
        date: date ? new Date(date) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        totalMarks,
        passingMarks
      }
    });
    
    // Update subjects if provided
    if (subjects && Array.isArray(subjects)) {
      // Delete existing subjects
      await prisma.examSubject.deleteMany({
        where: { examId: Number(req.params.id) }
      });
      
      // Create new subjects
      await prisma.examSubject.createMany({
        data: subjects.map((subject: any) => ({
          examId: Number(req.params.id),
          subjectId: subject.subjectId,
          date: new Date(subject.date || exam.date),
          startTime: subject.startTime,
          endTime: subject.endTime,
          maxMarks: subject.maxMarks || 100,
          passingMarks: subject.passingMarks || 35,
          examiner: subject.examiner,
          room: subject.room
        }))
      });
    }
    
    const updatedExam = await prisma.exam.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        class: true,
        subjects: {
          include: {
            subject: true
          }
        }
      }
    });
    
    res.json({ 
      success: true, 
      data: updatedExam,
      message: 'Exam updated successfully'
    });
  } catch (error) {
    console.error('Error updating exam:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Delete exam
router.delete('/:id', authMiddleware, requirePermission('exam.delete'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const exam = await prisma.exam.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        _count: {
          select: { results: true }
        }
      }
    });
    
    if (!exam) {
      return res.status(404).json({ error: 'Exam not found', success: false });
    }
    
    if (exam._count.results > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete exam with existing results', 
        success: false 
      });
    }
    
    await prisma.exam.delete({
      where: { id: Number(req.params.id) }
    });
    
    res.json({ success: true, message: 'Exam deleted successfully' });
  } catch (error) {
    console.error('Error deleting exam:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Enter exam results
router.post('/:examId/results', authMiddleware, requirePermission('exam.grade'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { results } = req.body;
    
    if (!results || !Array.isArray(results)) {
      return res.status(400).json({ 
        error: 'Results array is required', 
        success: false 
      });
    }
    
    const exam = await prisma.exam.findUnique({
      where: { id: Number(req.params.examId) },
      include: {
        subjects: true
      }
    });
    
    if (!exam) {
      return res.status(404).json({ error: 'Exam not found', success: false });
    }
    
    // Validate results
    for (const result of results) {
      const examSubject = exam.subjects.find(
        s => s.subjectId === result.subjectId
      );
      
      if (!examSubject) {
        return res.status(400).json({ 
          error: `Subject ${result.subjectId} is not part of this exam`, 
          success: false 
        });
      }
      
      if (result.score > examSubject.maxMarks) {
        return res.status(400).json({ 
          error: `Score cannot exceed max marks (${examSubject.maxMarks}) for subject`, 
          success: false 
        });
      }
    }
    
    // Create or update results
    const createdResults = await Promise.all(
      results.map(async (result: any) => {
        const examSubject = exam.subjects.find(
          s => s.subjectId === result.subjectId
        );
        
        return prisma.examResult.upsert({
          where: {
            examId_studentId_subjectId: {
              examId: Number(req.params.examId),
              studentId: result.studentId,
              subjectId: result.subjectId
            }
          },
          update: {
            score: result.score,
            grade: calculateGrade(result.score, examSubject!.maxMarks),
            remarks: result.remarks,
            attendance: result.attendance || 'present',
            practicalScore: result.practicalScore,
            theoryScore: result.theoryScore,
            gradedById: req.user.sub,
            gradedAt: new Date()
          },
          create: {
            examId: Number(req.params.examId),
            studentId: result.studentId,
            subjectId: result.subjectId,
            score: result.score,
            grade: calculateGrade(result.score, examSubject!.maxMarks),
            remarks: result.remarks,
            attendance: result.attendance || 'present',
            practicalScore: result.practicalScore,
            theoryScore: result.theoryScore,
            gradedById: req.user.sub,
            gradedAt: new Date()
          }
        });
      })
    );
    
    // Calculate and update overall results
    await updateOverallResults(prisma, Number(req.params.examId));
    
    res.status(201).json({ 
      success: true, 
      data: createdResults,
      message: `Entered results for ${createdResults.length} entries`
    });
  } catch (error) {
    console.error('Error entering exam results:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get exam results for a student
router.get('/:examId/results/student/:studentId', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const results = await prisma.examResult.findMany({
      where: {
        examId: Number(req.params.examId),
        studentId: Number(req.params.studentId)
      },
      include: {
        subject: true,
        exam: {
          include: {
            subjects: true
          }
        },
        gradedBy: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });
    
    if (results.length === 0) {
      return res.status(404).json({ 
        error: 'No results found for this student', 
        success: false 
      });
    }
    
    // Calculate overall performance
    const exam = results[0].exam;
    const totalMaxMarks = exam.subjects.reduce((sum, s) => sum + s.maxMarks, 0);
    const totalScore = results.reduce((sum, r) => sum + r.score, 0);
    const percentage = (totalScore / totalMaxMarks) * 100;
    const overallGrade = calculateOverallGrade(percentage);
    
    // Get class rank
    const rank = await getStudentRank(
      prisma,
      Number(req.params.examId),
      Number(req.params.studentId),
      exam.classId
    );
    
    res.json({
      success: true,
      data: {
        results,
        summary: {
          totalScore,
          totalMaxMarks,
          percentage: percentage.toFixed(2),
          overallGrade,
          rank,
          isPassed: results.every(r => r.score >= (exam.subjects.find(s => s.subjectId === r.subjectId)?.passingMarks || 35))
        }
      }
    });
  } catch (error) {
    console.error('Error fetching exam results:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get class performance analytics
router.get('/:examId/analytics', authMiddleware, requirePermission('exam.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const exam = await prisma.exam.findUnique({
      where: { id: Number(req.params.examId) },
      include: {
        class: {
          include: {
            _count: {
              select: { students: true }
            }
          }
        },
        subjects: {
          include: {
            subject: true,
            results: true
          }
        }
      }
    });
    
    if (!exam) {
      return res.status(404).json({ error: 'Exam not found', success: false });
    }
    
    const totalStudents = exam.class._count.students;
    
    // Subject-wise analytics
    const subjectAnalytics = exam.subjects.map(examSubject => {
      const results = examSubject.results;
      const scores = results.map(r => r.score);
      
      return {
        subject: examSubject.subject,
        maxMarks: examSubject.maxMarks,
        passingMarks: examSubject.passingMarks,
        studentsAppeared: results.length,
        studentsPassed: results.filter(r => r.score >= examSubject.passingMarks).length,
        averageScore: scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
        highestScore: scores.length > 0 ? Math.max(...scores) : 0,
        lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
        passPercentage: results.length > 0 
          ? (results.filter(r => r.score >= examSubject.passingMarks).length / results.length) * 100 
          : 0
      };
    });
    
    // Overall class performance
    const allResults = exam.subjects.flatMap(s => s.results);
    const studentsWithResults = new Set(allResults.map(r => r.studentId)).size;
    
    // Grade distribution
    const gradeDistribution = {
      A: 0,
      B: 0,
      C: 0,
      D: 0,
      F: 0
    };
    
    // Calculate grade distribution based on overall percentage
    const studentPerformances = new Map();
    
    allResults.forEach(result => {
      if (!studentPerformances.has(result.studentId)) {
        studentPerformances.set(result.studentId, { totalScore: 0, totalMaxMarks: 0 });
      }
      const perf = studentPerformances.get(result.studentId);
      perf.totalScore += result.score;
      perf.totalMaxMarks += exam.subjects.find(s => s.subjectId === result.subjectId)?.maxMarks || 0;
    });
    
    studentPerformances.forEach(perf => {
      const percentage = (perf.totalScore / perf.totalMaxMarks) * 100;
      const grade = calculateOverallGrade(percentage);
      gradeDistribution[grade as keyof typeof gradeDistribution]++;
    });
    
    res.json({
      success: true,
      data: {
        exam: {
          id: exam.id,
          name: exam.name,
          date: exam.date,
          class: exam.class
        },
        totalStudents,
        studentsAppeared: studentsWithResults,
        absentees: totalStudents - studentsWithResults,
        subjectAnalytics,
        gradeDistribution,
        overallPassPercentage: studentsWithResults > 0
          ? (Object.entries(gradeDistribution).filter(([grade]) => grade !== 'F').reduce((sum, [, count]) => sum + count, 0) / studentsWithResults) * 100
          : 0
      }
    });
  } catch (error) {
    console.error('Error fetching exam analytics:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Generate report cards
router.get('/:examId/report-cards', authMiddleware, requirePermission('exam.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const { studentId } = req.query;
    
    const where: any = {
      examId: Number(req.params.examId)
    };
    
    if (studentId) {
      where.studentId = Number(studentId);
    }
    
    const results = await prisma.examResult.findMany({
      where,
      include: {
        student: {
          include: {
            user: true,
            class: true
          }
        },
        subject: true,
        exam: {
          include: {
            subjects: true
          }
        }
      },
      orderBy: [
        { studentId: 'asc' },
        { subjectId: 'asc' }
      ]
    });
    
    // Group results by student
    const reportCards = new Map();
    
    results.forEach(result => {
      if (!reportCards.has(result.studentId)) {
        reportCards.set(result.studentId, {
          student: result.student,
          exam: result.exam,
          results: [],
          summary: {
            totalScore: 0,
            totalMaxMarks: 0,
            percentage: 0,
            overallGrade: '',
            rank: 0,
            remarks: ''
          }
        });
      }
      
      const card = reportCards.get(result.studentId);
      card.results.push(result);
      card.summary.totalScore += result.score;
      card.summary.totalMaxMarks += result.exam.subjects.find(s => s.subjectId === result.subjectId)?.maxMarks || 0;
    });
    
    // Calculate summaries and ranks
    const cardArray = Array.from(reportCards.values());
    
    for (const card of cardArray) {
      card.summary.percentage = (card.summary.totalScore / card.summary.totalMaxMarks) * 100;
      card.summary.overallGrade = calculateOverallGrade(card.summary.percentage);
      card.summary.rank = await getStudentRank(
        prisma,
        Number(req.params.examId),
        card.student.id,
        card.student.classId
      );
      card.summary.remarks = generateRemarks(card.summary.percentage, card.summary.rank);
    }
    
    res.json({
      success: true,
      data: cardArray.sort((a, b) => a.summary.rank - b.summary.rank)
    });
  } catch (error) {
    console.error('Error generating report cards:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Helper functions
function calculateGrade(score: number, maxMarks: number): string {
  const percentage = (score / maxMarks) * 100;
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 60) return 'C';
  if (percentage >= 50) return 'D';
  if (percentage >= 40) return 'E';
  return 'F';
}

function calculateOverallGrade(percentage: number): string {
  if (percentage >= 90) return 'A';
  if (percentage >= 80) return 'B';
  if (percentage >= 70) return 'C';
  if (percentage >= 60) return 'D';
  return 'F';
}

async function getStudentRank(prisma: any, examId: number, studentId: number, classId: number): Promise<number> {
  // Get all students' total scores for the exam
  const allResults = await prisma.$queryRaw<any[]>`
    SELECT 
      er.studentId,
      SUM(er.score) as totalScore
    FROM ExamResult er
    JOIN StudentProfile sp ON er.studentId = sp.id
    WHERE er.examId = ${examId} AND sp.classId = ${classId}
    GROUP BY er.studentId
    ORDER BY totalScore DESC
  `;
  
  const studentRank = allResults.findIndex(r => r.studentId === studentId) + 1;
  return studentRank || 0;
}

async function updateOverallResults(prisma: any, examId: number): Promise<void> {
  // This function can be used to update cached overall results
  // Implementation depends on specific requirements
}

function generateRemarks(percentage: number, rank: number): string {
  if (percentage >= 90) {
    return 'Excellent performance! Keep up the outstanding work.';
  } else if (percentage >= 80) {
    return 'Very good performance. Continue your hard work.';
  } else if (percentage >= 70) {
    return 'Good performance. There is room for improvement.';
  } else if (percentage >= 60) {
    return 'Satisfactory performance. More effort needed in some areas.';
  } else if (percentage >= 50) {
    return 'Needs improvement. Focus on weak subjects.';
  } else {
    return 'Requires significant improvement. Extra attention needed.';
  }
}

export default router;