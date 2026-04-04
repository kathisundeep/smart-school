import { Router } from 'express';
import { authenticate, requirePermission, AuthRequest } from '../middleware/auth';

const router = Router();

// Get fee categories
router.get('/categories', authenticate, requirePermission('fee.view'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { schoolId, type, isActive } = req.query;
    
    const where: any = {};
    if (schoolId) where.schoolId = Number(schoolId);
    if (type) where.type = type;
    if (isActive !== undefined) where.isActive = isActive === 'true';

    const categories = await prisma.feeCategory.findMany({
      where,
      include: {
        _count: {
          select: {
            feeStructures: true
          }
        }
      },
      orderBy: { name: 'asc' }
    });

    res.json(categories);
  } catch (error) {
    console.error('Error fetching fee categories:', error);
    res.status(500).json({ error: 'Failed to fetch fee categories' });
  }
});

// Create fee category
router.post('/categories', authenticate, requirePermission('fee.create'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { name, description, type, schoolId } = req.body;

    const category = await prisma.feeCategory.create({
      data: {
        name,
        description,
        type,
        schoolId: Number(schoolId)
      }
    });

    res.status(201).json(category);
  } catch (error) {
    console.error('Error creating fee category:', error);
    res.status(500).json({ error: 'Failed to create fee category' });
  }
});

// Get fee structures
router.get('/structures', authenticate, requirePermission('fee.view'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { classId, categoryId, academicYear, page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {};
    if (classId) where.classId = Number(classId);
    if (categoryId) where.categoryId = Number(categoryId);
    if (academicYear) where.academicYear = academicYear;

    const [structures, total] = await Promise.all([
      prisma.feeStructure.findMany({
        where,
        include: {
          category: true,
          class: true,
          _count: {
            select: {
              payments: true,
              paymentDetails: true
            }
          }
        },
        orderBy: { dueDate: 'asc' },
        skip,
        take: Number(limit)
      }),
      prisma.feeStructure.count({ where })
    ]);

    res.json({
      data: structures,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching fee structures:', error);
    res.status(500).json({ error: 'Failed to fetch fee structures' });
  }
});

// Create fee structure
router.post('/structures', authenticate, requirePermission('fee.create'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { categoryId, amount, dueDate, classId, academicYear } = req.body;

    const structure = await prisma.feeStructure.create({
      data: {
        categoryId: Number(categoryId),
        amount: Number(amount),
        dueDate: new Date(dueDate),
        classId: Number(classId),
        academicYear
      },
      include: {
        category: true,
        class: true
      }
    });

    res.status(201).json(structure);
  } catch (error) {
    console.error('Error creating fee structure:', error);
    res.status(500).json({ error: 'Failed to create fee structure' });
  }
});

// Get student fee summary
router.get('/students/:studentId/summary', authenticate, requirePermission('fee.view'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const studentId = Number(req.params.studentId);
    const { academicYear } = req.query;

    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            phone: true
          }
        },
        class: true
      }
    });

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Get fee structures for student's class
    const feeStructures = await prisma.feeStructure.findMany({
      where: {
        classId: student.classId,
        academicYear: academicYear as string || new Date().getFullYear().toString() + '-' + (new Date().getFullYear() + 1).toString().slice(2)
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

    // Get student discounts
    const discounts = await prisma.studentDiscount.findMany({
      where: {
        studentId,
        validTill: {
          gte: new Date()
        }
      },
      include: {
        discount: true
      }
    });

    // Calculate totals
    const totalAmount = feeStructures.reduce((sum, fs) => sum + fs.amount, 0);
    const totalPaid = feeStructures.reduce((sum, fs) => {
      const paid = fs.paymentDetails.reduce((pSum, pd) => pSum + pd.amount, 0);
      return sum + paid;
    }, 0);

    // Apply discounts
    const totalDiscount = discounts.reduce((sum, sd) => {
      if (sd.discount.type === 'percentage') {
        return sum + (totalAmount * sd.discount.value / 100);
      }
      return sum + sd.discount.value;
    }, 0);

    const totalDue = totalAmount - totalPaid - totalDiscount;

    // Get recent payments
    const recentPayments = await prisma.feePayment.findMany({
      where: { studentId },
      orderBy: { paymentDate: 'desc' },
      take: 5,
      include: {
        collectedBy: {
          select: {
            name: true
          }
        },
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

    res.json({
      student,
      summary: {
        totalAmount,
        totalPaid,
        totalDiscount,
        totalDue,
        feeStructures: feeStructures.map(fs => ({
          ...fs,
          paid: fs.paymentDetails.reduce((sum, pd) => sum + pd.amount, 0),
          due: fs.amount - fs.paymentDetails.reduce((sum, pd) => sum + pd.amount, 0)
        }))
      },
      discounts,
      recentPayments
    });
  } catch (error) {
    console.error('Error fetching student fee summary:', error);
    res.status(500).json({ error: 'Failed to fetch fee summary' });
  }
});

// Record fee payment
router.post('/payments', authenticate, requirePermission('fee.create'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { studentId, amount, paymentMethod, transactionId, remarks, paymentDetails } = req.body;
    const collectedById = req.user!.id;

    // Generate receipt number
    const lastPayment = await prisma.feePayment.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { receiptNumber: true }
    });

    const lastReceiptNumber = lastPayment?.receiptNumber || 'REC-000000';
    const receiptCounter = parseInt(lastReceiptNumber.split('-')[1]) + 1;
    const receiptNumber = `REC-${receiptCounter.toString().padStart(6, '0')}`;

    // Create payment with details
    const payment = await prisma.feePayment.create({
      data: {
        studentId: Number(studentId),
        amount: Number(amount),
        paymentMethod,
        transactionId,
        receiptNumber,
        collectedById,
        remarks,
        paymentDetails: {
          create: paymentDetails.map((detail: any) => ({
            feeStructureId: Number(detail.feeStructureId),
            amount: Number(detail.amount)
          }))
        }
      },
      include: {
        student: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
                phone: true
              }
            }
          }
        },
        collectedBy: {
          select: {
            name: true
          }
        },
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

    // Send notification (would be implemented)
    await prisma.notification.create({
      data: {
        title: 'Fee Payment Received',
        message: `Fee payment of ₹${amount} received for ${payment.student.user.name}`,
        type: 'success',
        userId: payment.student.userId
      }
    });

    res.status(201).json(payment);
  } catch (error) {
    console.error('Error recording fee payment:', error);
    res.status(500).json({ error: 'Failed to record fee payment' });
  }
});

