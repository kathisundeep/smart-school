# Smart School Management System - API Documentation

## Overview

This is a comprehensive multi-tenant school management system with role-based access control. The system supports multiple schools (tenants) with isolated data and various user roles including Super Admin, School Admin, Management, Teachers, Parents, and Vendors.

## Base URL

```
http://localhost:4000/api
```

## Authentication

All endpoints (except login) require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <token>
```

## API Endpoints

### 1. Authentication

#### 1.1 Super Admin Login
```
POST /auth/superadmin/login
```

Request:
```json
{
  "email": "admin@superadmin.com",
  "password": "password"
}
```

Response:
```json
{
  "message": "Login successful",
  "token": "jwt-token",
  "refreshToken": "refresh-token",
  "user": {
    "id": 1,
    "email": "admin@superadmin.com",
    "name": "Super Admin"
  }
}
```

#### 1.2 Tenant Login
```
POST /auth/login/:tenantCode
```

Request:
```json
{
  "email": "admin@school.com",
  "password": "password"
}
```

Response:
```json
{
  "message": "Login successful",
  "token": "jwt-token",
  "refreshToken": "refresh-token",
  "user": {
    "id": 1,
    "email": "admin@school.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": {
      "id": 1,
      "name": "ADMIN",
      "displayName": "Administrator"
    },
    "school": {
      "id": 1,
      "code": "SCH001",
      "name": "Smart International School"
    }
  }
}
```

#### 1.3 Refresh Token
```
POST /auth/refresh
```

Request:
```json
{
  "refreshToken": "refresh-token"
}
```

### 2. School Management (Super Admin)

#### 2.1 Get All Schools
```
GET /schools
```

Response:
```json
[
  {
    "id": 1,
    "code": "SCH001",
    "name": "Smart International School",
    "email": "info@school.com",
    "phone": "+1234567890",
    "address": "123 Main St",
    "city": "New York",
    "state": "NY",
    "country": "USA",
    "isActive": true,
    "_count": {
      "users": 150,
      "students": 500,
      "teachers": 30
    }
  }
]
```

#### 2.2 Create School
```
POST /schools
```

Request:
```json
{
  "code": "SCH002",
  "name": "Excellence Academy",
  "email": "info@excellence.edu",
  "phone": "+1234567890",
  "address": "456 Elm St",
  "city": "Boston",
  "state": "MA",
  "country": "USA",
  "zipCode": "02101",
  "subscriptionPlan": "premium",
  "maxStudents": 1000,
  "maxTeachers": 100,
  "adminEmail": "admin@excellence.edu",
  "adminPassword": "securepassword",
  "adminFirstName": "Jane",
  "adminLastName": "Smith",
  "adminPhone": "+1234567891"
}
```

#### 2.3 Toggle School Status
```
POST /schools/:id/toggle-status
```

### 3. User Management (School Admin)

#### 3.1 Get School Users
```
GET /schools/:schoolId/users?role=TEACHER&page=1&limit=20
```

Response:
```json
{
  "users": [
    {
      "id": 1,
      "email": "teacher@school.com",
      "firstName": "John",
      "lastName": "Teacher",
      "role": {
        "id": 2,
        "name": "TEACHER",
        "displayName": "Teacher"
      },
      "teacherProfile": {
        "employeeId": "TCH001",
        "qualification": "M.Ed",
        "specialization": ["Mathematics", "Physics"],
        "experience": 5
      }
    }
  ],
  "pagination": {
    "total": 30,
    "page": 1,
    "limit": 20,
    "pages": 2
  }
}
```

#### 3.2 Create User
```
POST /schools/:schoolId/users
```

Request (Teacher):
```json
{
  "email": "newteacher@school.com",
  "firstName": "Sarah",
  "lastName": "Johnson",
  "phone": "+1234567892",
  "roleId": 3,
  "password": "password123",
  "employeeId": "TCH002",
  "qualification": "B.Ed",
  "specialization": ["English", "History"],
  "experience": 3
}
```

### 4. Academic Management

#### 4.1 Academic Years

##### Get Academic Years
```
GET /academic/academic-years
```

##### Create Academic Year
```
POST /academic/academic-years
```

Request:
```json
{
  "name": "2024-2025",
  "startDate": "2024-04-01",
  "endDate": "2025-03-31"
}
```

##### Set Current Academic Year
```
POST /academic/academic-years/:id/set-current
```

#### 4.2 Classes

##### Get Classes
```
GET /academic/classes?academicYearId=1
```

##### Create Class
```
POST /academic/classes
```

Request:
```json
{
  "name": "Grade 10",
  "code": "10",
  "academicYearId": 1,
  "order": 10
}
```

#### 4.3 Sections

##### Get Sections
```
GET /academic/sections
```

##### Create Section
```
POST /academic/sections
```

Request:
```json
{
  "name": "A"
}
```

#### 4.4 Class-Section Combinations

##### Create Class-Section
```
POST /academic/class-sections
```

Request:
```json
{
  "classId": 1,
  "sectionId": 1,
  "roomNumber": "101",
  "maxStrength": 40
}
```

#### 4.5 Subjects

##### Get Subjects for Class
```
GET /academic/classes/:classId/subjects
```

##### Create Subject
```
POST /academic/subjects
```

Request:
```json
{
  "classId": 1,
  "name": "Mathematics",
  "code": "MATH",
  "type": "mandatory"
}
```

#### 4.6 Teacher Assignments

##### Get Teacher Assignments
```
GET /academic/teacher-assignments?classSectionId=1
```

##### Assign Teacher to Class
```
POST /academic/teacher-assignments
```

Request:
```json
{
  "teacherId": 1,
  "classSectionId": 1,
  "subjectId": 2,
  "isClassTeacher": false
}
```

### 5. Student Management

#### 5.1 Get Students
```
GET /student-management/students?classSectionId=1&page=1&limit=20
```

Response:
```json
{
  "students": [
    {
      "id": 1,
      "admissionNumber": "ADM20240001",
      "rollNumber": "1",
      "firstName": "Alice",
      "lastName": "Johnson",
      "dateOfBirth": "2010-05-15",
      "gender": "Female",
      "classSection": {
        "class": { "name": "Grade 10" },
        "section": { "name": "A" }
      },
      "parents": [
        {
          "parent": {
            "user": {
              "firstName": "Robert",
              "lastName": "Johnson",
              "email": "robert@email.com"
            }
          }
        }
      ]
    }
  ],
  "pagination": {
    "total": 35,
    "page": 1,
    "limit": 20,
    "pages": 2
  }
}
```

#### 5.2 Create Student (Admission)
```
POST /student-management/students
```

Request:
```json
{
  "firstName": "Bob",
  "lastName": "Smith",
  "dateOfBirth": "2010-08-20",
  "gender": "Male",
  "bloodGroup": "O+",
  "classSectionId": 1,
  "academicYearId": 1,
  "rollNumber": "2",
  "email": "bob.smith@student.com",
  "phone": "+1234567893",
  "address": "789 Oak St",
  "city": "Boston",
  "state": "MA",
  "zipCode": "02102",
  "parentEmail": "parent@email.com",
  "parentFirstName": "John",
  "parentLastName": "Smith",
  "parentPhone": "+1234567894",
  "relationship": "Father",
  "occupation": "Engineer"
}
```

Response:
```json
{
  "message": "Student admitted successfully",
  "student": {
    "id": 2,
    "admissionNumber": "ADM20240002"
  },
  "parent": {
    "email": "parent@email.com",
    "temporaryPassword": "John@123"
  }
}
```

#### 5.3 Promote Students
```
POST /student-management/students/promote
```

Request:
```json
{
  "studentIds": [1, 2, 3],
  "toClassSectionId": 5,
  "toAcademicYearId": 2
}
```

#### 5.4 Parent Operations

##### Get Parent's Children
```
GET /student-management/parents/children
```

##### Add Child by Admission Number
```
POST /student-management/parents/add-child
```

Request:
```json
{
  "admissionNumber": "ADM20240003",
  "dateOfBirth": "2010-01-15",
  "relationship": "Mother"
}
```

### 6. Attendance Management

#### 6.1 Get Attendance
```
GET /attendance-management/attendance?classSectionId=1&date=2024-03-15
```

Response:
```json
{
  "exists": true,
  "attendance": {
    "id": 1,
    "date": "2024-03-15",
    "totalPresent": 32,
    "totalAbsent": 3,
    "totalLate": 0,
    "isFinalized": false,
    "records": [
      {
        "student": {
          "id": 1,
          "firstName": "Alice",
          "rollNumber": "1"
        },
        "status": "present"
      }
    ]
  }
}
```

#### 6.2 Mark Attendance
```
POST /attendance-management/attendance
```

Request:
```json
{
  "classSectionId": 1,
  "date": "2024-03-15",
  "records": [
    {
      "studentId": 1,
      "status": "present"
    },
    {
      "studentId": 2,
      "status": "absent",
      "remarks": "Sick leave"
    }
  ]
}
```

#### 6.3 Get Student Attendance Summary
```
GET /attendance-management/students/:studentId/attendance-summary?startDate=2024-03-01&endDate=2024-03-31
```

#### 6.4 Get Monthly Report
```
GET /attendance-management/class-sections/:classSectionId/monthly-report?month=3&year=2024
```

### 7. Homework & Diary

#### 7.1 Homework

##### Get Homework
```
GET /homework-diary/homework?classSectionId=1&page=1
```

##### Create Homework
```
POST /homework-diary/homework
```

Request:
```json
{
  "classSectionId": 1,
  "subjectId": 2,
  "title": "Chapter 5 Exercise",
  "description": "Complete all problems from page 120-125",
  "dueDate": "2024-03-20",
  "attachments": ["url1", "url2"]
}
```

##### Submit Homework
```
POST /homework-diary/homework/:id/submit
```

Request:
```json
{
  "studentId": 1,
  "content": "Completed all exercises",
  "attachments": ["submission-url"]
}
```

##### Grade Homework
```
PUT /homework-diary/homework/:id/submissions/:submissionId/grade
```

Request:
```json
{
  "grade": "A",
  "feedback": "Excellent work!"
}
```

#### 7.2 Diary

##### Get Diary Entries
```
GET /homework-diary/diary?classSectionId=1&date=2024-03-15
```

##### Create Diary Entry
```
POST /homework-diary/diary
```

Request:
```json
{
  "classSectionId": 1,
  "date": "2024-03-15",
  "type": "general",
  "content": "Today we learned about photosynthesis. Please review chapter 6."
}
```

##### Acknowledge Diary Entry (Parent)
```
POST /homework-diary/diary/:id/acknowledge
```

Request:
```json
{
  "remarks": "Thank you for the update"
}
```

### 8. Communication (Parent-Teacher Chat)

#### 8.1 Get Chats
```
GET /communication/chats?status=active&page=1
```

#### 8.2 Get Chat Messages
```
GET /communication/chats/:id?page=1&limit=50
```

#### 8.3 Start New Chat (Parent)
```
POST /communication/chats
```

Request:
```json
{
  "teacherId": 1,
  "subject": "Regarding homework clarification",
  "initialMessage": "Hello, I wanted to ask about yesterday's homework"
}
```

#### 8.4 Send Message
```
POST /communication/chats/:id/messages
```

Request:
```json
{
  "message": "Thank you for your response",
  "attachments": []
}
```

#### 8.5 Get Available Teachers (Parent)
```
GET /communication/available-teachers
```

### 9. Progress Reports

#### 9.1 Get Student Progress
```
GET /progress/students/:studentId/progress?term=term1&academicYear=2024-2025
```

#### 9.2 Create/Update Progress Report
```
POST /progress/progress-reports
```

Request:
```json
{
  "studentId": 1,
  "subjectId": 2,
  "term": "term1",
  "academicYear": "2024-2025",
  "writtenWork": 85,
  "performance": 90,
  "behavior": 95,
  "overallGrade": "A",
  "remarks": "Excellent performance"
}
```

#### 9.3 Bulk Progress Reports
```
POST /progress/progress-reports/bulk
```

Request:
```json
{
  "classSectionId": 1,
  "subjectId": 2,
  "term": "term1",
  "academicYear": "2024-2025",
  "reports": [
    {
      "studentId": 1,
      "writtenWork": 85,
      "performance": 90,
      "behavior": 95,
      "overallGrade": "A"
    },
    {
      "studentId": 2,
      "writtenWork": 75,
      "performance": 80,
      "behavior": 85,
      "overallGrade": "B"
    }
  ]
}
```

#### 9.4 Get Report Card
```
GET /progress/students/:studentId/report-card?term=term1&academicYear=2024-2025
```

Response:
```json
{
  "student": {
    "id": 1,
    "firstName": "Alice",
    "lastName": "Johnson",
    "admissionNumber": "ADM20240001",
    "classSection": {
      "class": { "name": "Grade 10" },
      "section": { "name": "A" }
    }
  },
  "academicYear": "2024-2025",
  "term": "term1",
  "progressReports": [
    {
      "subject": { "name": "Mathematics" },
      "writtenWork": 85,
      "performance": 90,
      "behavior": 95,
      "overallGrade": "A",
      "teacher": {
        "user": {
          "firstName": "John",
          "lastName": "Teacher"
        }
      }
    }
  ],
  "summary": {
    "totalSubjects": 8,
    "averageScore": 87,
    "attendancePercentage": 95,
    "totalDays": 60,
    "presentDays": 57,
    "overallGrade": "A"
  }
}
```

## Error Responses

All errors follow this format:

```json
{
  "message": "Error description",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

Common HTTP status codes:
- 200: Success
- 201: Created
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 500: Internal Server Error

## Rate Limiting

API requests are limited to:
- 100 requests per minute for authenticated users
- 20 requests per minute for unauthenticated requests

## Pagination

List endpoints support pagination with query parameters:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)

