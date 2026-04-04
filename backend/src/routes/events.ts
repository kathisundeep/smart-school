import { Router } from 'express';
import { authMiddleware, requirePermission } from '../middleware/auth';

const router = Router();

// Get all events
router.get('/', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { 
      page = 1, 
      limit = 20, 
      type, 
      startDate,
      endDate,
      search,
      isHoliday,
      schoolId,
      classId
    } = req.query;
    
    const where: any = {};
    
    if (type) {
      where.type = type;
    }
    
    if (isHoliday !== undefined) {
      where.isHoliday = isHoliday === 'true';
    }
    
    if (startDate && endDate) {
      where.OR = [
        {
          startDate: {
            gte: new Date(startDate as string),
            lte: new Date(endDate as string)
          }
        },
        {
          endDate: {
            gte: new Date(startDate as string),
            lte: new Date(endDate as string)
          }
        },
        {
          AND: [
            { startDate: { lte: new Date(startDate as string) } },
            { endDate: { gte: new Date(endDate as string) } }
          ]
        }
      ];
    }
    
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { location: { contains: search } }
      ];
    }
    
    if (schoolId) {
      where.schoolId = Number(schoolId);
    }
    
    // Filter by class if user is a student or parent
    const userRole = await prisma.user.findUnique({
      where: { id: req.user.sub },
      include: { role: true }
    });
    
    if (userRole?.role.name === 'STUDENT') {
      const student = await prisma.studentProfile.findUnique({
        where: { userId: req.user.sub }
      });
      if (student) {
        where.OR = [
          { isPublic: true },
          { classId: student.classId }
        ];
      }
    } else if (userRole?.role.name === 'PARENT') {
      // Get all children's classes
      const children = await prisma.parentStudentMapping.findMany({
        where: { parentId: req.user.sub },
        include: { student: true }
      });
      const classIds = children.map(c => c.student.classId);
      
      where.OR = [
        { isPublic: true },
        { classId: { in: classIds } }
      ];
    } else if (classId) {
      where.classId = Number(classId);
    }
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        skip,
        take: Number(limit),
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          school: {
            select: {
              id: true,
              name: true
            }
          },
          class: {
            select: {
              id: true,
              name: true,
              section: true
            }
          },
          rsvps: {
            select: {
              id: true,
              status: true,
              userId: true
            }
          }
        },
        orderBy: { startDate: 'asc' }
      }),
      prisma.event.count({ where })
    ]);
    
    res.json({
      success: true,
      data: events,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get single event
router.get('/:id', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const event = await prisma.event.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        school: true,
        class: {
          select: {
            id: true,
            name: true,
            section: true
          }
        },
        rsvps: {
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
          orderBy: { respondedAt: 'desc' }
        }
      }
    });
    
    if (!event) {
      return res.status(404).json({ error: 'Event not found', success: false });
    }
    
    // Check if user has RSVP'd
    const userRSVP = await prisma.eventRSVP.findUnique({
      where: {
        eventId_userId: {
          eventId: Number(req.params.id),
          userId: req.user.sub
        }
      }
    });
    
    res.json({ 
      success: true, 
      data: {
        ...event,
        userRSVP
      }
    });
  } catch (error) {
    console.error('Error fetching event:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Create event
router.post('/', authMiddleware, requirePermission('event.create'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const {
      title,
      description,
      startDate,
      endDate,
      location,
      type = 'general',
      isHoliday = false,
      isRecurring = false,
      recurrenceRule,
      classId,
      schoolId,
      maxAttendees,
      registrationRequired = false,
      registrationDeadline
    } = req.body;
    
    if (!title || !startDate) {
      return res.status(400).json({ 
        error: 'Title and start date are required', 
        success: false 
      });
    }
    
    // Validate dates
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : start;
    
    if (end < start) {
      return res.status(400).json({ 
        error: 'End date cannot be before start date', 
        success: false 
      });
    }
    
    // Create event
    const event = await prisma.event.create({
      data: {
        title,
        description,
        startDate: start,
        endDate: end,
        location,
        type,
        isHoliday,
        isRecurring,
        recurrenceRule: isRecurring ? recurrenceRule : undefined,
        schoolId: schoolId ? Number(schoolId) : undefined,
        maxAttendees: maxAttendees ? Number(maxAttendees) : undefined,
        registrationRequired,
        registrationDeadline: registrationDeadline ? new Date(registrationDeadline) : undefined,
        createdById: req.user.sub,
        // Removed metadata as it's not in our schema
      }
    });
    
    // Class is already linked via classId field
    
    // Create recurring events if needed
    if (isRecurring && recurrenceRule) {
      const recurringEvents = await createRecurringEvents(prisma, event, recurrenceRule);
      console.log(`Created ${recurringEvents.length} recurring events`);
    }
    
    // Send notifications
    await sendEventNotifications(prisma, event, 'created', req.user);
    
    const createdEvent = await prisma.event.findUnique({
      where: { id: event.id },
      include: {
        class: true
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: createdEvent,
      message: 'Event created successfully'
    });
  } catch (error) {
    console.error('Error creating event:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Update event
router.put('/:id', authMiddleware, requirePermission('event.update'), async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const event = await prisma.event.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!event) {
      return res.status(404).json({ error: 'Event not found', success: false });
    }
    
    const {
      title,
      description,
      startDate,
      endDate,
      location,
      type,
      isHoliday,
      targetAudience,
      classIds,
      maxAttendees,
      registrationRequired,
      registrationDeadline
    } = req.body;
    
    // Update event
    const updated = await prisma.event.update({
      where: { id: Number(req.params.id) },
      data: {
        title,
        description,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        location,
        type,
        isHoliday,
        targetAudience,
        maxAttendees: maxAttendees !== undefined ? Number(maxAttendees) : undefined,
        registrationRequired,
        registrationDeadline: registrationDeadline ? new Date(registrationDeadline) : undefined,
        metadata: {
          ...event.metadata as any,
          updatedAt: new Date(),
          updatedBy: req.user.sub
        }
      }
    });
    
    // Update class associations if provided
    if (classIds !== undefined) {
      await prisma.classEvent.deleteMany({
        where: { eventId: Number(req.params.id) }
      });
      
      if (classIds.length > 0) {
        await prisma.classEvent.createMany({
          data: classIds.map((classId: number) => ({
            eventId: Number(req.params.id),
            classId: Number(classId)
          }))
        });
      }
    }
    
    // Send update notifications
    await sendEventNotifications(prisma, updated, 'updated', req.user);
    
    const updatedEvent = await prisma.event.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        classEvents: {
          include: {
            class: true
          }
        }
      }
    });
    
    res.json({ 
      success: true, 
      data: updatedEvent,
      message: 'Event updated successfully'
    });
  } catch (error) {
    console.error('Error updating event:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Delete event
router.delete('/:id', authMiddleware, requirePermission('event.delete'), async (req, res) => {
  const prisma = (req as any).prisma;
  try {
    const event = await prisma.event.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!event) {
      return res.status(404).json({ error: 'Event not found', success: false });
    }
    
    await prisma.event.delete({
      where: { id: Number(req.params.id) }
    });
    
    res.json({ success: true, message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Error deleting event:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// RSVP to event
router.post('/:id/rsvp', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { status = 'attending', note } = req.body;
    
    const event = await prisma.event.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        _count: {
          select: {
            rsvps: {
              where: { status: 'attending' }
            }
          }
        }
      }
    });
    
    if (!event) {
      return res.status(404).json({ error: 'Event not found', success: false });
    }
    
    // Check registration deadline
    if (event.registrationDeadline && new Date() > event.registrationDeadline) {
      return res.status(400).json({ 
        error: 'Registration deadline has passed', 
        success: false 
      });
    }
    
    // Check max attendees
    if (event.maxAttendees && event._count.rsvps >= event.maxAttendees && status === 'attending') {
      return res.status(400).json({ 
        error: 'Event is full', 
        success: false 
      });
    }
    
    // Create or update RSVP
    const rsvp = await prisma.eventRSVP.upsert({
      where: {
        eventId_userId: {
          eventId: Number(req.params.id),
          userId: req.user.sub
        }
      },
      update: {
        status,
        respondedAt: new Date()
      },
      create: {
        eventId: Number(req.params.id),
        userId: req.user.sub,
        status,
        respondedAt: new Date()
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    res.json({ 
      success: true, 
      data: rsvp,
      message: `RSVP ${status} recorded successfully`
    });
  } catch (error) {
    console.error('Error recording RSVP:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Get calendar view
router.get('/calendar/view', authMiddleware, async (req: any, res) => {
  const prisma = (req as any).prisma;
  try {
    const { month, year } = req.query;
    
    if (!month || !year) {
      return res.status(400).json({ 
        error: 'Month and year are required', 
        success: false 
      });
    }
    
    const startDate = new Date(Number(year), Number(month) - 1, 1);
    const endDate = new Date(Number(year), Number(month), 0);
    
    // Get all events in the month
    const events = await prisma.event.findMany({
      where: {
        OR: [
          {
            startDate: {
              gte: startDate,
              lte: endDate
            }
          },
          {
            endDate: {
              gte: startDate,
              lte: endDate
            }
          },
          {
            AND: [
              { startDate: { lte: startDate } },
              { endDate: { gte: endDate } }
            ]
          }
        ]
      },
      include: {
        classEvents: {
          include: {
            class: true
          }
        },
        _count: {
          select: {
            rsvps: {
              where: { status: 'attending' }
            }
          }
        }
      },
      orderBy: { startDate: 'asc' }
    });
    
    // Get holidays
    const holidays = events.filter(e => e.isHoliday);
    
    // Get upcoming events
    const upcomingEvents = await prisma.event.findMany({
      where: {
        startDate: {
          gte: new Date()
        }
      },
      take: 5,
      include: {
        _count: {
          select: {
            rsvps: {
              where: { status: 'attending' }
            }
          }
        }
      },
      orderBy: { startDate: 'asc' }
    });
    
    res.json({
      success: true,
      data: {
        events,
        holidays,
        upcomingEvents,
        month: Number(month),
        year: Number(year)
      }
    });
  } catch (error) {
    console.error('Error fetching calendar view:', error);
    res.status(500).json({ error: 'Internal server error', success: false });
  }
});

// Helper function to create recurring events
async function createRecurringEvents(prisma: any, baseEvent: any, pattern: any) {
  const recurringEvents = [];
  const { frequency, interval = 1, count, until, daysOfWeek } = pattern;
  
  let currentDate = new Date(baseEvent.startDate);
  let eventCount = 0;
  const maxDate = until ? new Date(until) : new Date();
  maxDate.setFullYear(maxDate.getFullYear() + 1); // Max 1 year
  
  while (currentDate <= maxDate && (!count || eventCount < count)) {
    // Skip the first one (already created)
    if (eventCount > 0) {
      const duration = baseEvent.endDate.getTime() - baseEvent.startDate.getTime();
      const newStartDate = new Date(currentDate);
      const newEndDate = new Date(currentDate.getTime() + duration);
      
      const recurringEvent = await prisma.event.create({
        data: {
          ...baseEvent,
          id: undefined,
          startDate: newStartDate,
          endDate: newEndDate,
          parentEventId: baseEvent.id,
          createdAt: undefined,
          updatedAt: undefined
        }
      });
      
      recurringEvents.push(recurringEvent);
    }
    
    // Calculate next date based on frequency
    switch (frequency) {
      case 'daily':
        currentDate.setDate(currentDate.getDate() + interval);
        break;
      case 'weekly':
        currentDate.setDate(currentDate.getDate() + (7 * interval));
        break;
      case 'monthly':
        currentDate.setMonth(currentDate.getMonth() + interval);
        break;
      case 'yearly':
        currentDate.setFullYear(currentDate.getFullYear() + interval);
        break;
    }
    
    eventCount++;
  }
  
  return recurringEvents;
}

// Helper function to send event notifications
async function sendEventNotifications(prisma: any, event: any, action: string, user: any) {
  try {
    let recipients: number[] = [];
    
    // Determine recipients based on target audience
    if (event.targetAudience === 'all') {
      const users = await prisma.user.findMany({
        where: { isActive: true },
        select: { id: true }
      });
      recipients = users.map(u => u.id);
    } else if (event.targetAudience === 'students') {
      const students = await prisma.studentProfile.findMany({
        where: {
          user: { isActive: true }
        },
        select: { userId: true }
      });
      recipients = students.map(s => s.userId);
    } else if (event.targetAudience === 'parents') {
      const parents = await prisma.user.findMany({
        where: {
          isActive: true,
          role: { name: 'PARENT' }
        },
        select: { id: true }
      });
      recipients = parents.map(p => p.id);
    }
    
    if (recipients.length > 0) {
      const message = action === 'created' 
        ? `New event: ${event.title} on ${event.startDate.toLocaleDateString()}`
        : `Event updated: ${event.title}`;
      
      await prisma.notification.createMany({
        data: recipients.map(userId => ({
          userId,
          title: `Event ${action}`,
          message,
          type: 'info',
          channel: 'in-app',
          metadata: {
            eventId: event.id,
            eventTitle: event.title,
            eventDate: event.startDate,
            action
          }
        }))
      });
    }
  } catch (error) {
    console.error('Error sending event notifications:', error);
  }
}

export default router;