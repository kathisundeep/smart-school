# 📱 Smart School Mobile App

A modern, feature-rich mobile application for school management with dynamic multi-school branding and role-based access control.

## 🌟 Key Features

### 🏫 Multi-School Support
- **Dynamic Branding**: Each school can have custom colors, logos, and themes
- **Configurable Labels**: Multi-language support (English, Hindi, Telugu)
- **School-Specific Modules**: Enable/disable features per school
- **Hot Configuration Reload**: Update settings without app restart

### 👥 Role-Based Access Control
- **Student**: Attendance, assignments, homework, timetable, exams, results
- **Parent**: Children overview, attendance, fees, transport, notifications
- **Teacher**: Mark attendance, create assignments, grade homework, manage classes
- **Management/Admin**: Student management, staff oversight, reports, settings
- **Super Admin**: Multi-school management, system configuration

### 🎨 Modern UI/UX
- **Glassmorphism Design**: Beautiful blur effects and transparency
- **Smooth Animations**: 60fps animations with React Native Reanimated
- **Haptic Feedback**: Enhanced user experience with tactile responses
- **Dark/Light Theme**: Automatic theme switching with custom school colors
- **Responsive Design**: Optimized for all screen sizes

### 🔐 Advanced Security
- **Biometric Authentication**: Face ID/Fingerprint login support
- **JWT Tokens**: Secure authentication with refresh token rotation
- **Role-Based Permissions**: Granular access control
- **Secure Storage**: Encrypted local data storage

### 📱 Native Features
- **Offline Support**: Works without internet connection
- **Push Notifications**: Real-time updates and alerts
- **Camera Integration**: Photo uploads for assignments and attendance
- **Background Sync**: Automatic data synchronization

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Expo CLI
- iOS Simulator (for iOS development)
- Android Studio (for Android development)

### Installation

```bash
# Navigate to mobile app directory
cd mobile-app

# Install dependencies
npm install

# Start development server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android
```

### Configuration

#### 1. School Configuration
Create or modify configuration files in `src/config/schools/`:

```json
{
  "branding": {
    "schoolName": "Your School Name",
    "logo": "https://your-domain.com/logo.png",
    "primaryColor": "#2563eb",
    "secondaryColor": "#dc2626",
    "accentColor": "#10b981"
  },
  "labels": {
    "en": {
      "attendance": "Attendance",
      "assignments": "Assignments",
      "homework": "Homework"
    },
    "hi": {
      "attendance": "उपस्थिति",
      "assignments": "असाइनमेंट" 
    }
  },
  "modules": {
    "enabled": ["attendance", "assignments", "fees"],
    "rolePermissions": {
      "student": ["attendance.view", "assignments.view"],
      "teacher": ["attendance.mark", "assignments.create"]
    }
  }
}
```

#### 2. API Configuration
Update the base URL in `src/services/authService.ts`:

```typescript
private baseUrl = 'https://your-api-domain.com/api';
```

## 🏗️ Architecture

### State Management
- **Zustand**: Lightweight state management
- **React Query**: Server state management and caching
- **Persist**: Local storage for user preferences

### Navigation
- **Expo Router**: File-based routing system
- **Tab Navigation**: Role-specific bottom tabs
- **Stack Navigation**: Screen transitions

### Styling
- **React Native Reanimated**: Smooth animations
- **Expo Blur**: Glass effect backgrounds  
- **Custom Theme System**: Dynamic color schemes

### File Structure
```
mobile-app/
├── app/                    # App screens and navigation
│   ├── (auth)/            # Authentication screens
│   ├── (tabs)/            # Main tab navigation
│   └── _layout.tsx        # Root layout
├── src/
│   ├── components/        # Reusable components
│   ├── config/           # School configurations
│   ├── services/         # API services
│   ├── stores/           # State management
│   ├── types/            # TypeScript types
│   └── utils/            # Utility functions
└── assets/               # Images, fonts, etc.
```

## 📱 Screens Overview

### Authentication
- **Login**: Email/password with biometric setup
- **Biometric**: Face ID/Fingerprint authentication
- **Forgot Password**: Password reset flow

### Role-Specific Dashboards

