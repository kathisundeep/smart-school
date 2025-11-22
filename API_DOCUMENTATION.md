# Smart School Management System - API Documentation

## Base URL
- Development: `http://localhost:4000/api`
- Production: `https://api.smartschool.com/api`

## Authentication
All API endpoints (except login) require JWT authentication.

**Headers:**
```
Authorization: Bearer <token>
```

## API Endpoints Summary

### Authentication
- `POST /auth/login` - User login

### Dashboard
- `GET /dashboard/stats` - Get dashboard statistics

### Students (Sprint 1)
- `GET /students` - Get all students with pagination
- `POST /students` - Create new student
- `GET /students/:id` - Get student by ID
- `PUT /students/:id` - Update student

### Staff (Sprint 1)
- `GET /staff` - Get all staff members
- `POST /staff` - Create new staff member
- `GET /staff/:id` - Get staff by ID
- `PUT /staff/:id` - Update staff member

### Attendance (Sprint 2)
- `GET /attendance` - Get attendance records
- `POST /attendance` - Mark attendance
- `POST /attendance/sync` - Bulk sync attendance

### Fees (Sprint 2)
- `GET /fees` - Get fee structures
- `POST /fees` - Create fee structure
- `GET /fees/:id/payments` - Get payment history
- `POST /fees/payments` - Record payment

### Notifications (Sprint 3)
- `GET /notifications` - Get user notifications
- `POST /notifications/send` - Send notification
- `PUT /notifications/:id/read` - Mark as read

### Media (Sprint 3)
- `GET /media` - Get media files
- `POST /media/upload` - Upload file
- `GET /media/:id` - Get file details
- `DELETE /media/:id` - Delete file

### Events (Sprint 4)
- `GET /events` - Get events with filters
- `POST /events` - Create event
- `PUT /events/:id` - Update event
- `DELETE /events/:id` - Delete event

### Homework (Sprint 5)
- `GET /homework` - Get assignments
- `POST /homework` - Create assignment
- `POST /homework/:id/submit` - Submit homework
- `GET /homework/:id/submissions` - Get submissions

### Timetable (Sprint 5)
- `GET /timetable` - Get timetable
- `POST /timetable` - Create timetable entry
- `PUT /timetable/:id` - Update entry
- `DELETE /timetable/:id` - Delete entry

### Exams (Sprint 5)
- `GET /exams` - Get exams
- `POST /exams` - Create exam
- `POST /exams/:id/results` - Submit results
- `GET /exams/:id/results` - Get results

### Library (Sprint 6)
- `GET /library/books` - Get books catalog
- `POST /library/books` - Add new book
- `POST /library/books/:id/borrow` - Borrow book
- `POST /library/books/:id/return` - Return book
- `GET /library/my-books` - Get borrowed books
- `GET /library/overdue` - Get overdue books

### Transport (Sprint 7)
- `GET /transport/routes` - Get all routes
- `POST /transport/routes` - Create route
- `GET /transport/vehicles` - Get vehicles
- `POST /transport/vehicles` - Add vehicle
- `POST /transport/assignments` - Assign student
- `GET /transport/my-transport` - Get student transport

### Hostel (Sprint 8)
- `GET /hostel/blocks` - Get hostel blocks
- `POST /hostel/allocate` - Allocate room
- `GET /hostel/rooms` - Get room details

### Inventory & Assets (Sprint 9)
- `GET /assets` - Get assets
- `POST /assets` - Create asset
- `PUT /assets/:id` - Update asset
- `POST /assets/:id/assign` - Assign asset

### Health Records (Sprint 10)
- `GET /health/:studentId` - Get health record
- `PUT /health/:studentId` - Update health record
- `POST /health/:studentId/vaccination` - Add vaccination

### Certificates (Sprint 10)
- `POST /certificates` - Issue certificate
- `GET /certificates/:id` - Get certificate
- `GET /certificates/student/:studentId` - Get student certificates

### Alumni (Sprint 11)
- `GET /alumni` - Get alumni directory
- `POST /alumni/register` - Register as alumni
- `GET /alumni/jobs` - Get job postings
- `POST /jobs` - Post job opportunity

### Analytics (Sprint 12)
- `GET /analytics/dashboard` - Get comprehensive analytics
- `GET /analytics/attendance` - Attendance analytics
- `GET /analytics/academic` - Academic performance
- `GET /analytics/financial` - Financial analytics

## Request/Response Format

### Successful Response
```json
{
  "success": true,
  "data": {
    // Response data
  },
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message",
  "details": {
    // Additional error details
  }
}
```

## Common Query Parameters

### Pagination
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20)

### Filtering
- `search` - Search query
- `startDate` - Start date filter
- `endDate` - End date filter
- `status` - Status filter

### Sorting
- `sortBy` - Field to sort by
- `sortOrder` - Sort order (asc/desc)

## Status Codes

- `200` - OK
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## Rate Limiting

API requests are limited to:
- 100 requests per minute for authenticated users
- 20 requests per minute for public endpoints

## Swagger Documentation

Interactive API documentation is available at:
- Development: `http://localhost:4000/docs`
- Production: `https://api.smartschool.com/docs`

The Swagger file is located at `/backend/swagger.json`