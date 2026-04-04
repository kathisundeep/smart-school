import { Router } from 'express';
import bcrypt from 'bcrypt';
import { authMiddleware, requirePermission } from '../middleware/auth';

const router = Router();

// Get all students
router.get('/', authMiddleware, requirePermission('student.read'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { classId, page = 1, limit = 20, search } = req.query;
    
    const where: any = {};
    if (classId) where.classId = Number(classId);
    
    if (search) {
      where.user = {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
          { phone: { contains: search } }
        ]
      };
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [students, total] = await Promise.all([
      prisma.studentProfile.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              profilePicture: true,
              isActive: true,
              createdAt: true
            }
          },
          class: {
            select: {
              id: true,
              name: true,
              section: true
            }
          }
        },
        orderBy: { id: 'desc' }
      }),
      prisma.studentProfile.count({ where })
    ]);
    
    res.json({
      success: true,
      data: students,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get single student
router.get('/:id', authMiddleware, requirePermission('student.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const student = await prisma.studentProfile.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            profilePicture: true,
            preferredLanguage: true,
            theme: true,
            isActive: true,
            createdAt: true
          }
        },
        class: {
          include: {
            school: true
          }
        },
        attendance: {
          orderBy: { date: 'desc' },
          take: 30
        },
        fees: {
          include: {
            feeStructure: true
          },
          orderBy: { date: 'desc' },
          take: 10
        },
        results: {
          include: {
            exam: true
          },
          orderBy: { exam: { date: 'desc' } },
          take: 10
        }
      }
    });
    
    if (!student) {
      return res.status(404).json({ error: 'Student not found', success: false });
    }
    
    res.json({ success: true, data: student });
  } catch (error) {
    console.error('Error fetching student:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create student from approved application
router.post('/from-application/:applicationId', authMiddleware, requirePermission('student.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const application = await prisma.application.findUnique({
      where: { id: Number(req.params.applicationId) },
      include: { school: true }
    });
    
    if (!application) {
      return res.status(404).json({ error: 'Application not found', success: false });
    }
    
    if (application.status !== 'approved') {
      return res.status(400).json({ 
        error: 'Application must be approved before enrollment', 
        success: false 
      });
    }
    
    // Check if already enrolled
    const existingStudent = await prisma.user.findUnique({
      where: { email: `${application.applicationNumber}@student.school` }
    });
    
    if (existingStudent) {
      return res.status(400).json({ 
        error: 'Student already enrolled from this application', 
        success: false 
      });
    }
    
    // Find the class
    const targetClass = await prisma.class.findFirst({
      where: {
        name: application.applyingForGrade,
        schoolId: application.schoolId
      }
    });
    
    if (!targetClass) {
      return res.status(400).json({ 
        error: `Class ${application.applyingForGrade} not found`, 
        success: false 
      });
    }
    
    // Create student user and profile
    const result = await prisma.$transaction(async (tx) => {
      // Get student role
      const studentRole = await tx.role.findUnique({
        where: { name: 'STUDENT' }
      });
      
      if (!studentRole) {
        throw new Error('Student role not found');
      }
      
      // Generate student email and password
      const studentEmail = req.body.email || `${application.applicationNumber}@student.school`;
      const tempPassword = req.body.password || `Student@${application.applicationNumber}`;
      const hashedPassword = await bcrypt.hash(tempPassword, 10);
      
      // Create user
      const user = await tx.user.create({
        data: {
          email: studentEmail,
          username: application.applicationNumber,
          password: hashedPassword,
          name: `${application.firstName} ${application.lastName}`,
          phone: application.fatherPhone, // Primary contact
          roleId: studentRole.id,
          preferredLanguage: 'en',
          theme: 'light'
        }
      });
      
      // Create student profile
      const studentProfile = await tx.studentProfile.create({
        data: {
          userId: user.id,
          classId: targetClass.id
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true
            }
          },
          class: true
        }
      });
      
      // Update application status
      await tx.application.update({
        where: { id: Number(req.params.applicationId) },
        data: { status: 'enrolled' }
      });
      
      // Create parent user if requested
      if (req.body.createParentAccount) {
        const parentRole = await tx.role.findUnique({
          where: { name: 'PARENT' }
        });
        
        if (parentRole) {
          const parentEmail = application.fatherEmail || `${application.applicationNumber}.parent@school`;
          const parentPassword = `Parent@${application.applicationNumber}`;
          const hashedParentPassword = await bcrypt.hash(parentPassword, 10);
          
          await tx.user.create({
            data: {
              email: parentEmail,
              username: `${application.applicationNumber}_parent`,
              password: hashedParentPassword,
              name: application.fatherName,
              phone: application.fatherPhone,
              roleId: parentRole.id,
              preferredLanguage: 'en',
              theme: 'light'
            }
          });
        }
      }
      
      return {
        student: studentProfile,
        temporaryPassword: tempPassword,
        parentEmail: req.body.createParentAccount ? (application.fatherEmail || `${application.applicationNumber}.parent@school`) : null,
        parentPassword: req.body.createParentAccount ? `Parent@${application.applicationNumber}` : null
      };
    });
    
    // Send notification
    await prisma.notification.create({
      data: {
        title: 'Student Enrolled Successfully',
        message: `${application.firstName} ${application.lastName} has been enrolled in ${targetClass.name}`,
        type: 'success',
        userId: req.user.sub
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: result,
      message: 'Student enrolled successfully. Temporary credentials have been generated.'
    });
  } catch (error) {
    console.error('Error enrolling student:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Update student
router.put('/:id', authMiddleware, requirePermission('student.update'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { userData, profileData } = req.body;
    
    const existingStudent = await prisma.studentProfile.findUnique({
      where: { id: Number(req.params.id) },
      include: { user: true }
    });
    
    if (!existingStudent) {
      return res.status(404).json({ error: 'Student not found', success: false });
    }
    
    // Update in transaction
    const result = await prisma.$transaction(async (tx) => {
      if (userData) {
        // Hash password if provided
        if (userData.password) {
          userData.password = await bcrypt.hash(userData.password, 10);
        }
        
        await tx.user.update({
          where: { id: existingStudent.userId },
          data: userData
        });
      }
      
      const studentProfile = await tx.studentProfile.update({
        where: { id: Number(req.params.id) },
        data: profileData || {},
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true
            }
          },
          class: true
        }
      });
      
      return studentProfile;
    });
    
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error updating student:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Student attendance summary
router.get('/:id/attendance-summary', authMiddleware, requirePermission('student.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const { startDate, endDate } = req.query;
    
    const where: any = {
      studentId: Number(req.params.id)
    };
    
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }
    
    const attendance = await prisma.attendance.findMany({
      where,
      orderBy: { date: 'desc' }
    });
    
    const summary = {
      total: attendance.length,
      present: attendance.filter(a => a.status === 'present').length,
      absent: attendance.filter(a => a.status === 'absent').length,
      late: attendance.filter(a => a.status === 'late').length,
      holiday: attendance.filter(a => a.status === 'holiday').length,
      attendancePercentage: 0
    };
    
    if (summary.total > 0) {
      summary.attendancePercentage = Math.round(
        ((summary.present + summary.late) / (summary.total - summary.holiday)) * 100
      );
    }
    
    res.json({ 
      success: true, 
      data: {
        summary,
        records: attendance
      }
    });
  } catch (error) {
    console.error('Error fetching attendance summary:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Student fee summary
router.get('/:id/fee-summary', authMiddleware, requirePermission('student.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const student = await prisma.studentProfile.findUnique({
      where: { id: Number(req.params.id) },
      include: { class: true }
    });
    
    if (!student) {
      return res.status(404).json({ error: 'Student not found', success: false });
    }
    
    // Get fee structures for the class
    const feeStructures = await prisma.feeStructure.findMany({
      where: { classId: student.classId },
      include: {
        payments: {
          where: { studentId: Number(req.params.id) }
        }
      }
    });
    
    const summary = feeStructures.map(structure => {
      const totalPaid = structure.payments.reduce((sum, payment) => sum + payment.amount, 0);
      const balance = structure.amount - totalPaid;
      
      return {
        id: structure.id,
        amount: structure.amount,
        dueDate: structure.dueDate,
        totalPaid,
        balance,
        status: balance <= 0 ? 'paid' : new Date() > structure.dueDate ? 'overdue' : 'pending',
        payments: structure.payments
      };
    });
    
    const totalFees = summary.reduce((sum, fee) => sum + fee.amount, 0);
    const totalPaid = summary.reduce((sum, fee) => sum + fee.totalPaid, 0);
    const totalBalance = totalFees - totalPaid;
    
    res.json({ 
      success: true, 
      data: {
        summary: {
          totalFees,
          totalPaid,
          totalBalance,
          overdueAmount: summary
            .filter(f => f.status === 'overdue')
            .reduce((sum, f) => sum + f.balance, 0)
        },
        fees: summary
      }
    });
  } catch (error) {
    console.error('Error fetching fee summary:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

export default router;