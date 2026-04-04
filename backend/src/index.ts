import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import YAML from 'yamljs';
import swaggerUi from 'swagger-ui-express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { tenantRegistry } from './lib/tenant-registry';

// Import multi-tenant routes
import authMultitenantRouter from './routes/auth.multitenant';
import tenantManagementRouter from './routes/tenant.management';
import schoolManagementRouter from './routes/school-management';
import academicManagementRouter from './routes/academic-management';
import studentManagementRouter from './routes/student-management';
import attendanceManagementRouter from './routes/attendance-management';
import homeworkDiaryRouter from './routes/homework-diary';
import communicationRouter from './routes/communication';
import progressReportRouter from './routes/progress-reports';

// Import routes
import enquiriesRouter from './routes/enquiries';
import applicationsRouter from './routes/applications';
import staffRouter from './routes/staff';
import studentsRouter from './routes/students';
import attendanceRouter from './routes/attendance';
import feesRouter from './routes/fees';
import leavesRouter from './routes/leaves';
import parentRouter from './routes/parent';

// Sprint 3 routes
import notificationsRouter from './routes/notifications';
import mediaRouter from './routes/media';
import expensesRouter from './routes/expenses';

// Sprint 4 routes
import eventsRouter from './routes/events';

// Sprint 5 routes
import homeworkRouter from './routes/homework';
import timetableRouter from './routes/timetable';
import examsRouter from './routes/exams';

// Sprint 6-12 routes
import libraryRouter from './routes/library';
import transportRouter from './routes/transport';
import comprehensiveRouter from './routes/comprehensive';

const app = express();

// Legacy helper: get prisma from req or fallback to first tenant's DB
const getPrisma = (req: any) => {
  if (req.prisma) return req.prisma;
  // Fallback for legacy routes — use first available tenant
  try { return tenantRegistry.getClient('SCH001'); } catch { return null; }
};

