# Smart School - Authentication & Access Guide

## 📋 Demo User Accounts

### 🏫 Velocity High School (Sample School)

#### 👨‍🎓 Student Accounts
```
Username: john.doe@velocityhigh.edu
Password: student123
Role: Student
Features: Attendance, Assignments, Grades, Timetable, Library
```

```
Username: sarah.smith@velocityhigh.edu  
Password: student123
Role: Student
Features: Attendance, Assignments, Grades, Timetable, Library
```

#### 👨‍👩‍👧‍👦 Parent Accounts
```
Username: parent.doe@gmail.com
Password: parent123
Role: Parent
Child: John Doe (Grade 10)
Features: Child Progress, Attendance, Fee Status, Parent-Teacher Communication
```

```
Username: parent.smith@gmail.com
Password: parent123
Role: Parent
Child: Sarah Smith (Grade 12)
Features: Child Progress, Attendance, Fee Status, Parent-Teacher Communication
```

#### 👨‍🏫 Teacher Accounts
```
Username: math.teacher@velocityhigh.edu
Password: teacher123
Role: Teacher
Subject: Mathematics
Features: Class Management, Student Tracking, Assignments, Gradebook
```

```
Username: english.teacher@velocityhigh.edu
Password: teacher123
Role: Teacher
Subject: English Literature
Features: Class Management, Student Tracking, Assignments, Gradebook
```

#### 🏛️ Management Accounts
```
Username: principal@velocityhigh.edu
Password: management123
Role: Principal
Features: School Analytics, Staff Management, Student Records, Reports
```

```
Username: admin@velocityhigh.edu
Password: management123
Role: School Administrator
Features: User Management, System Configuration, Academic Calendar
```

#### 🔧 Super Admin Account
```
Username: superadmin@smartschool.com
Password: superadmin123
Role: Super Administrator
Features: Multi-School Management, System Configuration, API Keys, Global Settings
```

---

## 🏫 Default School (Demo School)

#### 👨‍🎓 Student Accounts
```
Username: demo.student@defaultschool.edu
Password: demo123
Role: Student
```

#### 👨‍👩‍👧‍👦 Parent Account
```
Username: demo.parent@gmail.com
Password: demo123
Role: Parent
```

#### 👨‍🏫 Teacher Account
```
Username: demo.teacher@defaultschool.edu
Password: demo123
Role: Teacher
```

#### 🏛️ Management Account
```
Username: demo.admin@defaultschool.edu
Password: demo123
Role: Management
```

---

## 🔐 Authentication Features

### 📱 Mobile App Authentication
- **Biometric Login**: Face ID / Fingerprint (after initial setup)
- **PIN Code**: 4-6 digit PIN option
- **Password**: Traditional username/password
- **Remember Device**: Auto-login on trusted devices

### 🌐 Web Authentication
- **Username/Email**: Standard login
- **Two-Factor Authentication**: SMS/Email verification
- **Session Management**: Auto-logout after inactivity
- **Password Reset**: Email-based recovery

### 🔑 API Authentication
- **JWT Tokens**: Bearer token authentication
- **API Keys**: For third-party integrations
- **OAuth 2.0**: Social login support (planned)
- **Rate Limiting**: Request throttling per user/IP

---

## 🛡️ Security Configuration

### Password Requirements
- **Minimum Length**: 8 characters
- **Complexity**: At least one uppercase, lowercase, number
- **Special Characters**: Recommended but not required
- **Expiration**: 90 days for admin accounts, 180 days for users
- **History**: Cannot reuse last 5 passwords

### Session Security
- **Session Timeout**: 30 minutes web, 24 hours mobile
- **Concurrent Sessions**: Max 3 active sessions per user
- **IP Tracking**: Login location monitoring
- **Device Registration**: New device email notifications

### Biometric Settings
```javascript
// Mobile App Biometric Configuration
{
  "biometricEnabled": true,
  "fallbackToPin": true,
  "maxFailedAttempts": 3,
  "lockoutDuration": 300 // 5 minutes
}
```

---

## 🔧 Configuration Files

