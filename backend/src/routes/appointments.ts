import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Get available staff for appointments
router.get('/staff', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const staff = await prisma.user.findMany({
      where: {
        isActive: true,
        role: { name: { in: ['TEACHER', 'ADMIN', 'MANAGEMENT'] } },
      },
      select: {
        id: true,
        name: true,
        profilePicture: true,
        role: { select: { name: true } },
        staffProfile: { select: { designation: true, department: true } },
        teacherProfile: { select: { id: true } },
      },
      orderBy: { name: 'asc' },
    });

    const data = staff.map((s: any) => ({
      id: s.id,
      name: s.name,
      role: s.role.name,
      avatar: s.profilePicture,
      department: s.staffProfile?.department || '',
      designation: s.staffProfile?.designation || s.role.name,
      isClassTeacher: !!s.teacherProfile,
    }));

    res.json({ success: true, data });
  } catch (error) {
    console.error('Failed to fetch staff:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch staff' });
  }
});

// Get available slots for a staff member on a given date
router.get('/slots', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { staffId, date } = req.query;
    if (!staffId || !date) {
      return res.status(400).json({ success: false, error: 'staffId and date are required' });
    }

    const dateObj = new Date(date as string);
    const dayOfWeek = dateObj.getDay();

    // Get configured slots for this staff on this day
    const configuredSlots = await prisma.appointmentSlot.findMany({
      where: { staffId: Number(staffId), dayOfWeek, isActive: true },
      orderBy: { startTime: 'asc' },
    });

    // Get existing booked appointments for this staff on this date
    const startOfDay = new Date(dateObj);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(dateObj);
    endOfDay.setHours(23, 59, 59, 999);

    const bookedAppointments = await prisma.appointment.findMany({
      where: {
        staffId: Number(staffId),
        date: { gte: startOfDay, lte: endOfDay },
        status: { not: 'Cancelled' },
      },
    });

    const bookedTimes = new Set(bookedAppointments.map((a: any) => a.time));

    // If no configured slots, generate default 30-min slots 9am-4pm
    let slots;
    if (configuredSlots.length === 0) {
      slots = [];
      for (let hour = 9; hour < 16; hour++) {
        for (const min of ['00', '30']) {
          const time = `${String(hour).padStart(2, '0')}:${min}`;
          slots.push({ id: slots.length + 1, time, available: !bookedTimes.has(time) });
        }
      }
    } else {
      slots = configuredSlots.map((s: any) => ({
        id: s.id,
        time: s.startTime,
        available: !bookedTimes.has(s.startTime),
      }));
    }

    res.json({ success: true, data: slots });
  } catch (error) {
    console.error('Failed to fetch slots:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch slots' });
  }
});

// Get user's appointments
router.get('/', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { page = 1, limit = 20 } = req.query;

    const where: any = {
      OR: [{ bookedById: req.user.sub }, { staffId: req.user.sub }],
    };

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        include: {
          bookedBy: { select: { id: true, name: true } },
          staff: { select: { id: true, name: true, role: { select: { name: true } } } },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { date: 'desc' },
      }),
      prisma.appointment.count({ where }),
    ]);

    const data = appointments.map((a: any) => ({
      id: a.id,
      staffId: a.staffId,
      staffName: a.staff.name,
      staffRole: a.staff.role.name,
      bookedById: a.bookedById,
      bookedByName: a.bookedBy.name,
      date: a.date.toISOString(),
      time: a.time,
      purpose: a.purpose,
      notes: a.notes,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
    }));

    res.json({
      success: true,
      data,
      pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
    });
  } catch (error) {
    console.error('Failed to fetch appointments:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch appointments' });
  }
});

// Book an appointment
router.post('/', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const { staffId, date, time, purpose, notes } = req.body;

    if (!staffId || !date || !time || !purpose) {
      return res.status(400).json({ success: false, error: 'staffId, date, time, and purpose are required' });
    }

    // Check if slot is still available
    const dateObj = new Date(date);
    const startOfDay = new Date(dateObj);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(dateObj);
    endOfDay.setHours(23, 59, 59, 999);

    const existing = await prisma.appointment.findFirst({
      where: {
        staffId: Number(staffId),
        date: { gte: startOfDay, lte: endOfDay },
        time,
        status: { not: 'Cancelled' },
      },
    });

    if (existing) {
      return res.status(409).json({ success: false, error: 'This time slot is already booked' });
    }

    const appointment = await prisma.appointment.create({
      data: {
        bookedById: req.user.sub,
        staffId: Number(staffId),
        date: dateObj,
        time,
        purpose,
        notes: notes || null,
      },
    });

    res.status(201).json({
      success: true,
      data: appointment,
      appointmentId: appointment.id,
      message: 'Appointment booked successfully.',
    });
  } catch (error) {
    console.error('Failed to book appointment:', error);
    res.status(500).json({ success: false, error: 'Failed to book appointment' });
  }
});

// Cancel an appointment
router.put('/:id/cancel', authMiddleware, async (req: any, res) => {
  const prisma = req.prisma;
  try {
    const appointment = await prisma.appointment.update({
      where: { id: Number(req.params.id) },
      data: { status: 'Cancelled' },
    });

    res.json({ success: true, data: appointment, message: 'Appointment cancelled successfully.' });
  } catch (error) {
    console.error('Failed to cancel appointment:', error);
    res.status(500).json({ success: false, error: 'Failed to cancel appointment' });
  }
});

export default router;
