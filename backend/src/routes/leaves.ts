import { Router } from 'express';
import { authenticate, requirePermission, AuthRequest } from '../middleware/auth';

const router = Router();

// Get leave requests
router.get('/', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { status, leaveType, staffId, page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    
    const where: any = {};
    
    // If user is staff, only show their own requests unless they have permission
    const userStaffProfile = await prisma.staffProfile.findUnique({
      where: { userId: req.user!.id }
    });
    
    if (userStaffProfile && !req.user!.permissions?.includes('leave.view_all')) {
      where.staffId = userStaffProfile.id;
    } else if (staffId) {
      where.staffId = Number(staffId);
    }
    
    if (status) where.status = status;
    if (leaveType) where.leaveType = leaveType;

    const [leaves, total] = await Promise.all([
      prisma.leaveRequest.findMany({
        where,
        include: {
          staff: {
            include: {
              user: {
                select: {
                  name: true,
                  email: true,
                  profilePicture: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: Number(limit)
      }),
      prisma.leaveRequest.count({ where })
    ]);

    res.json({
      data: leaves,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching leave requests:', error);
    res.status(500).json({ error: 'Failed to fetch leave requests' });
  }
});

// Create leave request
router.post('/', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { leaveType, startDate, endDate, reason, staffId } = req.body;
    
    // If staffId not provided, get it from user profile
    let actualStaffId = staffId;
    if (!actualStaffId) {
      const userStaffProfile = await prisma.staffProfile.findUnique({
        where: { userId: req.user!.id }
      });
      
      if (!userStaffProfile) {
        return res.status(400).json({ error: 'Staff profile not found' });
      }
      actualStaffId = userStaffProfile.id;
    }

    // Check for overlapping leave requests
    const overlapping = await prisma.leaveRequest.findFirst({
      where: {
        staffId: Number(actualStaffId),
        status: { in: ['pending', 'approved'] },
        OR: [
          {
            AND: [
              { startDate: { lte: new Date(startDate) } },
              { endDate: { gte: new Date(startDate) } }
            ]
          },
          {
            AND: [
              { startDate: { lte: new Date(endDate) } },
              { endDate: { gte: new Date(endDate) } }
            ]
          },
          {
            AND: [
              { startDate: { gte: new Date(startDate) } },
              { endDate: { lte: new Date(endDate) } }
            ]
          }
        ]
      }
    });

    if (overlapping) {
      return res.status(400).json({ error: 'Leave request overlaps with existing request' });
    }

    const leaveRequest = await prisma.leaveRequest.create({
      data: {
        staffId: Number(actualStaffId),
        leaveType,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        reason,
        status: 'pending'
      },
      include: {
        staff: {
          include: {
            user: true
          }
        }
      }
    });

    res.status(201).json(leaveRequest);
  } catch (error) {
    console.error('Error creating leave request:', error);
    res.status(500).json({ error: 'Failed to create leave request' });
  }
});

// Get leave request details
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        staff: {
          include: {
            user: true
          }
        }
      }
    });

    if (!leaveRequest) {
      return res.status(404).json({ error: 'Leave request not found' });
    }

    // Check if user has permission to view this request
    const userStaffProfile = await prisma.staffProfile.findUnique({
      where: { userId: req.user!.id }
    });
    
    if (
      userStaffProfile?.id !== leaveRequest.staffId && 
      !req.user!.permissions?.includes('leave.view_all')
    ) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    res.json(leaveRequest);
  } catch (error) {
    console.error('Error fetching leave request:', error);
    res.status(500).json({ error: 'Failed to fetch leave request' });
  }
});

// Approve/Reject leave request
router.put('/:id/status', authenticate, requirePermission('leave.approve'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { status, approverNotes } = req.body;
    const approvedById = req.user!.id;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const leaveRequest = await prisma.leaveRequest.update({
      where: { id: Number(req.params.id) },
      data: {
        status,
        approverNotes,
        approvedById,
        approvedDate: new Date()
      },
      include: {
        staff: {
          include: {
            user: true
          }
        }
      }
    });

    // Update staff attendance records if approved
    if (status === 'approved') {
      const startDate = new Date(leaveRequest.startDate);
      const endDate = new Date(leaveRequest.endDate);
      
      // Create attendance records for each day of leave
      const currentDate = new Date(startDate);
      while (currentDate <= endDate) {
        await prisma.staffAttendance.create({
          data: {
            staffId: leaveRequest.staffId,
            date: new Date(currentDate),
            status: 'leave',
            remarks: `On ${leaveRequest.leaveType} leave`
          }
        });
        currentDate.setDate(currentDate.getDate() + 1);
      }
    }

    // Send notification to staff
    await prisma.notification.create({
      data: {
        title: `Leave Request ${status.charAt(0).toUpperCase() + status.slice(1)}`,
        message: `Your leave request from ${leaveRequest.startDate.toLocaleDateString()} to ${leaveRequest.endDate.toLocaleDateString()} has been ${status}`,
        type: status === 'approved' ? 'success' : 'warning',
        userId: leaveRequest.staff.userId
      }
    });

    res.json(leaveRequest);
  } catch (error) {
    console.error('Error updating leave request:', error);
    res.status(500).json({ error: 'Failed to update leave request' });
  }
});

