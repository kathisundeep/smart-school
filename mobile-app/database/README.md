# Smart School Database Schema

This directory contains the complete database schema and setup scripts for the Smart School multi-tenant management system.

## Overview

The Smart School database is designed as a comprehensive multi-tenant system supporting multiple schools/clients with customizable features, modules, and branding.

## Directory Structure

```
database/
├── schema/                     # Database table schemas
│   ├── 01_tenant_management.sql    # Tenant/client management tables
│   ├── 02_user_management.sql      # User authentication & authorization
│   ├── 03_academic_structure.sql   # Classes, subjects, academic hierarchy
│   ├── 04_attendance_system.sql    # Comprehensive attendance tracking
│   ├── 05_supporting_tables.sql    # Notifications, audit logs, files
│   └── 06_constraints_and_indexes.sql # Constraints, indexes, performance
├── setup/                      # Database setup scripts
│   ├── 00_database_setup.sql       # Initial database creation
│   └── 01_run_all_schemas.sql      # Master execution script
├── sample_data/               # Sample data for testing
│   └── 01_sample_tenants.sql       # Sample schools/tenants
└── README.md                  # This file
```

## Quick Start

### 1. Database Setup

First, create the database and basic setup:

```bash
# Connect to PostgreSQL as superuser
psql -U postgres

# Run the initial setup
\i database/setup/00_database_setup.sql
```

### 2. Create All Tables

Run the master schema script:

```bash
# Connect to the smart_school_db database
psql -U postgres -d smart_school_db

# Execute all schemas
\i database/setup/01_run_all_schemas.sql
```

### 3. Load Sample Data (Optional)

```bash
# Load sample tenant data
\i database/sample_data/01_sample_tenants.sql
```

## Database Architecture

### Multi-Tenancy

The system uses **row-level multi-tenancy** where:
- All tables include a `tenant_id` column
- Data isolation is enforced at the application level
- Each school/client gets their own tenant entry
- Shared application code serves multiple tenants

### Core Components

#### 1. Tenant Management
- **tenants**: Master table for all schools/clients
- **tenant_configurations**: School-specific branding and settings
- **tenant_modules**: Module enablement per school
- **tenant_module_permissions**: Role-based module access
- **tenant_subscriptions**: Billing and subscription tracking

#### 2. User Management
- **users**: All users across all tenants
- **user_roles**: Role definitions per tenant
- **students**: Extended student information
- **parents**: Parent/guardian details
- **teachers**: Teacher profiles and qualifications
- **user_sessions**: Session management and tracking

#### 3. Academic Structure
- **academic_years**: School calendar years
- **classes**: Grade/class definitions
- **sections**: Class sections (A, B, C, etc.)
- **subjects**: Subject master data
- **timetables**: Class scheduling
- **student_class_assignments**: Student enrollment tracking

#### 4. Attendance System
- **attendance_records**: Daily attendance entries
- **attendance_summary**: Aggregated monthly/yearly data
- **holidays**: School and government holidays
- **exams**: Exam schedules and details
- **working_days_calendar**: Academic calendar
- **attendance_rules**: Attendance policies per school
- **attendance_alerts**: Automated low attendance alerts

#### 5. Supporting Systems
- **notifications**: Multi-channel notification system
- **audit_logs**: Comprehensive activity tracking
- **file_uploads**: Document and media management
- **email_templates**: Customizable email templates
- **sms_templates**: SMS template management
- **communication_logs**: Communication delivery tracking

## Key Features

### 1. Module Management
Each school can enable/disable modules based on their subscription:
- Dashboard, Attendance, Assignments, Timetable
- Fees, Transport, Notifications, Exams
- Library, Events, Reports, and more

### 2. Role-Based Access Control
Granular permissions system supporting:
- **Students**: View access to relevant modules
- **Parents**: Monitor child's progress and activities
- **Teachers**: Manage classes, attendance, assignments
- **Admin**: Full school management capabilities
- **Super Admin**: Multi-tenant system administration

### 3. Comprehensive Attendance System
- Daily attendance marking with multiple statuses
- Holiday and exam calendar integration
- Automated attendance percentage calculations
- Low attendance alerts and notifications
- Parent notification system
- Detailed reporting and analytics

### 4. Audit and Compliance
- Complete audit trail for all system activities
- User action logging with IP tracking
- Data change tracking (before/after values)
- Session management and security monitoring

## Database Connections

### Application Users

Three database roles are created for different access levels:

1. **smart_school_api_user**: Main application database user
   - Full CRUD access to application tables
   - Used by API services