// CORS configuration for cross-platform access
const corsOptions = {
  origin: function (origin: string | undefined, callback: any) {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    // Allowed origins
    const allowedOrigins = [
      'http://localhost:3000', // Nuxt dev server
      'http://localhost:3001', // Alternative port
      'http://localhost:8080', // Quasar dev server
      'http://localhost:9000', // Quasar alternative
      'capacitor://localhost', // Capacitor iOS
      'http://localhost', // Capacitor Android
      'https://localhost', // Capacitor Android (https)
    ];
    
    // Also allow any origin in development
    if (process.env.NODE_ENV === 'development') {
      return callback(null, true);
    }
    
    // In production, check against allowed origins
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 86400, // 24 hours
};

app.use(cors(corsOptions));
app.use(bodyParser.json({ limit: '10mb' })); // Increase limit for base64 images
app.use(bodyParser.urlencoded({ extended: true }));

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

// Swagger
const swaggerDocument = YAML.load(__dirname + '/../openapi.yaml');
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Health
app.get('/api/health', async (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Multi-tenant authentication routes
app.use('/api/auth', authMultitenantRouter);
app.use('/api/super-admin', tenantManagementRouter);

// Multi-tenant management routes
app.use('/api/schools', schoolManagementRouter);
app.use('/api/academic', academicManagementRouter);
app.use('/api/student-management', studentManagementRouter);
app.use('/api/attendance-management', attendanceManagementRouter);
app.use('/api/homework-diary', homeworkDiaryRouter);
app.use('/api/communication', communicationRouter);
app.use('/api/progress', progressReportRouter);

// Legacy Auth (simple) - kept for backward compatibility
app.post('/api/auth/login-legacy', async (req, res) => {
  try {
    const { username, password } = req.body;
    // Username can be an email in this system
    const user = await getPrisma(req).user.findUnique({ 
      where: { email: username },
      include: {
        role: true,
        studentProfile: true,
        teacherProfile: true
      }
    });
    
    if (!user) return res.status(401).json({ message: 'Invalid credentials', success: false });
    
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials', success: false });
    
    const token = jwt.sign(
      { 
        sub: user.id, 
        role: user.role?.name || 'USER',
        roleId: user.roleId,
        email: user.email
      }, 
      JWT_SECRET, 
      { expiresIn: '8h' }
    );
    
    // Prepare user data based on role
    let profileData = {};
    if (user.roleId && user.studentProfile) {
      profileData = {
        studentId: user.studentProfile.id,
        classId: user.studentProfile.classId,
      };
    } else if (user.roleId && user.teacherProfile) {
      profileData = {
        teacherId: user.teacherProfile.id,
      };
    }
    
    res.json({ 
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          username: user.email,
          email: user.email,
          role: user.role?.name || 'USER',
          roleId: user.roleId,
          firstName: user.name?.split(' ')[0] || '',
          lastName: user.name?.split(' ').slice(1).join(' ') || '',
          ...profileData
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error', success: false });
  }
});

import { authMiddleware as authMiddlewareImport } from './middleware/auth';

// Use imported middleware
const authMiddleware = authMiddlewareImport;

// Users - profile
app.get('/api/users/me', authMiddleware, async (req, res) => {
  const u = await getPrisma(req).user.findUnique({ where: { id: (req as any).user.sub } });
  if (!u) return res.status(404).json({ error: 'Not found' });
  res.json({ id: u.id, username: u.username, name: u.name, phone: u.phone, preferredLanguage: u.preferredLanguage, theme: u.theme });
});

app.put('/api/users/me', authMiddleware, async (req, res) => {
  const data = req.body;
  const u = await getPrisma(req).user.update({ where: { id: (req as any).user.sub }, data });
  res.json(u);
});

// Schools & branding
app.get('/api/schools', authMiddleware, async (req, res) => {
  const schools = await getPrisma(req).school.findMany();
  res.json(schools);
});

app.get('/api/schools/:id/branding', authMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const b = await getPrisma(req).branding.findUnique({ where: { schoolId: id } });
  res.json(b);
});

app.put('/api/schools/:id/branding', authMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;
  // upsert
  const existing = await getPrisma(req).branding.findUnique({ where: { schoolId: id } });
  if (existing) {
    const updated = await getPrisma(req).branding.update({ where: { schoolId: id }, data });
    return res.json(updated);
  } else {
    const created = await getPrisma(req).branding.create({ data: { ...data, schoolId: id } });
    return res.json(created);
  }
});

// Use routers for Sprint 1 features
app.use('/api/enquiries', enquiriesRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/staff', staffRouter);
app.use('/api/students', studentsRouter);

// Use routers for Sprint 2 features
app.use('/api/attendance', attendanceRouter);
app.use('/api/fees', feesRouter);
app.use('/api/leaves', leavesRouter);
app.use('/api/parent', parentRouter);

// Use routers for Sprint 3 features
app.use('/api/notifications', notificationsRouter);
app.use('/api/media', mediaRouter);
app.use('/api/expenses', expensesRouter);

// Use routers for Sprint 4 features
app.use('/api/events', eventsRouter);

// Use routers for Sprint 5 features  
app.use('/api/homework', homeworkRouter);
app.use('/api/timetable', timetableRouter);
app.use('/api/exams', examsRouter);

// Use routers for Sprint 6-12 features
app.use('/api/library', libraryRouter);
app.use('/api/transport', transportRouter);
app.use('/api', comprehensiveRouter);

// Attendance bulk sync endpoint (teacher offline uploads)
app.post('/api/attendance/sync', authMiddleware, async (req, res) => {
  const records = req.body.records || [];
  // naive upsert: create attendance records
  const created = [];
  for (const r of records) {
    const c = await getPrisma(req).attendance.create({ data: r });
    created.push(c);
  }
  res.json({ createdCount: created.length });
});

// Legacy fees endpoints (kept for compatibility)
app.get('/api/fees-legacy', authMiddleware, async (req, res) => {
  const fees = await getPrisma(req).feeStructure.findMany({
    include: {
      class: true
    }
  });
  res.json(fees);
});

app.post('/api/fees-legacy', authMiddleware, async (req, res) => {
  const data = req.body;
  const f = await getPrisma(req).feeStructure.create({ data });
  res.status(201).json(f);
});

// Roles and Permissions
app.get('/api/roles', authMiddleware, async (req, res) => {
  const roles = await getPrisma(req).role.findMany({
    include: {
      _count: {
        select: { users: true }
      }
    }
  });
  res.json(roles);
});

app.get('/api/permissions', authMiddleware, async (req, res) => {
  const permissions = await getPrisma(req).permission.findMany({
    orderBy: [
      { module: 'asc' },
      { resource: 'asc' },
      { action: 'asc' }
    ]
  });
  res.json(permissions);
});

// Notifications endpoints
app.get('/api/notifications', authMiddleware, async (req: any, res) => {
  const notifications = await getPrisma(req).notification.findMany({
    where: { userId: req.user.sub },
    orderBy: { createdAt: 'desc' },
    take: 50
  });
  res.json(notifications);
});

app.put('/api/notifications/:id/read', authMiddleware, async (req: any, res) => {
  const notification = await getPrisma(req).notification.update({
    where: { 
      id: Number(req.params.id),
      userId: req.user.sub 
    },
    data: { isRead: true }
  });
  res.json(notification);
});

// Classes
app.get('/api/classes', authMiddleware, async (req, res) => {
  const classes = await getPrisma(req).class.findMany({
    include: {
      school: true,
      _count: {
        select: { students: true }
      }
    }
  });
  res.json(classes);
});

// Dashboard stats
app.get('/api/dashboard/stats', authMiddleware, async (req: any, res) => {
  try {
    const [enquiries, applications, students, staff] = await Promise.all([
      prisma.enquiry.count({ where: { status: 'new' } }),
      prisma.application.count({ where: { status: 'under-review' } }),
      prisma.studentProfile.count(),
      prisma.staffProfile.count({ where: { isActive: true } })
    ]);
    
    res.json({
      enquiries,
      applications,
      students,
      staff
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Initialize tenant registry and start server
async function start() {
  try {
    await tenantRegistry.loadTenants();
    app.listen(PORT, () => {
      console.log(`\n🚀 Backend running on http://localhost:${PORT}`);
      console.log(`📚 API Docs: http://localhost:${PORT}/docs\n`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

start();