#### Student Dashboard
- Quick attendance overview
- Pending assignments
- Upcoming exams
- Module grid with: Attendance, Homework, Timetable, Exams, Results, Library

#### Parent Dashboard  
- Multiple children management
- Fee payment tracking
- Transport requests
- Module grid with: Attendance, Fees, Homework, Transport, Events, Notifications

#### Teacher Dashboard
- Class management
- Assignment creation
- Leave request submission
- Module grid with: Attendance Marking, Assignments, Classes, Gradebook

#### Management Dashboard
- Student/staff overview
- System analytics
- Report generation
- Module grid with: Students, Staff, Reports, Settings, Events, Circulars

## 🎨 Customization

### Adding a New School
1. Create configuration file: `src/config/schools/your-school.json`
2. Add school logo to assets
3. Update ConfigManager with new school case
4. Test with school code parameter during login

### Adding New Modules
1. Add module to school configuration
2. Create new screen in appropriate tab folder
3. Update navigation in `(tabs)/_layout.tsx`
4. Add permissions to role configuration

### Custom Theme Colors
```typescript
// In school configuration
"branding": {
  "primaryColor": "#your-primary",
  "secondaryColor": "#your-secondary",
  "accentColor": "#your-accent"
}
```

## 🚀 Deployment

### Building for Production

#### Android
```bash
# Build APK
npm run build:android

# Output: android/app/build/outputs/apk/release/
```

#### iOS
```bash
# Build for iOS
npm run build:ios

# Open in Xcode for App Store submission
```

### Deployment Options
1. **Expo Application Services (EAS)**: Managed deployment
2. **Manual Build**: Traditional Android/iOS build process
3. **Over-the-Air Updates**: Instant updates without app store

## 🔧 Development

### Code Style
- ESLint + Prettier configuration
- TypeScript strict mode
- Conventional commit messages

### Testing
```bash
# Run type checking
npm run typecheck

# Run linting
npm run lint
```

### Performance
- **Lazy Loading**: Components loaded on demand
- **Image Optimization**: Automatic image compression
- **Bundle Analysis**: Monitor app size
- **Memory Management**: Efficient component lifecycle

## 📊 Features by Role

### Student Features
- ✅ View attendance records
- ✅ Submit assignments
- ✅ Check exam schedules
- ✅ Access study materials
- ✅ Apply for leave
- ✅ View results and progress

### Parent Features
- ✅ Monitor child attendance
- ✅ Pay fees online
- ✅ Request transport changes
- ✅ Communicate with teachers
- ✅ Apply for child's leave
- ✅ Track academic progress

### Teacher Features
- ✅ Mark student attendance
- ✅ Create and grade assignments
- ✅ Manage class schedules
- ✅ Send notifications to parents
- ✅ Submit leave requests
- ✅ Access gradebook

### Management Features
- ✅ Manage students and staff
- ✅ Create exam timetables
- ✅ Send circulars and announcements
- ✅ Generate reports
- ✅ Configure school settings
- ✅ Approve leave requests

### Super Admin Features
- ✅ Onboard new schools
- ✅ Manage subscriptions
- ✅ System configuration
- ✅ Global user management
- ✅ Monitor system health
- ✅ Manage API keys

## 🛠️ Technical Specifications

### Performance Targets
- **App Launch**: < 3 seconds
- **Screen Transitions**: < 200ms
- **API Responses**: < 500ms
- **Bundle Size**: < 50MB
- **Memory Usage**: < 150MB

### Compatibility
- **iOS**: 13.0+
- **Android**: API 24+ (Android 7.0)
- **React Native**: 0.73+
- **Expo SDK**: 50+

### Dependencies
- **Core**: React Native, Expo, TypeScript
- **Navigation**: Expo Router
- **State**: Zustand, React Query
- **Animation**: React Native Reanimated
- **Storage**: Expo SecureStore
- **Auth**: Expo Local Authentication

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Documentation**: [GitHub Wiki](link-to-wiki)
- **Issues**: [GitHub Issues](link-to-issues)
- **Email**: support@smartschool.com
- **Discord**: [Join Community](link-to-discord)

---

**Smart School Mobile** - Transforming Education Through Technology 🎓📱