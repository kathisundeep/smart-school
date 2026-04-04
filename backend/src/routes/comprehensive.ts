import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';

const router = Router();

// ===== HOSTEL MANAGEMENT (Sprint 8) =====

// Get hostel blocks
router.get('/hostel/blocks', authMiddleware, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const blocks = await prisma.hostelBlock.findMany({
      where: { isActive: true },
      include: {
        warden: {
          select: { id: true, name: true, email: true, phone: true }
        },
        rooms: {
          include: {
            _count: {
              select: {
                allocations: {
                  where: { status: 'allocated' }
                }
              }
            }
          }
        }
      }
    });
    
    res.json({ success: true, data: blocks });
  } catch (error) {
    console.error('Error fetching hostel blocks:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Allocate hostel room
router.post('/hostel/allocate', authMiddleware, requirePermission('hostel.allocate'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const { roomId, studentId, academicYear } = req.body;
    
    const room = await prisma.hostelRoom.findUnique({
      where: { id: Number(roomId) },
      include: {
        _count: {
          select: {
            allocations: {
              where: { status: 'allocated' }
            }
          }
        }
      }
    });
    
    if (!room) {
      return res.status(404).json({ error: 'Room not found', success: false });
    }
    
    if (room._count.allocations >= room.capacity) {
      return res.status(400).json({ error: 'Room is full', success: false });
    }
    
    const allocation = await prisma.hostelAllocation.create({
      data: {
        roomId: Number(roomId),
        studentId: Number(studentId),
        academicYear
      },
      include: {
        room: {
          include: { block: true }
        },
        student: {
          include: {
            user: {
              select: { id: true, name: true, email: true }
            }
          }
        }
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: allocation,
      message: 'Room allocated successfully'
    });
  } catch (error) {
    console.error('Error allocating room:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// ===== INVENTORY & ASSETS (Sprint 9) =====

// Get assets
router.get('/assets', authMiddleware, requirePermission('asset.read'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { page = 1, limit = 20, search, categoryId, status } = req.query;
    
    const where: any = {};
    
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { assetTag: { contains: search } },
        { serialNumber: { contains: search } }
      ];
    }
    
    if (categoryId) {
      where.categoryId = Number(categoryId);
    }
    
    if (status) {
      where.status = status;
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [assets, total] = await Promise.all([
      prisma.asset.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          category: true,
          assignments: {
            where: { isActive: true },
            include: {
              assignee: {
                select: { id: true, name: true, email: true }
              }
            }
          }
        },
        orderBy: { name: 'asc' }
      }),
      prisma.asset.count({ where })
    ]);
    
    res.json({
      success: true,
      data: assets,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching assets:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create asset
router.post('/assets', authMiddleware, requirePermission('asset.create'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      categoryId,
      name,
      description,
      assetTag,
      serialNumber,
      brand,
      model,
      purchaseDate,
      purchasePrice,
      location,
      condition = 'good'
    } = req.body;
    
    const asset = await prisma.asset.create({
      data: {
        categoryId: Number(categoryId),
        name,
        description,
        assetTag,
        serialNumber,
        brand,
        model,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : undefined,
        purchasePrice: purchasePrice ? Number(purchasePrice) : undefined,
        currentValue: purchasePrice ? Number(purchasePrice) : undefined,
        location,
        condition
      },
      include: {
        category: true
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: asset,
      message: 'Asset created successfully'
    });
  } catch (error) {
    console.error('Error creating asset:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// ===== HEALTH RECORDS (Sprint 10) =====

// Get student health record
router.get('/health/:studentId', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    // Check permissions - student can see own, parents can see children's, staff can see all
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      include: { role: true, studentProfile: true }
    });
    
    const studentId = Number(req.params.studentId);
    
    // Permission check
    if (user?.role.name === 'STUDENT' && user.studentProfile?.id !== studentId) {
      return res.status(403).json({ error: 'Access denied', success: false });
    }
    
    if (user?.role.name === 'PARENT') {
      const parentChild = await prisma.parentStudentMapping.findFirst({
        where: {
          parentId: req.user.sub,
          studentId
        }
      });
      
      if (!parentChild) {
        return res.status(403).json({ error: 'Access denied', success: false });
      }
    }
    
    const healthRecord = await prisma.healthRecord.findFirst({
      where: { studentId },
      include: {
        student: {
          include: {
            user: {
              select: { id: true, name: true, email: true }
            }
          }
        },
        vaccinations: {
          orderBy: { dateGiven: 'desc' }
        }
      }
    });
    
    if (!healthRecord) {
      // Create basic health record if doesn't exist
      const newRecord = await prisma.healthRecord.create({
        data: { studentId },
        include: {
          student: {
            include: {
              user: {
                select: { id: true, name: true, email: true }
              }
            }
          },
          vaccinations: true
        }
      });
      
      return res.json({ success: true, data: newRecord });
    }
    
    res.json({ success: true, data: healthRecord });
  } catch (error) {
    console.error('Error fetching health record:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Update health record
router.put('/health/:studentId', authMiddleware, requirePermission('health.update'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      height,
      weight,
      bloodGroup,
      allergies,
      medications,
      medicalHistory,
      emergencyContact,
      emergencyPhone,
      doctorName,
      doctorPhone
    } = req.body;
    
    const existingRecord = await prisma.healthRecord.findFirst({
      where: { studentId: Number(req.params.studentId) }
    });
    
    const healthRecord = existingRecord 
      ? await prisma.healthRecord.update({
          where: { id: existingRecord.id },
          data: {
            height: height ? Number(height) : undefined,
            weight: weight ? Number(weight) : undefined,
            bloodGroup,
            allergies,
            medications,
            medicalHistory,
            emergencyContact,
            emergencyPhone,
            doctorName,
            doctorPhone,
            lastCheckup: new Date()
          },
          include: {
            student: {
              include: {
                user: {
                  select: { id: true, name: true, email: true }
                }
              }
            }
          }
        })
      : await prisma.healthRecord.create({
          data: {
            studentId: Number(req.params.studentId),
            height: height ? Number(height) : undefined,
            weight: weight ? Number(weight) : undefined,
            bloodGroup,
            allergies,
            medications,
            medicalHistory,
            emergencyContact,
            emergencyPhone,
            doctorName,
            doctorPhone,
            lastCheckup: new Date()
          },
          include: {
            student: {
              include: {
                user: {
                  select: { id: true, name: true, email: true }
                }
              }
            }
          }
        });
    
    res.json({ 
      success: true, 
      data: healthRecord,
      message: 'Health record updated successfully'
    });
  } catch (error) {
    console.error('Error updating health record:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// ===== CERTIFICATES (Sprint 10) =====

// Issue certificate
router.post('/certificates', authMiddleware, requirePermission('certificate.issue'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      studentId,
      type,
      purpose,
      validTill,
      template
    } = req.body;
    
    // Generate certificate number
    const certificateNumber = `CERT-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    
    const certificate = await prisma.certificate.create({
      data: {
        studentId: Number(studentId),
        type,
        purpose,
        validTill: validTill ? new Date(validTill) : undefined,
        issuedById: req.user.sub,
        certificateNumber,
        template
      },
      include: {
        student: {
          include: {
            user: {
              select: { id: true, name: true, email: true }
            },
            class: {
              select: { id: true, name: true, section: true }
            }
          }
        },
        issuedBy: {
          select: { id: true, name: true, email: true }
        }
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: certificate,
      message: 'Certificate issued successfully'
    });
  } catch (error) {
    console.error('Error issuing certificate:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// ===== ALUMNI & CAREER (Sprint 11) =====

// Get alumni directory
router.get('/alumni', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { page = 1, limit = 20, search, graduationYear } = req.query;
    
    const where: any = { isVerified: true };
    
    if (search) {
      where.OR = [
        { user: { name: { contains: search } } },
        { currentCompany: { contains: search } },
        { designation: { contains: search } }
      ];
    }
    
    if (graduationYear) {
      where.graduationYear = Number(graduationYear);
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [alumni, total] = await Promise.all([
      prisma.alumni.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              profilePicture: true
            }
          }
        },
        orderBy: { graduationYear: 'desc' }
      }),
      prisma.alumni.count({ where })
    ]);
    
    res.json({
      success: true,
      data: alumni,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching alumni:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Post job opportunity
router.post('/jobs', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      title,
      company,
      description,
      requirements,
      location,
      salary,
      type = 'full-time',
      expiryDate
    } = req.body;
    
    if (!title || !company || !description || !expiryDate) {
      return res.status(400).json({ 
        error: 'Title, company, description, and expiry date are required', 
        success: false 
      });
    }
    
    const job = await prisma.jobPosting.create({
      data: {
        title,
        company,
        description,
        requirements,
        location,
        salary,
        type,
        expiryDate: new Date(expiryDate),
        postedById: req.user.sub
      },
      include: {
        postedBy: {
          select: { id: true, name: true, email: true }
        }
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: job,
      message: 'Job posted successfully'
    });
  } catch (error) {
    console.error('Error posting job:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// ===== SYSTEM ANALYTICS (Sprint 12) =====

// Get comprehensive dashboard stats
router.get('/analytics/dashboard', authMiddleware, requirePermission('analytics.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const currentYear = new Date().getFullYear().toString();
    
    const [
      totalStudents,
      totalStaff,
      totalClasses,
      totalEvents,
      pendingApplications,
      todayAttendance,
      pendingFees,
      activeTransport,
      libraryStats,
      recentActivities
    ] = await Promise.all([
      prisma.studentProfile.count(),
      prisma.staffProfile.count({ where: { isActive: true } }),
      prisma.class.count(),
      prisma.event.count({
        where: {
          startDate: {
            gte: new Date()
          }
        }
      }),
      prisma.application.count({
        where: { status: 'under-review' }
      }),
      prisma.attendanceSession.count({
        where: {
          date: {
            gte: new Date(new Date().setHours(0, 0, 0, 0))
          }
        }
      }),
      prisma.feeStructure.count({
        where: {
          academicYear: currentYear,
          dueDate: { lt: new Date() }
        }
      }),
      prisma.transportAssignment.count({
        where: { 
          isActive: true,
          academicYear: currentYear
        }
      }),
      prisma.book.aggregate({
        _sum: { totalCopies: true }
      }),
      prisma.systemLog.findMany({
        take: 10,
        include: {
          user: {
            select: { id: true, name: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
    ]);
    
    const stats = {
      overview: {
        totalStudents,
        totalStaff,
        totalClasses,
        upcomingEvents: totalEvents
      },
      pending: {
        applications: pendingApplications,
        fees: pendingFees
      },
      today: {
        attendanceSessions: todayAttendance,
        date: new Date().toISOString().split('T')[0]
      },
      transport: {
        activeAssignments: activeTransport
      },
      library: {
        totalBooks: libraryStats._sum.totalCopies || 0
      },
      recentActivities
    };
    
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching dashboard analytics:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Log system activity
router.post('/system/log', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { action, details, ipAddress, userAgent } = req.body;
    
    await prisma.systemLog.create({
      data: {
        action,
        details,
        userId: req.user.sub,
        ipAddress,
        userAgent
      }
    });
    
    res.json({ success: true, message: 'Activity logged' });
  } catch (error) {
    console.error('Error logging system activity:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

export default router;