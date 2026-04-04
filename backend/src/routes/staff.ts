import { Router } from 'express';
import bcrypt from 'bcrypt';
import { authMiddleware, requirePermission } from '../middleware/auth';

const router = Router();

// Get all staff
router.get('/', authMiddleware, requirePermission('staff.read'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { department, designation, isActive = 'true', page = 1, limit = 20, search } = req.query;
    
    const where: any = {
      isActive: isActive === 'true'
    };
    
    if (department) where.department = department;
    if (designation) where.designation = designation;
    
    if (search) {
      where.OR = [
        { employeeId: { contains: search } },
        { user: {
          OR: [
            { name: { contains: search } },
            { email: { contains: search } },
            { phone: { contains: search } }
          ]
        }}
      ];
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [staff, total] = await Promise.all([
      prisma.staffProfile.findMany({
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
              role: true,
              profilePicture: true,
              isActive: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.staffProfile.count({ where })
    ]);
    
    res.json({
      success: true,
      data: staff,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching staff:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get single staff member
router.get('/:id', authMiddleware, requirePermission('staff.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const staff = await prisma.staffProfile.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            profilePicture: true,
            preferredLanguage: true,
            theme: true,
            isActive: true,
            createdAt: true
          }
        },
        attendances: {
          orderBy: { date: 'desc' },
          take: 10
        },
        leaves: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });
    
    if (!staff) {
      return res.status(404).json({ error: 'Staff member not found', success: false });
    }
    
    res.json({ success: true, data: staff });
  } catch (error) {
    console.error('Error fetching staff member:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create staff member
router.post('/', authMiddleware, requirePermission('staff.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { userData, profileData } = req.body;
    
    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: userData.email }
    });
    
    if (existingUser) {
      return res.status(400).json({ 
        error: 'Email already exists', 
        success: false 
      });
    }
    
    // Check if employee ID already exists
    const existingEmployee = await prisma.staffProfile.findUnique({
      where: { employeeId: profileData.employeeId }
    });
    
    if (existingEmployee) {
      return res.status(400).json({ 
        error: 'Employee ID already exists', 
        success: false 
      });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    
    // Create user and staff profile in transaction
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          ...userData,
          password: hashedPassword
        }
      });
      
      const staffProfile = await tx.staffProfile.create({
        data: {
          ...profileData,
          userId: user.id
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              role: true
            }
          }
        }
      });
      
      return staffProfile;
    });
    
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    console.error('Error creating staff member:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Update staff member
router.put('/:id', authMiddleware, requirePermission('staff.update'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { userData, profileData } = req.body;
    
    const existingStaff = await prisma.staffProfile.findUnique({
      where: { id: Number(req.params.id) },
      include: { user: true }
    });
    
    if (!existingStaff) {
      return res.status(404).json({ error: 'Staff member not found', success: false });
    }
    
    // Check if email is being changed and already exists
    if (userData?.email && userData.email !== existingStaff.user.email) {
      const emailExists = await prisma.user.findUnique({
        where: { email: userData.email }
      });
      
      if (emailExists) {
        return res.status(400).json({ 
          error: 'Email already exists', 
          success: false 
        });
      }
    }
    
    // Check if employee ID is being changed and already exists
    if (profileData?.employeeId && profileData.employeeId !== existingStaff.employeeId) {
      const employeeIdExists = await prisma.staffProfile.findUnique({
        where: { employeeId: profileData.employeeId }
      });
      
      if (employeeIdExists) {
        return res.status(400).json({ 
          error: 'Employee ID already exists', 
          success: false 
        });
      }
    }
    
    // Update in transaction
    const result = await prisma.$transaction(async (tx) => {
      if (userData) {
        // Hash password if provided
        if (userData.password) {
          userData.password = await bcrypt.hash(userData.password, 10);
        }
        
        await tx.user.update({
          where: { id: existingStaff.userId },
          data: userData
        });
      }
      
      const staffProfile = await tx.staffProfile.update({
        where: { id: Number(req.params.id) },
        data: profileData || {},
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              role: true
            }
          }
        }
      });
      
      return staffProfile;
    });
    
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error updating staff member:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Deactivate staff member (soft delete)
router.post('/:id/deactivate', authMiddleware, requirePermission('staff.update'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const staff = await prisma.staffProfile.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!staff) {
      return res.status(404).json({ error: 'Staff member not found', success: false });
    }
    
    await prisma.$transaction(async (tx) => {
      // Deactivate staff profile
      await tx.staffProfile.update({
        where: { id: Number(req.params.id) },
        data: { isActive: false }
      });
      
      // Deactivate user account
      await tx.user.update({
        where: { id: staff.userId },
        data: { isActive: false }
      });
    });
    
    res.json({ success: true, message: 'Staff member deactivated successfully' });
  } catch (error) {
    console.error('Error deactivating staff member:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Reactivate staff member
router.post('/:id/activate', authMiddleware, requirePermission('staff.update'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const staff = await prisma.staffProfile.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!staff) {
      return res.status(404).json({ error: 'Staff member not found', success: false });
    }
    
    await prisma.$transaction(async (tx) => {
      // Activate staff profile
      await tx.staffProfile.update({
        where: { id: Number(req.params.id) },
        data: { isActive: true }
      });
      
      // Activate user account
      await tx.user.update({
        where: { id: staff.userId },
        data: { isActive: true }
      });
    });
    
    res.json({ success: true, message: 'Staff member activated successfully' });
  } catch (error) {
    console.error('Error activating staff member:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Staff attendance
router.get('/:id/attendance', authMiddleware, requirePermission('staff.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const { startDate, endDate } = req.query;
    
    const where: any = {
      staffId: Number(req.params.id)
    };
    
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }
    
    const attendance = await prisma.staffAttendance.findMany({
      where,
      orderBy: { date: 'desc' }
    });
    
    res.json({ success: true, data: attendance });
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Mark attendance
router.post('/:id/attendance', authMiddleware, requirePermission('staff.update'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const staff = await prisma.staffProfile.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!staff) {
      return res.status(404).json({ error: 'Staff member not found', success: false });
    }
    
    const { date, checkIn, checkOut, status, remarks } = req.body;
    
    // Check if attendance already exists for this date
    const existing = await prisma.staffAttendance.findFirst({
      where: {
        staffId: Number(req.params.id),
        date: new Date(date)
      }
    });
    
    let attendance;
    if (existing) {
      attendance = await prisma.staffAttendance.update({
        where: { id: existing.id },
        data: { checkIn, checkOut, status, remarks }
      });
    } else {
      attendance = await prisma.staffAttendance.create({
        data: {
          staffId: Number(req.params.id),
          date: new Date(date),
          checkIn: checkIn ? new Date(checkIn) : null,
          checkOut: checkOut ? new Date(checkOut) : null,
          status,
          remarks
        }
      });
    }
    
    res.json({ success: true, data: attendance });
  } catch (error) {
    console.error('Error marking attendance:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Leave requests
router.get('/:id/leaves', authMiddleware, requirePermission('staff.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const leaves = await prisma.leaveRequest.findMany({
      where: { staffId: Number(req.params.id) },
      orderBy: { createdAt: 'desc' }
    });
    
    res.json({ success: true, data: leaves });
  } catch (error) {
    console.error('Error fetching leaves:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create leave request
router.post('/:id/leaves', authMiddleware, requirePermission('staff.update'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const staff = await prisma.staffProfile.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!staff) {
      return res.status(404).json({ error: 'Staff member not found', success: false });
    }
    
    const leave = await prisma.leaveRequest.create({
      data: {
        ...req.body,
        staffId: Number(req.params.id)
      }
    });
    
    // Get staff with user data
    const staffWithUser = await prisma.staffProfile.findUnique({
      where: { id: Number(req.params.id) },
      include: { user: true }
    });
    
    // Notify approvers
    const adminUsers = await prisma.user.findMany({
      where: {
        role: {
          name: { in: ['SUPER_ADMIN', 'ADMIN', 'PRINCIPAL'] }
        }
      }
    });
    
    for (const admin of adminUsers) {
      await prisma.notification.create({
        data: {
          title: 'New Leave Request',
          message: `${staffWithUser?.user.name} has requested leave from ${req.body.startDate} to ${req.body.endDate}`,
          type: 'info',
          userId: admin.id
        }
      });
    }
    
    res.status(201).json({ success: true, data: leave });
  } catch (error) {
    console.error('Error creating leave request:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

export default router;