## Filtering & Sorting

Most list endpoints support filtering:
- `search`: Text search
- `status`: Filter by status
- `startDate` & `endDate`: Date range filters
- `orderBy`: Sort field
- `order`: Sort direction (asc/desc)

## WebSocket Events (Coming Soon)

Real-time events for:
- New chat messages
- Attendance updates
- Homework submissions
- Notifications

## Testing

### Test Credentials

#### Super Admin
- Email: admin@superadmin.com
- Password: SuperAdmin@123

#### School Admin (SCH001)
- Email: admin@sch001.com
- Password: Admin@123

#### Teacher
- Email: teacher@sch001.com
- Password: Teacher@123

#### Parent
- Email: parent@sch001.com
- Password: Parent@123

### Postman Collection

A Postman collection with all endpoints is available at `/postman-collection.json`

### Example Workflows

1. **Student Admission**
   - Admin creates academic year
   - Admin creates classes and sections
   - Admin creates class-section combinations
   - Admin creates subjects for classes
   - Admin assigns teachers to classes
   - Admin admits student (parent account auto-created)

2. **Daily Attendance**
   - Teacher logs in
   - Teacher selects class
   - Teacher marks attendance
   - Parent receives notification
   - Parent views child's attendance

3. **Homework Flow**
   - Teacher creates homework
   - Parents receive notification
   - Student/Parent submits homework
   - Teacher grades submission
   - Parent views grades

4. **Parent-Teacher Communication**
   - Parent views available teachers
   - Parent initiates chat
   - Teacher receives notification
   - Both exchange messages
   - Chat can be closed when resolved