import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';

const router = Router();

// Get timetable
router.get('/', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { classId, teacherId, day, week, view = 'week' } = req.query;
    
    const where: any = {};
    
    // Role-based filtering
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      include: { 
        role: true,
        studentProfile: true,
        teacherProfile: true
      }
    });
    
    if (user?.role.name === 'STUDENT') {
      // Students see only their class timetable
      if (user.studentProfile) {
        where.classId = user.studentProfile.classId;
      }
    } else if (user?.role.name === 'TEACHER') {
      // Teachers see their assigned periods
      if (user.teacherProfile && !classId) {
        where.teacherId = user.teacherProfile.id;
      }
    } else if (user?.role.name === 'PARENT') {
      // Parents see their children's timetables
      const children = await prisma.parentStudentMapping.findMany({
        where: { parentId: req.user.sub },
        include: { student: true }
      });
      const classIds = [...new Set(children.map(c => c.student.classId))];
      
      if (!classId && classIds.length > 0) {
        where.classId = { in: classIds };
      }
    }
    
    if (classId) {
      where.classId = Number(classId);
    }
    
    if (teacherId) {
      where.teacherId = Number(teacherId);
    }
    
    if (day) {
      where.dayOfWeek = Number(day);
    }
    
    const timetableSlots = await prisma.timetableSlot.findMany({
      where,
      include: {
        class: {
          select: {
            id: true,
            name: true,
            section: true
          }
        },
        subject: true,
        teacher: {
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
        room: true
      },
      orderBy: [
        { dayOfWeek: 'asc' },
        { startTime: 'asc' }
      ]
    });
    
    // Get period timings
    const periodTimings = await prisma.periodTiming.findMany({
      orderBy: { startTime: 'asc' }
    });
    
    // Format response based on view type
    let formattedData: any;
    
    if (view === 'week') {
      // Group by day
      formattedData = {
        monday: timetableSlots.filter(s => s.dayOfWeek === 1),
        tuesday: timetableSlots.filter(s => s.dayOfWeek === 2),
        wednesday: timetableSlots.filter(s => s.dayOfWeek === 3),
        thursday: timetableSlots.filter(s => s.dayOfWeek === 4),
        friday: timetableSlots.filter(s => s.dayOfWeek === 5),
        saturday: timetableSlots.filter(s => s.dayOfWeek === 6),
        sunday: timetableSlots.filter(s => s.dayOfWeek === 7)
      };
    } else if (view === 'day') {
      formattedData = timetableSlots;
    } else if (view === 'grid') {
      // Create a grid view with periods as rows and days as columns
      formattedData = periodTimings.map(period => {
        const row: any = {
          period: period.name,
          startTime: period.startTime,
          endTime: period.endTime
        };
        
        for (let day = 1; day <= 7; day++) {
          const slot = timetableSlots.find(
            s => s.dayOfWeek === day && 
            s.startTime === period.startTime
          );
          row[`day_${day}`] = slot || null;
        }
        
        return row;
      });
    }
    
    res.json({
      success: true,
      data: {
        timetable: formattedData,
        periodTimings,
        view
      }
    });
  } catch (error) {
    console.error('Error fetching timetable:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get single timetable slot
router.get('/slots/:id', authMiddleware, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const slot = await prisma.timetableSlot.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        class: true,
        subject: true,
        teacher: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true
              }
            }
          }
        },
        room: true
      }
    });
    
    if (!slot) {
      return res.status(404).json({ error: 'Timetable slot not found', success: false });
    }
    
    res.json({ success: true, data: slot });
  } catch (error) {
    console.error('Error fetching timetable slot:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create timetable slot
router.post('/slots', authMiddleware, requirePermission('timetable.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      classId,
      subjectId,
      teacherId,
      roomId,
      dayOfWeek,
      startTime,
      endTime,
      type = 'regular'
    } = req.body;
    
    if (!classId || !dayOfWeek || !startTime || !endTime) {
      return res.status(400).json({ 
        error: 'Class, day, start time, and end time are required', 
        success: false 
      });
    }
    
    // Validate day of week (1-7)
    if (dayOfWeek < 1 || dayOfWeek > 7) {
      return res.status(400).json({ 
        error: 'Day of week must be between 1 (Monday) and 7 (Sunday)', 
        success: false 
      });
    }
    
    // Check for conflicts
    const conflicts = await checkTimetableConflicts({
      classId: Number(classId),
      teacherId: teacherId ? Number(teacherId) : undefined,
      roomId: roomId ? Number(roomId) : undefined,
      dayOfWeek: Number(dayOfWeek),
      startTime,
      endTime
    }, prisma);
    
    if (conflicts.length > 0) {
      return res.status(400).json({ 
        error: 'Schedule conflict detected', 
        conflicts,
        success: false 
      });
    }
    
    // Create slot
    const slot = await prisma.timetableSlot.create({
      data: {
        classId: Number(classId),
        subjectId: subjectId ? Number(subjectId) : undefined,
        teacherId: teacherId ? Number(teacherId) : undefined,
        roomId: roomId ? Number(roomId) : undefined,
        dayOfWeek: Number(dayOfWeek),
        startTime,
        endTime,
        type
      },
      include: {
        class: true,
        subject: true,
        teacher: {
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
        room: true
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: slot,
      message: 'Timetable slot created successfully'
    });
  } catch (error) {
    console.error('Error creating timetable slot:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Update timetable slot
router.put('/slots/:id', authMiddleware, requirePermission('timetable.update'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const slot = await prisma.timetableSlot.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!slot) {
      return res.status(404).json({ error: 'Timetable slot not found', success: false });
    }
    
    const {
      subjectId,
      teacherId,
      roomId,
      dayOfWeek,
      startTime,
      endTime,
      type
    } = req.body;
    
    // Check for conflicts if schedule is changing
    if (dayOfWeek || startTime || endTime || teacherId || roomId) {
      const conflicts = await checkTimetableConflicts({
        classId: slot.classId,
        teacherId: teacherId !== undefined ? Number(teacherId) : slot.teacherId,
        roomId: roomId !== undefined ? Number(roomId) : slot.roomId,
        dayOfWeek: dayOfWeek !== undefined ? Number(dayOfWeek) : slot.dayOfWeek,
        startTime: startTime || slot.startTime,
        endTime: endTime || slot.endTime,
        excludeSlotId: Number(req.params.id)
      }, prisma);
      
      if (conflicts.length > 0) {
        return res.status(400).json({ 
          error: 'Schedule conflict detected', 
          conflicts,
          success: false 
        });
      }
    }
    
    const updated = await prisma.timetableSlot.update({
      where: { id: Number(req.params.id) },
      data: {
        subjectId: subjectId !== undefined ? (subjectId ? Number(subjectId) : null) : undefined,
        teacherId: teacherId !== undefined ? (teacherId ? Number(teacherId) : null) : undefined,
        roomId: roomId !== undefined ? (roomId ? Number(roomId) : null) : undefined,
        dayOfWeek: dayOfWeek ? Number(dayOfWeek) : undefined,
        startTime,
        endTime,
        type
      },
      include: {
        class: true,
        subject: true,
        teacher: {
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
        room: true
      }
    });
    
    res.json({ 
      success: true, 
      data: updated,
      message: 'Timetable slot updated successfully'
    });
  } catch (error) {
    console.error('Error updating timetable slot:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Delete timetable slot
router.delete('/slots/:id', authMiddleware, requirePermission('timetable.delete'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const slot = await prisma.timetableSlot.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!slot) {
      return res.status(404).json({ error: 'Timetable slot not found', success: false });
    }
    
    await prisma.timetableSlot.delete({
      where: { id: Number(req.params.id) }
    });
    
    res.json({ success: true, message: 'Timetable slot deleted successfully' });
  } catch (error) {
    console.error('Error deleting timetable slot:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Bulk create/update timetable
router.post('/bulk', authMiddleware, requirePermission('timetable.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { classId, slots, clearExisting = false } = req.body;
    
    if (!classId || !slots || !Array.isArray(slots)) {
      return res.status(400).json({ 
        error: 'Class ID and slots array are required', 
        success: false 
      });
    }
    
    const result = await prisma.$transaction(async (tx) => {
      // Clear existing slots if requested
      if (clearExisting) {
        await tx.timetableSlot.deleteMany({
          where: { classId: Number(classId) }
        });
      }
      
      // Validate all slots for conflicts
      const conflicts: any[] = [];
      for (const slot of slots) {
        const slotConflicts = await checkTimetableConflicts({
          classId: Number(classId),
          teacherId: slot.teacherId ? Number(slot.teacherId) : undefined,
          roomId: slot.roomId ? Number(slot.roomId) : undefined,
          dayOfWeek: Number(slot.dayOfWeek),
          startTime: slot.startTime,
          endTime: slot.endTime
        }, tx);
        
        if (slotConflicts.length > 0) {
          conflicts.push({
            slot,
            conflicts: slotConflicts
          });
        }
      }
      
      if (conflicts.length > 0 && !clearExisting) {
        throw new Error('Schedule conflicts detected');
      }
      
      // Create all slots
      const createdSlots = await Promise.all(
        slots.map(slot => 
          tx.timetableSlot.create({
            data: {
              classId: Number(classId),
              subjectId: slot.subjectId ? Number(slot.subjectId) : undefined,
              teacherId: slot.teacherId ? Number(slot.teacherId) : undefined,
              roomId: slot.roomId ? Number(slot.roomId) : undefined,
              dayOfWeek: Number(slot.dayOfWeek),
              startTime: slot.startTime,
              endTime: slot.endTime,
              type: slot.type || 'regular'
            }
          })
        )
      );
      
      return createdSlots;
    });
    
    res.status(201).json({ 
      success: true, 
      data: result,
      message: `Created ${result.length} timetable slots`
    });
  } catch (error) {
    console.error('Error bulk creating timetable:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Copy timetable from another class
router.post('/copy', authMiddleware, requirePermission('timetable.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { sourceClassId, targetClassId, adjustTeachers = false } = req.body;
    
    if (!sourceClassId || !targetClassId) {
      return res.status(400).json({ 
        error: 'Source and target class IDs are required', 
        success: false 
      });
    }
    
    // Get source timetable
    const sourceSlots = await prisma.timetableSlot.findMany({
      where: { classId: Number(sourceClassId) }
    });
    
    if (sourceSlots.length === 0) {
      return res.status(400).json({ 
        error: 'Source class has no timetable', 
        success: false 
      });
    }
    
    // Copy slots to target class
    const copiedSlots = await prisma.$transaction(async (tx) => {
      // Clear existing slots in target class
      await tx.timetableSlot.deleteMany({
        where: { classId: Number(targetClassId) }
      });
      
      // Create new slots
      const created = await Promise.all(
        sourceSlots.map(slot => 
          tx.timetableSlot.create({
            data: {
              classId: Number(targetClassId),
              subjectId: slot.subjectId,
              teacherId: adjustTeachers ? undefined : slot.teacherId,
              roomId: slot.roomId,
              dayOfWeek: slot.dayOfWeek,
              startTime: slot.startTime,
              endTime: slot.endTime,
              type: slot.type
            }
          })
        )
      );
      
      return created;
    });
    
    res.status(201).json({ 
      success: true, 
      data: copiedSlots,
      message: `Copied ${copiedSlots.length} timetable slots`
    });
  } catch (error) {
    console.error('Error copying timetable:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get period timings
router.get('/periods', authMiddleware, async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const periods = await prisma.periodTiming.findMany({
      orderBy: { startTime: 'asc' }
    });
    
    res.json({ success: true, data: periods });
  } catch (error) {
    console.error('Error fetching period timings:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create/Update period timings
router.post('/periods', authMiddleware, requirePermission('timetable.admin'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const { periods } = req.body;
    
    if (!periods || !Array.isArray(periods)) {
      return res.status(400).json({ 
        error: 'Periods array is required', 
        success: false 
      });
    }
    
    const result = await prisma.$transaction(async (tx) => {
      // Clear existing periods
      await tx.periodTiming.deleteMany();
      
      // Create new periods
      const created = await tx.periodTiming.createMany({
        data: periods.map((period: any, index: number) => ({
          name: period.name || `Period ${index + 1}`,
          startTime: period.startTime,
          endTime: period.endTime,
          order: index + 1
        }))
      });
      
      return created;
    });
    
    res.status(201).json({ 
      success: true, 
      message: `Created ${result.count} period timings`
    });
  } catch (error) {
    console.error('Error creating period timings:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get teacher workload
router.get('/workload/:teacherId', authMiddleware, requirePermission('timetable.read'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const teacher = await prisma.teacherProfile.findUnique({
      where: { id: Number(req.params.teacherId) },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });
    
    if (!teacher) {
      return res.status(404).json({ error: 'Teacher not found', success: false });
    }
    
    const slots = await prisma.timetableSlot.findMany({
      where: { teacherId: Number(req.params.teacherId) },
      include: {
        class: true,
        subject: true
      },
      orderBy: [
        { dayOfWeek: 'asc' },
        { startTime: 'asc' }
      ]
    });
    
    // Calculate workload statistics
    const workloadByDay = new Map();
    const workloadBySubject = new Map();
    let totalMinutes = 0;
    
    for (const slot of slots) {
      const dayKey = slot.dayOfWeek;
      const subjectKey = slot.subject?.name || 'No Subject';
      
      // Calculate duration in minutes
      const start = new Date(`2000-01-01T${slot.startTime}`);
      const end = new Date(`2000-01-01T${slot.endTime}`);
      const duration = (end.getTime() - start.getTime()) / (1000 * 60);
      
      totalMinutes += duration;
      
      // By day
      if (!workloadByDay.has(dayKey)) {
        workloadByDay.set(dayKey, { periods: 0, minutes: 0 });
      }
      const dayData = workloadByDay.get(dayKey);
      dayData.periods += 1;
      dayData.minutes += duration;
      
      // By subject
      if (!workloadBySubject.has(subjectKey)) {
        workloadBySubject.set(subjectKey, { periods: 0, minutes: 0 });
      }
      const subjectData = workloadBySubject.get(subjectKey);
      subjectData.periods += 1;
      subjectData.minutes += duration;
    }
    
    res.json({
      success: true,
      data: {
        teacher,
        totalPeriods: slots.length,
        totalHours: totalMinutes / 60,
        averagePeriodsPerDay: slots.length / 5, // Assuming 5 working days
        workloadByDay: Object.fromEntries(workloadByDay),
        workloadBySubject: Object.fromEntries(workloadBySubject),
        slots
      }
    });
  } catch (error) {
    console.error('Error fetching teacher workload:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Helper function to check timetable conflicts
async function checkTimetableConflicts(params: {
  classId: number;
  teacherId?: number;
  roomId?: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  excludeSlotId?: number;
}, tx: any) {
  const conflicts = [];
  
  // Check class conflicts
  const classConflicts = await tx.timetableSlot.findMany({
    where: {
      classId: params.classId,
      dayOfWeek: params.dayOfWeek,
      id: params.excludeSlotId ? { not: params.excludeSlotId } : undefined,
      OR: [
        {
          AND: [
            { startTime: { lte: params.startTime } },
            { endTime: { gt: params.startTime } }
          ]
        },
        {
          AND: [
            { startTime: { lt: params.endTime } },
            { endTime: { gte: params.endTime } }
          ]
        },
        {
          AND: [
            { startTime: { gte: params.startTime } },
            { endTime: { lte: params.endTime } }
          ]
        }
      ]
    },
    include: {
      subject: true,
      teacher: {
        include: { user: true }
      }
    }
  });
  
  if (classConflicts.length > 0) {
    conflicts.push({
      type: 'class',
      message: 'Class already has a scheduled period at this time',
      conflictingSlots: classConflicts
    });
  }
  
  // Check teacher conflicts
  if (params.teacherId) {
    const teacherConflicts = await tx.timetableSlot.findMany({
      where: {
        teacherId: params.teacherId,
        dayOfWeek: params.dayOfWeek,
        id: params.excludeSlotId ? { not: params.excludeSlotId } : undefined,
        OR: [
          {
            AND: [
              { startTime: { lte: params.startTime } },
              { endTime: { gt: params.startTime } }
            ]
          },
          {
            AND: [
              { startTime: { lt: params.endTime } },
              { endTime: { gte: params.endTime } }
            ]
          },
          {
            AND: [
              { startTime: { gte: params.startTime } },
              { endTime: { lte: params.endTime } }
            ]
          }
        ]
      },
      include: {
        class: true,
        subject: true
      }
    });
    
    if (teacherConflicts.length > 0) {
      conflicts.push({
        type: 'teacher',
        message: 'Teacher is already assigned to another class at this time',
        conflictingSlots: teacherConflicts
      });
    }
  }
  
  // Check room conflicts
  if (params.roomId) {
    const roomConflicts = await tx.timetableSlot.findMany({
      where: {
        roomId: params.roomId,
        dayOfWeek: params.dayOfWeek,
        id: params.excludeSlotId ? { not: params.excludeSlotId } : undefined,
        OR: [
          {
            AND: [
              { startTime: { lte: params.startTime } },
              { endTime: { gt: params.startTime } }
            ]
          },
          {
            AND: [
              { startTime: { lt: params.endTime } },
              { endTime: { gte: params.endTime } }
            ]
          },
          {
            AND: [
              { startTime: { gte: params.startTime } },
              { endTime: { lte: params.endTime } }
            ]
          }
        ]
      },
      include: {
        class: true,
        subject: true
      }
    });
    
    if (roomConflicts.length > 0) {
      conflicts.push({
        type: 'room',
        message: 'Room is already occupied at this time',
        conflictingSlots: roomConflicts
      });
    }
  }
  
  return conflicts;
}

export default router;