2. **smart_school_admin_user**: Administrative access
   - Full database privileges
   - Used for migrations and admin operations

3. **smart_school_read_user**: Read-only access
   - SELECT permissions only
   - Used for reporting and analytics

### Connection Strings

```
# API Application
postgresql://smart_school_api_user:password@localhost:5432/smart_school_db

# Admin Operations  
postgresql://smart_school_admin_user:password@localhost:5432/smart_school_db

# Read-only Access
postgresql://smart_school_read_user:password@localhost:5432/smart_school_db
```

## Performance Considerations

### Indexes
- Composite indexes for multi-tenant queries
- Partial indexes for active records
- Full-text search indexes for content
- Performance-optimized indexes for attendance queries

### Partitioning (Future)
Large tables like `attendance_records` and `audit_logs` can be partitioned by:
- Tenant ID for better isolation
- Date ranges for time-based data

### Caching Strategy
- Tenant configurations can be cached at application level
- Module permissions cached per user session
- Attendance summaries cached and refreshed nightly

## Security Features

### Data Isolation
- Tenant-level data separation
- Row-level security policies (can be enabled)
- Application-level tenant context enforcement

### Password Security
- Salted password hashing using SHA-256
- Password complexity requirements
- Failed login attempt tracking
- Account lockout mechanisms

### Session Management
- JWT token-based authentication
- Device tracking and management
- Session timeout and cleanup
- Multi-device support

## Backup and Maintenance

### Regular Backups
```bash
# Full database backup
pg_dump -U postgres smart_school_db > smart_school_backup.sql

# Schema-only backup
pg_dump -U postgres -s smart_school_db > smart_school_schema.sql

# Per-tenant backup (using WHERE clause)
pg_dump -U postgres --data-only -t tenants -t users \
  smart_school_db > tenant_backup.sql
```

### Maintenance Tasks
- Regular VACUUM and ANALYZE operations
- Index maintenance and rebuilding
- Audit log archival and cleanup
- Session cleanup for expired tokens

## Monitoring and Analytics

### Key Metrics to Monitor
- Active users per tenant
- Attendance submission rates
- System performance and response times
- Storage usage per tenant
- Failed login attempts and security events

### Database Statistics
Enable `pg_stat_statements` extension for query performance monitoring:

```sql
-- View slow queries
SELECT query, calls, total_time, mean_time 
FROM pg_stat_statements 
ORDER BY total_time DESC 
LIMIT 10;
```

## Migration and Upgrades

### Schema Migrations
- All schema changes should be versioned
- Use transaction-wrapped migrations
- Test migrations on sample data first
- Backup before major schema changes

### Adding New Tenants
Use the helper function to add new schools:

```sql
-- Generate tenant code automatically
SELECT generate_tenant_code('New School Name');

-- Insert new tenant with generated code
INSERT INTO tenants (tenant_code, school_name, email, ...)
VALUES (generated_code, 'New School Name', ...);
```

## Troubleshooting

### Common Issues

1. **Connection Issues**
   - Check PostgreSQL service status
   - Verify user permissions
   - Check connection string parameters

2. **Performance Issues**
   - Check slow query log
   - Analyze query execution plans
   - Review index usage

3. **Data Integrity Issues**
   - Check foreign key constraints
   - Verify tenant_id consistency
   - Review audit logs for data changes

### Useful Queries

```sql
-- Check tenant data distribution
SELECT tenant_code, 
       (SELECT COUNT(*) FROM users WHERE tenant_id = t.id) as user_count,
       (SELECT COUNT(*) FROM students WHERE tenant_id = t.id) as student_count
FROM tenants t;

-- Find attendance issues
SELECT s.student_id, COUNT(*) as absent_days
FROM attendance_records ar
JOIN students s ON ar.student_id = s.id
WHERE ar.status = 'absent' 
  AND ar.attendance_date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY s.student_id
HAVING COUNT(*) > 5;

-- Check module usage
SELECT tm.module_name, COUNT(DISTINCT tm.tenant_id) as enabled_tenants
FROM tenant_modules tm 
WHERE tm.is_enabled = true
GROUP BY tm.module_name
ORDER BY enabled_tenants DESC;
```

## Support and Documentation

For additional support:
1. Check the audit_logs table for system activities
2. Review PostgreSQL logs for database errors
3. Use the provided helper functions for common operations
4. Follow the established naming conventions for consistency

---

**Database Version**: 1.0  
**PostgreSQL Version**: 12+  
**Last Updated**: December 2024