// Get payment receipt
router.get('/payments/:id/receipt', authenticate, requirePermission('fee.view'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const payment = await prisma.feePayment.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        student: {
          include: {
            user: true,
            class: true
          }
        },
        collectedBy: {
          select: {
            name: true
          }
        },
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

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    // Get school details
    const school = await prisma.school.findFirst({
      include: {
        branding: true
      }
    });

    res.json({
      payment,
      school
    });
  } catch (error) {
    console.error('Error fetching payment receipt:', error);
    res.status(500).json({ error: 'Failed to fetch payment receipt' });
  }
});

// Send fee reminder
router.post('/reminders', authenticate, requirePermission('fee.create'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { studentIds, type, channel, message } = req.body;

    // Get students with due fees
    const students = await prisma.studentProfile.findMany({
      where: {
        id: {
          in: studentIds.map((id: string) => Number(id))
        }
      },
      include: {
        user: true,
        class: true
      }
    });

    // Create reminders
    const reminders = await Promise.all(
      students.map(async (student) => {
        // Calculate due amount (simplified)
        const dueAmount = 5000; // Would be calculated from fee structures

        const reminder = await prisma.feeReminder.create({
          data: {
            studentId: student.id,
            type,
            channel,
            message: message.replace('{name}', student.user.name).replace('{amount}', dueAmount.toString()),
            dueAmount,
            status: 'sent'
          }
        });

        // Send notification
        await prisma.notification.create({
          data: {
            title: 'Fee Payment Reminder',
            message: `Fee payment of ₹${dueAmount} is due`,
            type: 'warning',
            channel: 'in-app',
            userId: student.userId
          }
        });

        return reminder;
      })
    );

    res.json({
      message: `${reminders.length} fee reminders sent successfully`,
      reminders
    });
  } catch (error) {
    console.error('Error sending fee reminders:', error);
    res.status(500).json({ error: 'Failed to send fee reminders' });
  }
});

