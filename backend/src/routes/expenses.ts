import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';

const router = Router();

// Configure multer for receipt uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = path.join(process.cwd(), 'uploads', 'expenses');
    await fs.mkdir(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'receipt-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max file size
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG and PDF are allowed'));
    }
  }
});

// Get all expenses
router.get('/', authMiddleware, requirePermission('expense.read'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { 
      page = 1, 
      limit = 20, 
      categoryId, 
      status,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      search,
      sortBy = 'date',
      sortOrder = 'desc'
    } = req.query;
    
    const where: any = {};
    
    if (categoryId) {
      where.categoryId = Number(categoryId);
    }
    
    if (status) {
      where.status = status;
    }
    
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }
    
    if (minAmount || maxAmount) {
      where.amount = {};
      if (minAmount) where.amount.gte = Number(minAmount);
      if (maxAmount) where.amount.lte = Number(maxAmount);
    }
    
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { vendor: { contains: search } },
        { referenceNumber: { contains: search } }
      ];
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          category: true,
          submittedBy: {
            select: {
              id: true,
              name: true,
              email: true,
              profilePicture: true
            }
          },
          approvedBy: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          receipts: true
        },
        orderBy: { [sortBy]: sortOrder }
      }),
      prisma.expense.count({ where })
    ]);
    
    // Calculate totals
    const totals = await prisma.expense.aggregate({
      where,
      _sum: {
        amount: true
      },
      _count: true
    });
    
    res.json({
      success: true,
      data: expenses,
      summary: {
        totalAmount: totals._sum.amount || 0,
        totalCount: totals._count
      },
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get expense by ID
router.get('/:id', authMiddleware, requirePermission('expense.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const expense = await prisma.expense.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        category: true,
        submittedBy: {
          select: {
            id: true,
            name: true,
            email: true,
            profilePicture: true,
            phone: true
          }
        },
        approvedBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        receipts: true,
        approvalHistory: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });
    
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found', success: false });
    }
    
    res.json({ success: true, data: expense });
  } catch (error) {
    console.error('Error fetching expense:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create expense
router.post('/', authMiddleware, requirePermission('expense.create'), upload.array('receipts', 5), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      title,
      description,
      amount,
      date,
      categoryId,
      vendor,
      referenceNumber,
      paymentMethod = 'cash'
    } = req.body;
    
    if (!title || !amount || !date || !categoryId) {
      return res.status(400).json({ 
        error: 'Title, amount, date, and category are required', 
        success: false 
      });
    }
    
    // Create expense
    const expense = await prisma.expense.create({
      data: {
        title,
        description,
        amount: Number(amount),
        date: new Date(date),
        categoryId: Number(categoryId),
        vendor,
        referenceNumber,
        paymentMethod,
        status: 'pending',
        submittedById: req.user.sub
      },
      include: {
        category: true,
        submittedBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    // Handle receipt uploads
    if (req.files && Array.isArray(req.files)) {
      const receipts = await Promise.all(req.files.map(async (file: any) => {
        return prisma.expenseReceipt.create({
          data: {
            expenseId: expense.id,
            fileName: file.filename,
            originalName: file.originalname,
            filePath: `/uploads/expenses/${file.filename}`,
            fileSize: file.size,
            mimeType: file.mimetype
          }
        });
      }));
    }
    
    // Create approval history entry
    await prisma.expenseApprovalHistory.create({
      data: {
        expenseId: expense.id,
        action: 'submitted',
        userId: req.user.sub,
        comment: 'Expense submitted for approval'
      }
    });
    
    // Send notification to approvers
    const approvers = await prisma.user.findMany({
      where: {
        role: {
          permissions: {
            some: {
              permission: {
                name: 'expense.approve'
              }
            }
          }
        },
        isActive: true
      },
      select: { id: true }
    });
    
    if (approvers.length > 0) {
      await prisma.notification.createMany({
        data: approvers.map(approver => ({
          userId: approver.id,
          title: 'New Expense Submission',
          message: `${req.user.name} submitted an expense for ${amount} - ${title}`,
          type: 'info',
          channel: 'in-app',
          metadata: {
            expenseId: expense.id,
            amount,
            submittedBy: req.user.name
          }
        }))
      });
    }
    
    res.status(201).json({ 
      success: true, 
      data: expense,
      message: 'Expense submitted successfully'
    });
  } catch (error) {
    console.error('Error creating expense:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Update expense
router.put('/:id', authMiddleware, requirePermission('expense.update'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const expense = await prisma.expense.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found', success: false });
    }
    
    // Only allow updates if status is pending or rejected
    if (expense.status !== 'pending' && expense.status !== 'rejected') {
      return res.status(400).json({ 
        error: 'Cannot update approved expenses', 
        success: false 
      });
    }
    
    // Only submitter can update their expense
    if (expense.submittedById !== req.user.sub) {
      return res.status(403).json({ error: 'Access denied', success: false });
    }
    
    const {
      title,
      description,
      amount,
      date,
      categoryId,
      vendor,
      referenceNumber,
      paymentMethod
    } = req.body;
    
    const updated = await prisma.expense.update({
      where: { id: Number(req.params.id) },
      data: {
        title,
        description,
        amount: amount ? Number(amount) : undefined,
        date: date ? new Date(date) : undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        vendor,
        referenceNumber,
        paymentMethod,
        status: 'pending' // Reset to pending after edit
      },
      include: {
        category: true,
        submittedBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    // Add to approval history
    await prisma.expenseApprovalHistory.create({
      data: {
        expenseId: expense.id,
        action: 'updated',
        userId: req.user.sub,
        comment: 'Expense updated and resubmitted'
      }
    });
    
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating expense:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Approve/Reject expense
router.put('/:id/status', authMiddleware, requirePermission('expense.approve'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { status, comment } = req.body;
    
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ 
        error: 'Invalid status. Must be approved or rejected', 
        success: false 
      });
    }
    
    const expense = await prisma.expense.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        submittedBy: true
      }
    });
    
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found', success: false });
    }
    
    if (expense.status !== 'pending') {
      return res.status(400).json({ 
        error: 'Expense has already been processed', 
        success: false 
      });
    }
    
    const updated = await prisma.expense.update({
      where: { id: Number(req.params.id) },
      data: {
        status,
        approvedById: status === 'approved' ? req.user.sub : undefined,
        approvedAt: status === 'approved' ? new Date() : undefined,
        rejectedReason: status === 'rejected' ? comment : undefined
      },
      include: {
        category: true,
        submittedBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        approvedBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    // Add to approval history
    await prisma.expenseApprovalHistory.create({
      data: {
        expenseId: expense.id,
        action: status,
        userId: req.user.sub,
        comment: comment || `Expense ${status}`
      }
    });
    
    // Send notification to submitter
    await prisma.notification.create({
      data: {
        userId: expense.submittedById,
        title: `Expense ${status}`,
        message: status === 'approved' 
          ? `Your expense "${expense.title}" has been approved`
          : `Your expense "${expense.title}" has been rejected${comment ? ': ' + comment : ''}`,
        type: status === 'approved' ? 'success' : 'warning',
        channel: 'in-app',
        metadata: {
          expenseId: expense.id,
          status,
          approvedBy: req.user.name
        }
      }
    });
    
    res.json({ 
      success: true, 
      data: updated,
      message: `Expense ${status} successfully`
    });
  } catch (error) {
    console.error('Error updating expense status:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Delete expense
router.delete('/:id', authMiddleware, requirePermission('expense.delete'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const expense = await prisma.expense.findUnique({
      where: { id: Number(req.params.id) },
      include: { receipts: true }
    });
    
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found', success: false });
    }
    
    // Only allow deletion of pending expenses by submitter
    if (expense.status !== 'pending' || expense.submittedById !== req.user.sub) {
      return res.status(403).json({ 
        error: 'Cannot delete this expense', 
        success: false 
      });
    }
    
    // Delete receipt files
    for (const receipt of expense.receipts) {
      const filePath = path.join(process.cwd(), receipt.filePath);
      try {
        await fs.unlink(filePath);
      } catch (err) {
        console.error('Error deleting receipt file:', err);
      }
    }
    
    // Delete expense (cascades to receipts and history)
    await prisma.expense.delete({
      where: { id: Number(req.params.id) }
    });
    
    res.json({ success: true, message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Error deleting expense:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get expense categories
router.get('/categories/list', authMiddleware, requirePermission('expense.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const categories = await prisma.expenseCategory.findMany({
      include: {
        _count: {
          select: { expenses: true }
        }
      },
      orderBy: { name: 'asc' }
    });
    
    res.json({ success: true, data: categories });
  } catch (error) {
    console.error('Error fetching expense categories:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create expense category
router.post('/categories', authMiddleware, requirePermission('expense.admin'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const { name, description, budget } = req.body;
    
    if (!name) {
      return res.status(400).json({ 
        error: 'Category name is required', 
        success: false 
      });
    }
    
    const category = await prisma.expenseCategory.create({
      data: {
        name,
        description,
        budget: budget ? Number(budget) : undefined
      }
    });
    
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    console.error('Error creating expense category:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get expense analytics
router.get('/analytics/summary', authMiddleware, requirePermission('expense.read'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { startDate, endDate, groupBy = 'category' } = req.query;
    
    const where: any = {};
    
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }
    
    // Get total expenses by status
    const statusSummary = await prisma.expense.groupBy({
      by: ['status'],
      where,
      _sum: {
        amount: true
      },
      _count: true
    });
    
    // Get expenses by category
    const categorySummary = await prisma.expense.groupBy({
      by: ['categoryId'],
      where: {
        ...where,
        status: 'approved'
      },
      _sum: {
        amount: true
      },
      _count: true
    });
    
    // Get category details
    const categories = await prisma.expenseCategory.findMany({
      where: {
        id: {
          in: categorySummary.map(c => c.categoryId)
        }
      }
    });
    
    const categoryMap = new Map(categories.map(c => [c.id, c]));
    
    const categoryData = categorySummary.map(cat => ({
      category: categoryMap.get(cat.categoryId),
      totalAmount: cat._sum.amount || 0,
      count: cat._count,
      budget: categoryMap.get(cat.categoryId)?.budget || 0,
      percentageUsed: categoryMap.get(cat.categoryId)?.budget 
        ? ((cat._sum.amount || 0) / categoryMap.get(cat.categoryId)!.budget) * 100
        : 0
    }));
    
    // Get monthly trend
    const monthlyTrend = await prisma.$queryRaw`
      SELECT 
        strftime('%Y-%m', date) as month,
        SUM(amount) as total,
        COUNT(*) as count
      FROM Expense
      WHERE status = 'approved'
        ${startDate ? `AND date >= '${startDate}'` : ''}
        ${endDate ? `AND date <= '${endDate}'` : ''}
      GROUP BY strftime('%Y-%m', date)
      ORDER BY month DESC
      LIMIT 12
    `;
    
    res.json({
      success: true,
      data: {
        statusSummary: statusSummary.map(s => ({
          status: s.status,
          totalAmount: s._sum.amount || 0,
          count: s._count
        })),
        categoryData,
        monthlyTrend,
        totals: {
          approved: statusSummary.find(s => s.status === 'approved')?._sum.amount || 0,
          pending: statusSummary.find(s => s.status === 'pending')?._sum.amount || 0,
          rejected: statusSummary.find(s => s.status === 'rejected')?._sum.amount || 0
        }
      }
    });
  } catch (error) {
    console.error('Error fetching expense analytics:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

export default router;