### Authentication Config
**Location**: `/mobile-app/src/config/auth.ts`
```typescript
export const AUTH_CONFIG = {
  tokenExpiry: 24 * 60 * 60 * 1000, // 24 hours
  biometricTimeout: 30000, // 30 seconds
  maxLoginAttempts: 5,
  lockoutDuration: 900000 // 15 minutes
}
```

### School-Specific Auth
**Location**: `/mobile-app/src/config/schools/[school-name].json`
```json
{
  "authentication": {
    "biometricEnabled": true,
    "ssoEnabled": false,
    "passwordPolicy": {
      "minLength": 8,
      "requireSpecialChar": false
    }
  }
}
```

---

## 🧪 Testing Accounts

### Quick Test Login
For rapid testing, use these simplified credentials:

**All Roles - Quick Access:**
```
Username: test
Password: 123
(Works for any role - system will auto-assign demo permissions)
```

**Biometric Test Account:**
```
Username: biometric.test@demo.com
Password: biometric123
(Pre-configured for biometric testing)
```

---

## 🚀 First-Time Setup

### Mobile App Initial Login
1. **Download Expo Go** from app store
2. **Scan QR Code** from development server
3. **Choose School**: Select from dropdown
4. **Enter Credentials**: Use any account above
5. **Setup Biometrics**: Enable Face ID/Fingerprint
6. **Explore Features**: Navigate role-based dashboard

### Web Dashboard Access
1. **Open Browser**: Navigate to web frontend
2. **Select School**: Choose school configuration
3. **Login**: Use management/admin credentials
4. **Configure Settings**: Set school preferences
5. **Add Users**: Create additional accounts

---

## 🔍 Troubleshooting

### Common Login Issues

**"Invalid Credentials"**
- Verify username/password from list above
- Check if account is for correct school
- Try password reset if available

**"Account Locked"**
- Wait 15 minutes for auto-unlock
- Contact admin to manually unlock
- Check for too many failed attempts

**Biometric Not Working**
- Ensure device supports biometrics
- Check app permissions for biometric access
- Re-register fingerprint/face in device settings
- Try PIN fallback option

### Reset Instructions

**Forgot Password:**
1. Click "Forgot Password" on login screen
2. Enter registered email address
3. Check email for reset link
4. Follow link to create new password

**Reset Biometrics:**
1. Login with password
2. Go to Settings > Security
3. Disable biometric authentication
4. Re-enable and re-register biometrics

---

## 📊 Account Management

### Role Permissions Matrix

| Feature | Student | Parent | Teacher | Management | Super Admin |
|---------|---------|---------|---------|------------|-------------|
| View Attendance | ✅ | ✅ (Child) | ✅ (Class) | ✅ (All) | ✅ (Multi-School) |
| Manage Users | ❌ | ❌ | ❌ | ✅ | ✅ |
| School Config | ❌ | ❌ | ❌ | ✅ | ✅ |
| API Access | ❌ | ❌ | Limited | ✅ | ✅ |
| Financial Data | ❌ | ✅ (Own) | ❌ | ✅ | ✅ |
| Reports | Basic | Child Only | Class Only | Full Access | Global |

### Creating New Accounts

**Through Web Dashboard:**
1. Login as Management/Super Admin
2. Navigate to User Management
3. Click "Add New User"
4. Fill required details
5. Assign role and permissions
6. Generate temporary password
7. Send credentials via email

**Through API:**
```bash
curl -X POST /api/users \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "new.user@school.edu",
    "password": "temp123",
    "role": "student",
    "schoolId": "velocity-high-school"
  }'
```

---

## 📞 Support & Security

### Security Contact
- **Email**: security@smartschool.com
- **Phone**: +1 (555) 123-4567
- **Emergency**: Report security issues immediately

### Account Issues
- **Support Email**: support@smartschool.com
- **Help Desk**: Available 9 AM - 5 PM EST
- **Self-Service**: Password reset, account unlock

### Data Privacy
- All passwords encrypted with bcrypt
- Biometric data stored locally on device
- Session tokens expire automatically
- GDPR/CCPA compliant data handling

---

*Last Updated: November 2024*  
*Version: 1.0 - SDK 54 Compatible*

**⚠️ Security Note**: Change all default passwords in production environment. This guide is for development and testing purposes only.