// Get fee discounts
router.get('/discounts', authenticate, requirePermission('fee.view'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { isActive } = req.query;
    
    const where: any = {};
    if (isActive !== undefined) where.isActive = isActive === 'true';

    const discounts = await prisma.feeDiscount.findMany({
      where,
      include: {
        _count: {
          select: {
            studentDiscounts: true
          }
        }
      },
      orderBy: { name: 'asc' }
    });

    res.json(discounts);
  } catch (error) {
    console.error('Error fetching fee discounts:', error);
    res.status(500).json({ error: 'Failed to fetch fee discounts' });
  }
});

// Create fee discount
router.post('/discounts', authenticate, requirePermission('fee.create'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { name, type, value, criteria } = req.body;

    const discount = await prisma.feeDiscount.create({
      data: {
        name,
        type,
        value: Number(value),
        criteria
      }
    });

    res.status(201).json(discount);
  } catch (error) {
    console.error('Error creating fee discount:', error);
    res.status(500).json({ error: 'Failed to create fee discount' });
  }
});

// Apply discount to student
router.post('/students/:studentId/discounts', authenticate, requirePermission('fee.update'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const studentId = Number(req.params.studentId);
    const { discountId, validFrom, validTill, reason } = req.body;
    const approvedBy = req.user!.id;

    // Check if discount already applied
    const existing = await prisma.studentDiscount.findFirst({
      where: {
        studentId,
        discountId: Number(discountId)
      }
    });

    if (existing) {
      return res.status(400).json({ error: 'Discount already applied to this student' });
    }

    const studentDiscount = await prisma.studentDiscount.create({
      data: {
        studentId,
        discountId: Number(discountId),
        validFrom: new Date(validFrom),
        validTill: validTill ? new Date(validTill) : undefined,
        approvedBy,
        reason
      },
      include: {
        student: {
          include: {
            user: true
          }
        },
        discount: true
      }
    });

    res.status(201).json(studentDiscount);
  } catch (error) {
    console.error('Error applying discount:', error);
    res.status(500).json({ error: 'Failed to apply discount' });
  }
});

// Get fee reports
router.get('/reports/collection', authenticate, requirePermission('fee.view'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { startDate, endDate, classId, paymentMethod } = req.query;

    const where: any = {};
    if (startDate && endDate) {
      where.paymentDate = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }
    if (classId) {
      where.student = {
        classId: Number(classId)
      };
    }
    if (paymentMethod) where.paymentMethod = paymentMethod;

    const payments = await prisma.feePayment.findMany({
      where,
      include: {
        student: {
          include: {
            user: true,
            class: true
          }
        },
        collectedBy: {
          select: {
            name: true
          }
        },
        paymentDetails: {
          include: {
            feeStructure: {
              include: {
                category: true
              }
            }
          }
        }
      },
      orderBy: { paymentDate: 'desc' }
    });

    // Calculate summaries
    const summary = {
      totalAmount: payments.reduce((sum, p) => sum + p.amount, 0),
      totalPayments: payments.length,
      byMethod: {} as any,
      byCategory: {} as any,
      byClass: {} as any
    };

    payments.forEach(payment => {
      // By payment method
      if (!summary.byMethod[payment.paymentMethod]) {
        summary.byMethod[payment.paymentMethod] = { count: 0, amount: 0 };
      }
      summary.byMethod[payment.paymentMethod].count++;
      summary.byMethod[payment.paymentMethod].amount += payment.amount;

      // By category
      payment.paymentDetails.forEach(detail => {
        const category = detail.feeStructure.category.name;
        if (!summary.byCategory[category]) {
          summary.byCategory[category] = { count: 0, amount: 0 };
        }
        summary.byCategory[category].count++;
        summary.byCategory[category].amount += detail.amount;
      });

      // By class
      const className = `${payment.student.class.name}${payment.student.class.section ? ' - ' + payment.student.class.section : ''}`;
      if (!summary.byClass[className]) {
        summary.byClass[className] = { count: 0, amount: 0 };
      }
      summary.byClass[className].count++;
      summary.byClass[className].amount += payment.amount;
    });

    res.json({
      payments,
      summary
    });
  } catch (error) {
    console.error('Error fetching collection report:', error);
    res.status(500).json({ error: 'Failed to fetch collection report' });
  }
});

export default router;