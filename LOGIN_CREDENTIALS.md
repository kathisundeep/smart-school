# Smart School Management System - Login Credentials

## 🌐 Access URLs

- **Frontend Web**: `http://localhost:3000/`
- **Backend API**: `http://localhost:4000/api`
- **API Documentation**: `http://localhost:4000/docs`

---

## 🔐 Super Admin Access

### Login URL
```
http://localhost:3000/super-admin/login
```

### Credentials
| Field | Value |
|-------|-------|
| **Email** | `admin@smartschool.com` |
| **Username** | `superadmin` |
| **Password** | `SuperAdmin@123` |

### Capabilities
- Create and manage multiple schools (tenants)
- View system-wide statistics
- Enable/disable schools
- Manage subscription plans
- Access all school data (read-only)

---

## 🏫 School Login (Multi-Tenant)

### Login URL Format
```
http://localhost:3000/login/{SCHOOL_CODE}
```

### Example Schools

#### School 1: Smart International School
- **School Code**: `SCH001`
- **Login URL**: `http://localhost:3000/login/SCH001`

#### School 2: Excellence Academy
- **School Code**: `SCH002`
- **Login URL**: `http://localhost:3000/login/SCH002`

---

## 👥 User Roles & Credentials

### 1. School Administrator

**Role**: Full access to school management

| School | Email | Password | Alternative Login |
|--------|-------|----------|-------------------|
| SCH001 | `admin@sch001.com` | `Admin@123` | Username: `admin` |
| SCH002 | `admin@sch002.com` | `Admin@123` | Username: `admin` |

**Permissions**:
- Manage all school settings
- Create/manage users
- Access all modules
- View all reports
- Manage academic structure

---

### 2. Management Staff

**Role**: Administrative tasks without full admin access

| School | Email | Password | Employee ID |
|--------|-------|----------|-------------|
| SCH001 | `manager@sch001.com` | `Manager@123` | `MGT001` |
| SCH002 | `manager@sch002.com` | `Manager@123` | `MGT001` |

**Permissions**:
- Manage students and staff
- View reports
- Handle admissions
- Manage events
- Limited settings access

---

### 3. Teachers

**Role**: Academic management and student interaction

| School | Name | Email | Password | Employee ID |
|--------|------|-------|----------|-------------|
| SCH001 | John Smith | `john.teacher@sch001.com` | `Teacher@123` | `TCH001` |
| SCH001 | Sarah Johnson | `sarah.teacher@sch001.com` | `Teacher@123` | `TCH002` |
| SCH001 | Mike Wilson | `mike.teacher@sch001.com` | `Teacher@123` | `TCH003` |
| SCH002 | Emma Davis | `emma.teacher@sch002.com` | `Teacher@123` | `TCH001` |

**Permissions**:
- Mark attendance
- Create homework/assignments
- Grade submissions
- Write diary entries
- Communicate with parents
- Create progress reports
- View assigned classes only

---

### 4. Parents

**Role**: View child information and communicate with teachers

| School | Parent Name | Email | Password | Children |
|--------|-------------|-------|----------|----------|
| SCH001 | Robert Johnson | `robert.parent@email.com` | `Robert@123` | Alice Johnson (ADM20240001) |
| SCH001 | Mary Smith | `mary.parent@email.com` | `Mary@123` | Bob Smith (ADM20240002) |
| SCH001 | David Brown | `david.parent@email.com` | `David@123` | Charlie Brown (ADM20240003), Diana Brown (ADM20240004) |
| SCH002 | Lisa White | `lisa.parent@email.com` | `Lisa@123` | Eva White (ADM20240005) |

**Permissions**:
- View children's attendance
- View homework and submissions
- Read diary entries
- View progress reports
- Chat with teachers
- View fee details
- Add additional children using admission number

---

### 5. Students

**Role**: Limited access to view own information

