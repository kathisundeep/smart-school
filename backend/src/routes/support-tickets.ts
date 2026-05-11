import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Get all tickets for the current user
router.get('/', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const where: any = { createdById: req.user.sub };

    if (status && status !== 'All') {
      where.status = status;
    }

    const [tickets, total] = await Promise.all([
      prisma.supportTicket.findMany({
        where,
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            include: {
              sender: { select: { id: true, name: true } },
            },
          },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.supportTicket.count({ where }),
    ]);

    res.json({
      success: true,
      data: tickets,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Failed to fetch support tickets:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch tickets' });
  }
});

// Get single ticket with messages
router.get('/:id', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const ticket = await prisma.supportTicket.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            sender: { select: { id: true, name: true } },
          },
        },
        createdBy: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    });

    if (!ticket) {
      return res.status(404).json({ success: false, error: 'Ticket not found' });
    }

    res.json({ success: true, data: ticket });
  } catch (error) {
    console.error('Failed to fetch ticket:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch ticket' });
  }
});

// Create a new ticket
router.post('/', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { subject, description, category, priority } = req.body;

    if (!subject || !description || !category) {
      return res.status(400).json({ success: false, error: 'Subject, description, and category are required' });
    }

    // Generate ticket number
    const count = await prisma.supportTicket.count();
    const ticketNumber = `TKT-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNumber,
        subject,
        description,
        category,
        priority: priority || 'Medium',
        createdById: req.user.sub,
      },
      include: {
        messages: true,
      },
    });

    // Add initial description as first message
    await prisma.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        senderId: req.user.sub,
        message: description,
        isStaff: false,
      },
    });

    res.status(201).json({
      success: true,
      data: ticket,
      ticketNumber,
      message: 'Support ticket created successfully.',
    });
  } catch (error) {
    console.error('Failed to create ticket:', error);
    res.status(500).json({ success: false, error: 'Failed to create ticket' });
  }
});

// Add reply/message to a ticket
router.post('/:id/messages', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { message } = req.body;
    const ticketId = Number(req.params.id);

    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      return res.status(404).json({ success: false, error: 'Ticket not found' });
    }

    const isStaff = ticket.createdById !== req.user.sub;

    const ticketMessage = await prisma.ticketMessage.create({
      data: {
        ticketId,
        senderId: req.user.sub,
        message,
        isStaff,
      },
      include: {
        sender: { select: { id: true, name: true } },
      },
    });

    // Update ticket timestamp
    await prisma.supportTicket.update({
      where: { id: ticketId },
      data: { updatedAt: new Date() },
    });

    res.status(201).json({
      success: true,
      data: ticketMessage,
    });
  } catch (error) {
    console.error('Failed to add reply:', error);
    res.status(500).json({ success: false, error: 'Failed to add reply' });
  }
});

// Update ticket status
router.put('/:id/status', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { status } = req.body;
    const ticketId = Number(req.params.id);

    const ticket = await prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status },
    });

    res.json({ success: true, data: ticket });
  } catch (error) {
    console.error('Failed to update ticket status:', error);
    res.status(500).json({ success: false, error: 'Failed to update status' });
  }
});

export default router;