// Cancel leave request
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        staff: true
      }
    });

    if (!leaveRequest) {
      return res.status(404).json({ error: 'Leave request not found' });
    }

    // Check if user owns this request
    const userStaffProfile = await prisma.staffProfile.findUnique({
      where: { userId: req.user!.id }
    });
    
    if (userStaffProfile?.id !== leaveRequest.staffId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Can only cancel pending requests
    if (leaveRequest.status !== 'pending') {
      return res.status(400).json({ error: 'Can only cancel pending requests' });
    }

    await prisma.leaveRequest.delete({
      where: { id: Number(req.params.id) }
    });

    res.json({ message: 'Leave request cancelled successfully' });
  } catch (error) {
    console.error('Error cancelling leave request:', error);
    res.status(500).json({ error: 'Failed to cancel leave request' });
  }
});

// Get leave balance
router.get('/balance/:staffId', authenticate, async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const staffId = Number(req.params.staffId);
    const year = Number(req.query.year || new Date().getFullYear());

    // Check permission
    const userStaffProfile = await prisma.staffProfile.findUnique({
      where: { userId: req.user!.id }
    });
    
    if (
      userStaffProfile?.id !== staffId && 
      !req.user!.permissions?.includes('leave.view_all')
    ) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Get all leave requests for the year
    const leaves = await prisma.leaveRequest.findMany({
      where: {
        staffId,
        status: 'approved',
        startDate: {
          gte: new Date(year, 0, 1),
          lte: new Date(year, 11, 31)
        }
      }
    });

    // Calculate days taken by type
    const takenByType: any = {
      casual: 0,
      sick: 0,
      earned: 0,
      unpaid: 0
    };

    leaves.forEach(leave => {
      const days = Math.ceil(
        (leave.endDate.getTime() - leave.startDate.getTime()) / (1000 * 60 * 60 * 24)
      ) + 1;
      takenByType[leave.leaveType] = (takenByType[leave.leaveType] || 0) + days;
    });

    // Define leave policy (would come from settings)
    const policy = {
      casual: 12,
      sick: 7,
      earned: 15,
      unpaid: 0 // unlimited
    };

    const balance = Object.keys(policy).map(type => ({
      type,
      entitled: policy[type as keyof typeof policy],
      taken: takenByType[type] || 0,
      balance: type === 'unpaid' ? 'Unlimited' : policy[type as keyof typeof policy] - (takenByType[type] || 0)
    }));

    res.json({
      staffId,
      year,
      balance,
      leaves
    });
  } catch (error) {
    console.error('Error fetching leave balance:', error);
    res.status(500).json({ error: 'Failed to fetch leave balance' });
  }
});

// Get leave calendar
router.get('/calendar', authenticate, requirePermission('leave.view_all'), async (req: AuthRequest, res) => {
  const prisma = (req as any).prisma;
  try {
    const { month, year, department } = req.query;
    
    const startDate = new Date(Number(year || new Date().getFullYear()), Number(month || new Date().getMonth()), 1);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);

    const where: any = {
      status: 'approved',
      startDate: { lte: endDate },
      endDate: { gte: startDate }
    };

    if (department) {
      where.staff = {
        department
      };
    }

    const leaves = await prisma.leaveRequest.findMany({
      where,
      include: {
        staff: {
          include: {
            user: {
              select: {
                name: true,
                profilePicture: true
              }
            }
          }
        }
      },
      orderBy: { startDate: 'asc' }
    });

    // Format for calendar view
    const calendarData = leaves.map(leave => ({
      id: leave.id,
      title: `${leave.staff.user.name} - ${leave.leaveType}`,
      start: leave.startDate,
      end: leave.endDate,
      staffName: leave.staff.user.name,
      staffId: leave.staff.id,
      leaveType: leave.leaveType,
      department: leave.staff.department,
      profilePicture: leave.staff.user.profilePicture
    }));

    res.json(calendarData);
  } catch (error) {
    console.error('Error fetching leave calendar:', error);
    res.status(500).json({ error: 'Failed to fetch leave calendar' });
  }
});

export default router;