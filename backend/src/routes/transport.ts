import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';

const router = Router();

// Get all routes
router.get('/routes', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { page = 1, limit = 20, search } = req.query;
    
    const where: any = { isActive: true };
    
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { startLocation: { contains: search } },
        { endLocation: { contains: search } }
      ];
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [routes, total] = await Promise.all([
      prisma.transportRoute.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          stops: {
            orderBy: { sequence: 'asc' }
          },
          vehicles: {
            include: {
              vehicle: true
            }
          },
          _count: {
            select: {
              assignments: {
                where: { isActive: true }
              }
            }
          }
        },
        orderBy: { name: 'asc' }
      }),
      prisma.transportRoute.count({ where })
    ]);
    
    res.json({
      success: true,
      data: routes,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching routes:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create transport route
router.post('/routes', authMiddleware, requirePermission('transport.create'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      name,
      description,
      startLocation,
      endLocation,
      distance,
      estimatedTime,
      fee,
      stops
    } = req.body;
    
    if (!name || !startLocation || !endLocation) {
      return res.status(400).json({ 
        error: 'Name, start location, and end location are required', 
        success: false 
      });
    }
    
    const route = await prisma.transportRoute.create({
      data: {
        name,
        description,
        startLocation,
        endLocation,
        distance: distance ? Number(distance) : undefined,
        estimatedTime: estimatedTime ? Number(estimatedTime) : undefined,
        fee: fee ? Number(fee) : 0
      }
    });
    
    // Add stops if provided
    if (stops && Array.isArray(stops)) {
      await prisma.routeStop.createMany({
        data: stops.map((stop: any, index: number) => ({
          routeId: route.id,
          stopName: stop.stopName,
          landmark: stop.landmark,
          estimatedTime: stop.estimatedTime,
          sequence: index + 1
        }))
      });
    }
    
    const createdRoute = await prisma.transportRoute.findUnique({
      where: { id: route.id },
      include: {
        stops: {
          orderBy: { sequence: 'asc' }
        }
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: createdRoute,
      message: 'Route created successfully'
    });
  } catch (error) {
    console.error('Error creating route:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get all vehicles
router.get('/vehicles', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { page = 1, limit = 20, search, type } = req.query;
    
    const where: any = { isActive: true };
    
    if (search) {
      where.OR = [
        { vehicleNumber: { contains: search } },
        { driverName: { contains: search } },
        { driverPhone: { contains: search } }
      ];
    }
    
    if (type) {
      where.type = type;
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [vehicles, total] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          routes: {
            include: {
              route: true
            }
          },
          _count: {
            select: {
              assignments: {
                where: { isActive: true }
              }
            }
          }
        },
        orderBy: { vehicleNumber: 'asc' }
      }),
      prisma.vehicle.count({ where })
    ]);
    
    res.json({
      success: true,
      data: vehicles,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching vehicles:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create vehicle
router.post('/vehicles', authMiddleware, requirePermission('transport.create'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      vehicleNumber,
      type,
      capacity,
      driverName,
      driverPhone,
      driverLicense
    } = req.body;
    
    if (!vehicleNumber || !type || !capacity || !driverName || !driverPhone) {
      return res.status(400).json({ 
        error: 'Vehicle number, type, capacity, driver name, and phone are required', 
        success: false 
      });
    }
    
    const vehicle = await prisma.vehicle.create({
      data: {
        vehicleNumber,
        type,
        capacity: Number(capacity),
        driverName,
        driverPhone,
        driverLicense
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: vehicle,
      message: 'Vehicle added successfully'
    });
  } catch (error) {
    console.error('Error creating vehicle:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Assign student to transport
router.post('/assignments', authMiddleware, requirePermission('transport.assign'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      studentId,
      routeId,
      vehicleId,
      stopId,
      pickupTime,
      academicYear
    } = req.body;
    
    if (!studentId || !routeId || !academicYear) {
      return res.status(400).json({ 
        error: 'Student, route, and academic year are required', 
        success: false 
      });
    }
    
    // Check if student already has assignment for this academic year
    const existingAssignment = await prisma.transportAssignment.findUnique({
      where: {
        studentId_academicYear: {
          studentId: Number(studentId),
          academicYear
        }
      }
    });
    
    if (existingAssignment) {
      return res.status(400).json({ 
        error: 'Student already has transport assignment for this academic year', 
        success: false 
      });
    }
    
    const assignment = await prisma.transportAssignment.create({
      data: {
        studentId: Number(studentId),
        routeId: Number(routeId),
        vehicleId: vehicleId ? Number(vehicleId) : undefined,
        stopId: stopId ? Number(stopId) : undefined,
        pickupTime,
        academicYear
      },
      include: {
        student: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        },
        route: true,
        vehicle: true
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: assignment,
      message: 'Transport assignment created successfully'
    });
  } catch (error) {
    console.error('Error creating transport assignment:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get student transport assignments
router.get('/my-transport', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    let studentId;
    
    // If user is a student, get their own assignment
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      include: { 
        role: true,
        studentProfile: true
      }
    });
    
    if (user?.role.name === 'STUDENT' && user.studentProfile) {
      studentId = user.studentProfile.id;
    } else if (user?.role.name === 'PARENT') {
      // Get all children's assignments
      const children = await prisma.parentStudentMapping.findMany({
        where: { parentId: req.user.sub },
        include: {
          student: {
            include: {
              transportAssignments: {
                where: { isActive: true },
                include: {
                  route: {
                    include: {
                      stops: true
                    }
                  },
                  vehicle: true
                }
              }
            }
          }
        }
      });
      
      const assignments = children.flatMap(c => 
        c.student.transportAssignments.map(assignment => ({
          ...assignment,
          studentName: c.student.user?.name
        }))
      );
      
      return res.json({ success: true, data: assignments });
    } else {
      return res.status(403).json({ 
        error: 'Access denied', 
        success: false 
      });
    }
    
    const assignments = await prisma.transportAssignment.findMany({
      where: {
        studentId,
        isActive: true
      },
      include: {
        route: {
          include: {
            stops: {
              orderBy: { sequence: 'asc' }
            }
          }
        },
        vehicle: true
      }
    });
    
    res.json({ success: true, data: assignments });
  } catch (error) {
    console.error('Error fetching transport assignments:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get route assignments (for drivers/admin)
router.get('/routes/:id/assignments', authMiddleware, requirePermission('transport.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const { academicYear } = req.query;
    
    const assignments = await prisma.transportAssignment.findMany({
      where: {
        routeId: Number(req.params.id),
        isActive: true,
        academicYear: academicYear as string || undefined
      },
      include: {
        student: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true
              }
            },
            class: {
              select: {
                id: true,
                name: true,
                section: true
              }
            }
          }
        },
        vehicle: true
      },
      orderBy: [
        { pickupTime: 'asc' },
        { student: { user: { name: 'asc' } } }
      ]
    });
    
    res.json({ success: true, data: assignments });
  } catch (error) {
    console.error('Error fetching route assignments:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Transport statistics
router.get('/stats', authMiddleware, requirePermission('transport.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const [
      totalRoutes,
      totalVehicles,
      totalStudents,
      activeAssignments
    ] = await Promise.all([
      prisma.transportRoute.count({
        where: { isActive: true }
      }),
      prisma.vehicle.count({
        where: { isActive: true }
      }),
      prisma.transportAssignment.count({
        where: { isActive: true }
      }),
      prisma.transportAssignment.count({
        where: { 
          isActive: true,
          academicYear: new Date().getFullYear().toString()
        }
      })
    ]);
    
    res.json({
      success: true,
      data: {
        totalRoutes,
        totalVehicles,
        totalStudents,
        activeAssignments
      }
    });
  } catch (error) {
    console.error('Error fetching transport stats:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

export default router;