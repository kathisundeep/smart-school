# Smart School - Enterprise Multi-Tenant School Management System

A comprehensive, production-ready school management system with multi-tenant architecture, role-based access control, and support for web and mobile platforms.

## 🚀 Key Features

### Multi-Tenant Architecture
- **Super Admin Portal**: Centralized management of multiple schools/tenants
- **Tenant Isolation**: Complete data separation between schools
- **Subscription Management**: Basic, Premium, and Enterprise plans
- **Custom Branding**: Each school can have its own logo and branding

### Role-Based Access Control (RBAC)
- **7 User Roles**: Super Admin, Admin, Management, Teacher, Student, Parent, Vendor
- **Granular Permissions**: Module-based permission system
- **Custom Role Creation**: Tenants can create custom roles
- **Hierarchical Access**: Role-based data access and UI elements

### Comprehensive Modules (12 Sprints, 112+ Features)
1. **Enquiries & Admissions**: Lead management, application processing
2. **Student Management**: Profiles, documents, academic records
3. **Staff Management**: Teachers, non-teaching staff profiles
4. **Fee Management**: Structure, collection, receipts, due tracking
5. **Attendance**: Student/staff attendance with biometric support
6. **Academic**: Timetable, homework, exams, grading
7. **Communication**: Notifications, announcements, messaging
8. **Library**: Book management, issue/return tracking
9. **Transport**: Route management, vehicle tracking
10. **Hostel**: Room allocation, meal planning
11. **Finance**: Expense tracking, payroll, accounts
12. **Reports & Analytics**: Comprehensive reporting dashboard

### Technical Highlights
- **Offline Support**: Mobile apps work offline with data sync
- **Multi-Language**: English, Hindi, Telugu (extensible)
- **Real-Time Updates**: WebSocket-based notifications
- **API Documentation**: Complete Swagger/OpenAPI documentation
- **Security**: JWT authentication, session management, audit logs

## 🏗️ Architecture

```
smart-school/
├── backend/                 # Node.js + Express + TypeScript API
│   ├── src/
│   │   ├── routes/         # API endpoints (organized by module)
│   │   ├── middleware/     # Auth, validation, error handling
│   │   ├── services/       # Business logic
│   │   └── utils/          # Helpers and utilities
│   └── prisma/
│       └── schema.prisma   # Multi-tenant database schema
│
├── frontend-web/           # Nuxt 3 + Vue 3 + TypeScript
│   ├── pages/             # Route-based pages
│   ├── components/        # Reusable UI components
│   ├── layouts/           # App layouts with navigation
│   ├── stores/            # Pinia state management
│   └── composables/       # Vue composables
│
├── frontend-mobile/        # Quasar + Capacitor (iOS/Android)
│   ├── src/
│   │   ├── pages/        # Mobile app pages
│   │   ├── components/   # Mobile UI components
│   │   └── stores/       # Mobile state management
│   └── capacitor/        # Native platform configs
│
└── shared/                # Shared code between projects
    ├── types/            # TypeScript type definitions
    ├── utils/            # Common utilities
    └── api/              # API client
```

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js 18+ with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL (production), SQLite (development)
- **ORM**: Prisma with multi-tenant support
- **Authentication**: JWT with refresh tokens
- **Validation**: Express-validator
- **Documentation**: Swagger/OpenAPI 3.0
- **File Storage**: Local/S3 compatible

### Frontend Web
- **Framework**: Nuxt 3.6+ (Vue 3)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 3.0
- **State Management**: Pinia
- **UI Components**: Custom component library
- **Charts**: Chart.js
- **Icons**: Heroicons, Nuxt Icon
- **Authentication**: JWT with auto-refresh

### Frontend Mobile
- **Framework**: Quasar 2.0 + Vue 3
- **Native**: Capacitor 5
- **Language**: TypeScript
- **Platforms**: iOS 13+, Android 8+
- **Offline**: SQLite + Background sync
- **Push Notifications**: FCM/APNs

### DevOps & Deployment
- **Containerization**: Docker support
- **CI/CD**: GitHub Actions ready
- **Monitoring**: OpenTelemetry integration
- **Logging**: Structured logging with correlation IDs

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm/yarn
- PostgreSQL 14+ (or use SQLite for development)
- Git
- For mobile development:
  - iOS: macOS with Xcode 14+
  - Android: Android Studio with SDK 30+

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd smart-school

# Install dependencies for all projects
npm run setup

# Copy environment files
cp backend/.env.example backend/.env
cp frontend-web/.env.example frontend-web/.env
cp frontend-mobile/.env.example frontend-mobile/.env
```

### Database Setup

```bash
# Navigate to backend
cd backend

# Run database migrations
npx prisma migrate dev

