import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';

const router = Router();

// Get all enquiries
router.get('/', authMiddleware, requirePermission('enquiry.read'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { status, priority, assignedToId, page = 1, limit = 20, search } = req.query;
    
    const where: any = {};
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assignedToId) where.assignedToId = Number(assignedToId);
    
    if (search) {
      where.OR = [
        { enquiryNumber: { contains: search } },
        { studentName: { contains: search } },
        { parentName: { contains: search } },
        { phone: { contains: search } },
        { email: { contains: search } }
      ];
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [enquiries, total] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          school: true,
          createdBy: {
            select: { id: true, name: true, email: true }
          },
          assignedTo: {
            select: { id: true, name: true, email: true }
          },
          followUps: {
            orderBy: { contactDate: 'desc' },
            take: 1
          },
          application: true
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.enquiry.count({ where })
    ]);
    
    res.json({
      success: true,
      data: enquiries,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching enquiries:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get single enquiry
router.get('/:id', authMiddleware, requirePermission('enquiry.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const enquiry = await prisma.enquiry.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        school: true,
        createdBy: {
          select: { id: true, name: true, email: true }
        },
        assignedTo: {
          select: { id: true, name: true, email: true }
        },
        followUps: {
          orderBy: { contactDate: 'desc' }
        },
        application: true
      }
    });
    
    if (!enquiry) {
      return res.status(404).json({ error: 'Enquiry not found', success: false });
    }
    
    res.json({ success: true, data: enquiry });
  } catch (error) {
    console.error('Error fetching enquiry:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create enquiry
router.post('/', authMiddleware, requirePermission('enquiry.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    // Generate enquiry number
    const count = await prisma.enquiry.count();
    const enquiryNumber = `ENQ${new Date().getFullYear()}${String(count + 1).padStart(3, '0')}`;
    
    const enquiry = await prisma.enquiry.create({
      data: {
        ...req.body,
        enquiryNumber,
        createdById: req.user.sub,
        assignedToId: req.body.assignedToId || req.user.sub
      },
      include: {
        school: true,
        createdBy: {
          select: { id: true, name: true, email: true }
        },
        assignedTo: {
          select: { id: true, name: true, email: true }
        }
      }
    });
    
    // Create notification for assigned user
    if (enquiry.assignedToId && enquiry.assignedToId !== req.user.sub) {
      await prisma.notification.create({
        data: {
          title: 'New Enquiry Assigned',
          message: `You have been assigned a new enquiry ${enquiryNumber}`,
          type: 'info',
          userId: enquiry.assignedToId
        }
      });
    }
    
    res.status(201).json({ success: true, data: enquiry });
  } catch (error) {
    console.error('Error creating enquiry:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Update enquiry
router.put('/:id', authMiddleware, requirePermission('enquiry.update'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const existingEnquiry = await prisma.enquiry.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!existingEnquiry) {
      return res.status(404).json({ error: 'Enquiry not found', success: false });
    }
    
    const enquiry = await prisma.enquiry.update({
      where: { id: Number(req.params.id) },
      data: req.body,
      include: {
        school: true,
        createdBy: {
          select: { id: true, name: true, email: true }
        },
        assignedTo: {
          select: { id: true, name: true, email: true }
        }
      }
    });
    
    // Notify if assignment changed
    if (req.body.assignedToId && req.body.assignedToId !== existingEnquiry.assignedToId) {
      await prisma.notification.create({
        data: {
          title: 'Enquiry Reassigned',
          message: `You have been assigned enquiry ${existingEnquiry.enquiryNumber}`,
          type: 'info',
          userId: req.body.assignedToId
        }
      });
    }
    
    res.json({ success: true, data: enquiry });
  } catch (error) {
    console.error('Error updating enquiry:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Delete enquiry
router.delete('/:id', authMiddleware, requirePermission('enquiry.delete'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const enquiry = await prisma.enquiry.findUnique({
      where: { id: Number(req.params.id) },
      include: { application: true }
    });
    
    if (!enquiry) {
      return res.status(404).json({ error: 'Enquiry not found', success: false });
    }
    
    if (enquiry.application) {
      return res.status(400).json({ 
        error: 'Cannot delete enquiry with associated application', 
        success: false 
      });
    }
    
    // Delete follow-ups first
    await prisma.enquiryFollowUp.deleteMany({
      where: { enquiryId: Number(req.params.id) }
    });
    
    await prisma.enquiry.delete({
      where: { id: Number(req.params.id) }
    });
    
    res.json({ success: true, message: 'Enquiry deleted successfully' });
  } catch (error) {
    console.error('Error deleting enquiry:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Add follow-up
router.post('/:id/followups', authMiddleware, requirePermission('enquiry.update'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const enquiry = await prisma.enquiry.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!enquiry) {
      return res.status(404).json({ error: 'Enquiry not found', success: false });
    }
    
    const followUp = await prisma.enquiryFollowUp.create({
      data: {
        ...req.body,
        enquiryId: Number(req.params.id)
      }
    });
    
    // Update enquiry follow-up date if provided
    if (req.body.nextFollowUpDate) {
      await prisma.enquiry.update({
        where: { id: Number(req.params.id) },
        data: { followUpDate: new Date(req.body.nextFollowUpDate) }
      });
    }
    
    res.status(201).json({ success: true, data: followUp });
  } catch (error) {
    console.error('Error creating follow-up:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Convert to application
router.post('/:id/convert', authMiddleware, requirePermission('application.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const enquiry = await prisma.enquiry.findUnique({
      where: { id: Number(req.params.id) },
      include: { application: true }
    });
    
    if (!enquiry) {
      return res.status(404).json({ error: 'Enquiry not found', success: false });
    }
    
    if (enquiry.application) {
      return res.status(400).json({ 
        error: 'Enquiry already converted to application', 
        success: false 
      });
    }
    
    // Generate application number
    const count = await prisma.application.count();
    const applicationNumber = `APP${new Date().getFullYear()}${String(count + 1).padStart(3, '0')}`;
    
    // Create application from enquiry data
    const application = await prisma.application.create({
      data: {
        applicationNumber,
        enquiryId: enquiry.id,
        firstName: req.body.firstName || enquiry.studentName.split(' ')[0],
        lastName: req.body.lastName || enquiry.studentName.split(' ').slice(1).join(' '),
        ...req.body,
        schoolId: enquiry.schoolId,
        createdById: req.user.sub
      }
    });
    
    // Update enquiry status
    await prisma.enquiry.update({
      where: { id: Number(req.params.id) },
      data: { status: 'converted' }
    });
    
    res.status(201).json({ success: true, data: application });
  } catch (error) {
    console.error('Error converting enquiry:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

export default router;