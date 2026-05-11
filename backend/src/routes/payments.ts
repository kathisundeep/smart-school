import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Initiate a payment
router.post('/initiate', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { feeStructureIds, paymentMethod, amount, studentId } = req.body;

    if (!amount || !paymentMethod) {
      return res.status(400).json({ success: false, error: 'amount and paymentMethod are required' });
    }

    // Determine student profile
    let studentProfileId = studentId;
    if (!studentProfileId) {
      const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.sub } });
      studentProfileId = profile?.id;
    }

    if (!studentProfileId) {
      return res.status(400).json({ success: false, error: 'Student profile not found' });
    }

    // Generate receipt number
    const count = await prisma.feePayment.count();
    const receiptNumber = `RCP-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;
    const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const payment = await prisma.feePayment.create({
      data: {
        studentId: studentProfileId,
        amount: Number(amount),
        paymentMethod,
        transactionId,
        receiptNumber,
        collectedById: req.user.sub,
        status: 'completed',
        remarks: `Payment via ${paymentMethod}`,
        paymentDetails: feeStructureIds ? {
          create: feeStructureIds.map((fsId: number) => ({
            feeStructureId: fsId,
            amount: Number(amount) / feeStructureIds.length,
          })),
        } : undefined,
      },
    });

    res.status(201).json({
      success: true,
      data: {
        transactionId,
        amount: Number(amount),
        paymentMethod,
        timestamp: payment.paymentDate,
        receiptNumber,
      },
    });
  } catch (error) {
    console.error('Failed to initiate payment:', error);
    res.status(500).json({ success: false, error: 'Failed to process payment' });
  }
});

// Get payment history
router.get('/history', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { studentId, page = 1, limit = 20 } = req.query;

    let studentProfileId: number | undefined;

    if (studentId) {
      studentProfileId = Number(studentId);
    } else {
      const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.sub } });
      studentProfileId = profile?.id;
    }

    // For parents, get all children's payments
    const roleName = req.user.role?.name;
    let where: any = {};

    if (roleName === 'PARENT') {
      const mappings = await prisma.parentStudentMapping.findMany({
        where: { parentId: req.user.sub },
        select: { studentId: true },
      });
      where.studentId = { in: mappings.map((m: any) => m.studentId) };
    } else if (studentProfileId) {
      where.studentId = studentProfileId;
    }

    const [payments, total] = await Promise.all([
      prisma.feePayment.findMany({
        where,
        include: {
          student: {
            include: { user: { select: { name: true } } },
          },
          paymentDetails: {
            include: {
              feeStructure: {
                include: { category: { select: { name: true } } },
              },
            },
          },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { paymentDate: 'desc' },
      }),
      prisma.feePayment.count({ where }),
    ]);

    const data = payments.map((p: any) => ({
      id: p.id,
      transactionId: p.transactionId,
      amount: p.amount,
      paymentMethod: p.paymentMethod,
      status: p.status,
      date: p.paymentDate,
      receiptNumber: p.receiptNumber,
      studentName: p.student?.user?.name,
      description: p.paymentDetails?.map((d: any) => d.feeStructure?.category?.name).filter(Boolean).join(', ') || 'Fee Payment',
    }));

    res.json({
      success: true,
      data,
      pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
    });
  } catch (error) {
    console.error('Failed to fetch payment history:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch payment history' });
  }
});

export default router;