# Seed initial data (includes super admin)
npx prisma db seed
```

### Development

```bash
# Start all services concurrently
npm run dev

# Or run individually:
npm run dev:backend    # Backend API at http://localhost:4000
npm run dev:web       # Web app at http://localhost:3000
npm run dev:mobile    # Mobile at http://localhost:8080
```

### API Documentation
- Swagger UI: `http://localhost:4000/docs`
- OpenAPI JSON: `http://localhost:4000/swagger.json`

## 📱 Login Credentials

### Super Admin
- URL: `http://localhost:3000/super-admin/login`
- Email: `admin@smartschool.com`
- Password: `SuperAdmin@123`

### Tenant Users (Demo School - Code: SCH001)
- **Admin**: `admin@school.edu` / `Admin@123`
- **Teacher**: `teacher@school.edu` / `Teacher@123` (or Employee ID: TCH001)
- **Student**: `student@school.edu` / `Student@123` (or Admission No: STU001)
- **Parent**: `parent@example.com` / `Parent@123`

## 🏗️ Building for Production

### Backend API
```bash
cd backend
npm run build
npm run start:prod
```

### Web Application
```bash
cd frontend-web
npm run build
npm run preview  # Test production build
```

### Mobile Apps

#### Android
```bash
cd frontend-mobile
npm run build:android
# APK in: android/app/build/outputs/apk/release/
```

#### iOS
```bash
cd frontend-mobile
npm run build:ios
# Open in Xcode: ios/App/App.xcworkspace
```

## 🚀 Deployment

### Backend Deployment Options
1. **Docker**: Use included Dockerfile
2. **PaaS**: Heroku, Railway, Render
3. **Cloud**: AWS ECS, Google Cloud Run, Azure Container Instances
4. **VPS**: Ubuntu/Debian with PM2

### Database
- **PostgreSQL**: Supabase, Neon, AWS RDS, DigitalOcean
- **Connection Pooling**: PgBouncer recommended

### Frontend Web
- **SSR**: Vercel, Netlify, AWS Amplify
- **Static**: Any CDN (CloudFlare, S3 + CloudFront)

### Environment Variables

#### Backend (.env)
```env
DATABASE_URL="postgresql://user:password@localhost:5432/smartschool"
JWT_SECRET="your-secret-key"
JWT_REFRESH_SECRET="your-refresh-secret"
PORT=4000
NODE_ENV=production
```

#### Frontend Web (.env)
```env
NUXT_PUBLIC_API_BASE=https://api.yourschool.com/api
```

## 📊 Features by Module

### Sprint 1-2: Core Foundation
- [x] User Authentication (Multi-tenant)
- [x] Enquiry Management
- [x] Admission Process
- [x] Student & Staff Profiles
- [x] Fee Structure
- [x] Basic Attendance

### Sprint 3-4: Communication & Events
- [x] Parent Portal
- [x] Notifications System
- [x] Media Gallery
- [x] Event Management
- [x] Expense Tracking

### Sprint 5-6: Academic Management
- [x] Homework Management
- [x] Timetable
- [x] Exam Management
- [x] Library System
- [x] Transport Management

### Sprint 7-12: Advanced Features
- [x] Inventory Management
- [x] Hostel Management
- [x] Payroll System
- [x] Visitor Management
- [x] HR Management
- [x] Health Records
- [x] Alumni Portal
- [x] Online Classes Integration
- [x] Analytics Dashboard

## 🔒 Security Features

1. **Authentication**
   - JWT with refresh tokens
   - Session timeout (30 min)
   - Multi-factor authentication ready
   - Device tracking

2. **Authorization**
   - Role-based access control
   - Permission-based API access
   - Tenant data isolation
   - Audit logging

3. **Data Protection**
   - Encrypted passwords (bcrypt)
   - HTTPS enforcement
   - SQL injection prevention
   - XSS protection

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test
npm run test:e2e

# Frontend tests
cd frontend-web
npm test
npm run test:e2e
```

## 📈 Performance

- **API Response Time**: < 200ms average
- **Page Load**: < 3s on 3G
- **Database**: Indexed queries, connection pooling
- **Caching**: Redis ready (optional)
- **CDN**: Static asset delivery

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

### Code Style
- **Backend**: ESLint + Prettier
- **Frontend**: ESLint + Prettier + Vue style guide
- **Commits**: Conventional commits

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: [docs/](docs/)
- **Issues**: GitHub Issues
- **Email**: support@smartschool.com
- **Discord**: [Join our community](https://discord.gg/smartschool)

## 🙏 Acknowledgments

- Built with ❤️ using open-source technologies
- Special thanks to all contributors
- Inspired by modern education needs

---

**Smart School** - Empowering Education Through Technology 🎓