| School | Name | Email | Password | Admission No | Class |
|--------|------|-------|----------|--------------|-------|
| SCH001 | Alice Johnson | `alice.student@sch001.com` | `Student@123` | `ADM20240001` | 10-A |
| SCH001 | Bob Smith | `bob.student@sch001.com` | `Student@123` | `ADM20240002` | 10-A |
| SCH001 | Charlie Brown | `charlie.student@sch001.com` | `Student@123` | `ADM20240003` | 9-B |
| SCH002 | Eva White | `eva.student@sch002.com` | `Student@123` | `ADM20240005` | 10-A |

**Permissions**:
- View own attendance
- View and submit homework
- View timetable
- View exam schedule
- View progress reports
- Access learning resources

---

### 6. Vendors

**Role**: Service providers to the school

| School | Company | Email | Password | Service Type |
|--------|---------|-------|----------|--------------|
| SCH001 | ABC Transport | `transport@vendor.com` | `Vendor@123` | Transport |
| SCH001 | XYZ Canteen | `canteen@vendor.com` | `Vendor@123` | Canteen |
| SCH002 | 123 Supplies | `supplies@vendor.com` | `Vendor@123` | Stationery |

**Permissions**:
- Manage services
- Submit invoices
- View payment status
- Update service details

---

## 🔑 Password Rules

1. **Default Password Format**:
   - Admin: `Admin@123`
   - Teachers: `Teacher@123`
   - Parents: `{FirstName}@123`
   - Students: `Student@123`
   - Vendors: `Vendor@123`

2. **Password Requirements**:
   - Minimum 8 characters
   - At least one uppercase letter
   - At least one lowercase letter
   - At least one number
   - At least one special character

3. **First Login**:
   - Users will be prompted to change password on first login
   - Password expires every 90 days

---

## 📱 Mobile App Access

The same credentials work for mobile apps with the following settings:

1. **API Server**: `http://localhost:4000/api`
2. **School Code**: Enter during app setup (e.g., `SCH001`)
3. **Login**: Use email/username and password

---

## 🆘 Forgot Password

1. Click "Forgot Password" on login page
2. Enter registered email
3. Reset link sent to email
4. Valid for 24 hours

---

## 🛡️ Security Notes

1. **Session Timeout**: 30 minutes of inactivity
2. **Concurrent Sessions**: Maximum 3 devices
3. **IP Restrictions**: Can be configured per school
4. **2FA**: Available for admin accounts (optional)

---

## 🧪 Test Scenarios

### Scenario 1: Parent with Multiple Children
- Login: `david.parent@email.com` / `David@123`
- Can switch between Charlie and Diana's profiles

### Scenario 2: Class Teacher
- Login: `john.teacher@sch001.com` / `Teacher@123`
- Has class teacher privileges for 10-A

### Scenario 3: Subject Teacher
- Login: `sarah.teacher@sch001.com` / `Teacher@123`
- Teaches Mathematics to multiple classes

### Scenario 4: New Parent Adding Child
1. Login as parent
2. Go to Settings > Add Child
3. Enter: Admission Number + Child's DOB
4. Child gets linked to parent account

---

## 📞 Support Access

For demo/support purposes:

| Role | Email | Password | Access Level |
|------|-------|----------|--------------|
| Support Admin | `support@smartschool.com` | `Support@123` | Read-only access to all schools |
| Demo User | `demo@smartschool.com` | `Demo@123` | Limited access for demonstrations |

---

## 🔄 API Access

For direct API testing:

### Authentication Endpoint
```bash
POST http://localhost:4000/api/auth/login/SCH001
Content-Type: application/json

{
  "email": "admin@sch001.com",
  "password": "Admin@123"
}
```

### Response
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "email": "admin@sch001.com",
    "role": "ADMIN",
    "school": {
      "code": "SCH001",
      "name": "Smart International School"
    }
  }
}
```

### Using Token
```bash
GET http://localhost:4000/api/students
Authorization: Bearer {token}
```

---

## 📝 Notes

1. All passwords are case-sensitive
2. Email addresses are not case-sensitive
3. School codes must be entered in UPPERCASE
4. Employee IDs can be used instead of email for staff login
5. Admission numbers can be used instead of email for student login

---

**Last Updated**: September 12, 2025
**Version**: 1.0