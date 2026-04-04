import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';

const router = Router();

// Get all applications
router.get('/', authMiddleware, requirePermission('application.read'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { status, academicYear, grade, page = 1, limit = 20, search } = req.query;
    
    const where: any = {};
    if (status) where.status = status;
    if (academicYear) where.academicYear = academicYear;
    if (grade) where.applyingForGrade = grade;
    
    if (search) {
      where.OR = [
        { applicationNumber: { contains: search } },
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { fatherName: { contains: search } },
        { motherName: { contains: search } },
        { fatherPhone: { contains: search } },
        { motherPhone: { contains: search } }
      ];
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [applications, total] = await Promise.all([
      prisma.application.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          school: true,
          createdBy: {
            select: { id: true, name: true, email: true }
          },
          enquiry: true,
          documents: true,
          applicationNotes: {
            include: {
              createdBy: {
                select: { id: true, name: true, email: true }
              }
            },
            orderBy: { createdAt: 'desc' }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.application.count({ where })
    ]);
    
    res.json({
      success: true,
      data: applications,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching applications:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get single application
router.get('/:id', authMiddleware, requirePermission('application.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const application = await prisma.application.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        school: true,
        createdBy: {
          select: { id: true, name: true, email: true }
        },
        enquiry: true,
        documents: true,
        applicationNotes: {
          include: {
            createdBy: {
              select: { id: true, name: true, email: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });
    
    if (!application) {
      return res.status(404).json({ error: 'Application not found', success: false });
    }
    
    res.json({ success: true, data: application });
  } catch (error) {
    console.error('Error fetching application:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create application
router.post('/', authMiddleware, requirePermission('application.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    // Generate application number
    const count = await prisma.application.count();
    const applicationNumber = `APP${new Date().getFullYear()}${String(count + 1).padStart(3, '0')}`;
    
    const application = await prisma.application.create({
      data: {
        ...req.body,
        applicationNumber,
        createdById: req.user.sub
      },
      include: {
        school: true,
        createdBy: {
          select: { id: true, name: true, email: true }
        },
        enquiry: true
      }
    });
    
    res.status(201).json({ success: true, data: application });
  } catch (error) {
    console.error('Error creating application:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Update application
router.put('/:id', authMiddleware, requirePermission('application.update'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const existingApp = await prisma.application.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!existingApp) {
      return res.status(404).json({ error: 'Application not found', success: false });
    }
    
    const application = await prisma.application.update({
      where: { id: Number(req.params.id) },
      data: req.body,
      include: {
        school: true,
        createdBy: {
          select: { id: true, name: true, email: true }
        }
      }
    });
    
    res.json({ success: true, data: application });
  } catch (error) {
    console.error('Error updating application:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Delete application
router.delete('/:id', authMiddleware, requirePermission('application.delete'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const application = await prisma.application.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!application) {
      return res.status(404).json({ error: 'Application not found', success: false });
    }
    
    if (application.status === 'enrolled') {
      return res.status(400).json({ 
        error: 'Cannot delete enrolled application', 
        success: false 
      });
    }
    
    // Delete related data
    await prisma.applicationDocument.deleteMany({
      where: { applicationId: Number(req.params.id) }
    });
    
    await prisma.applicationNote.deleteMany({
      where: { applicationId: Number(req.params.id) }
    });
    
    await prisma.application.delete({
      where: { id: Number(req.params.id) }
    });
    
    res.json({ success: true, message: 'Application deleted successfully' });
  } catch (error) {
    console.error('Error deleting application:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Add application note
router.post('/:id/notes', authMiddleware, requirePermission('application.update'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const application = await prisma.application.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!application) {
      return res.status(404).json({ error: 'Application not found', success: false });
    }
    
    const note = await prisma.applicationNote.create({
      data: {
        ...req.body,
        applicationId: Number(req.params.id),
        createdById: req.user.sub
      },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true }
        }
      }
    });
    
    res.status(201).json({ success: true, data: note });
  } catch (error) {
    console.error('Error creating note:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Upload document
router.post('/:id/documents', authMiddleware, requirePermission('application.update'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const application = await prisma.application.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!application) {
      return res.status(404).json({ error: 'Application not found', success: false });
    }
    
    // In a real implementation, you would handle file upload here
    // For now, we'll just create a document record
    const document = await prisma.applicationDocument.create({
      data: {
        ...req.body,
        applicationId: Number(req.params.id)
      }
    });
    
    res.status(201).json({ success: true, data: document });
  } catch (error) {
    console.error('Error uploading document:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Delete document
router.delete('/:id/documents/:docId', authMiddleware, requirePermission('application.update'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const document = await prisma.applicationDocument.findFirst({
      where: {
        id: Number(req.params.docId),
        applicationId: Number(req.params.id)
      }
    });
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found', success: false });
    }
    
    await prisma.applicationDocument.delete({
      where: { id: Number(req.params.docId) }
    });
    
    res.json({ success: true, message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Approve application
router.post('/:id/approve', authMiddleware, requirePermission('application.approve'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const application = await prisma.application.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!application) {
      return res.status(404).json({ error: 'Application not found', success: false });
    }
    
    if (application.status !== 'under-review') {
      return res.status(400).json({ 
        error: 'Application must be under review to approve', 
        success: false 
      });
    }
    
    const updatedApp = await prisma.application.update({
      where: { id: Number(req.params.id) },
      data: {
        status: 'approved',
        approvedById: req.user.sub,
        approvedDate: new Date(),
        reviewNotes: req.body.notes
      }
    });
    
    // Notify applicant (in a real app, send email/SMS)
    await prisma.notification.create({
      data: {
        title: 'Application Approved',
        message: `Application ${application.applicationNumber} has been approved`,
        type: 'success',
        userId: application.createdById
      }
    });
    
    res.json({ success: true, data: updatedApp });
  } catch (error) {
    console.error('Error approving application:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Reject application
router.post('/:id/reject', authMiddleware, requirePermission('application.approve'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const application = await prisma.application.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!application) {
      return res.status(404).json({ error: 'Application not found', success: false });
    }
    
    if (application.status !== 'under-review') {
      return res.status(400).json({ 
        error: 'Application must be under review to reject', 
        success: false 
      });
    }
    
    const updatedApp = await prisma.application.update({
      where: { id: Number(req.params.id) },
      data: {
        status: 'rejected',
        rejectionReason: req.body.reason,
        reviewNotes: req.body.notes
      }
    });
    
    // Notify applicant
    await prisma.notification.create({
      data: {
        title: 'Application Rejected',
        message: `Application ${application.applicationNumber} has been rejected`,
        type: 'error',
        userId: application.createdById
      }
    });
    
    res.json({ success: true, data: updatedApp });
  } catch (error) {
    console.error('Error rejecting application:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

export default router;